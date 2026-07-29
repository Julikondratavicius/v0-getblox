/**
 * Rate limiting para endpoints sensibles.
 *
 * ── Por qué dos capas ────────────────────────────────────────────────────────
 * En Vercel cada request puede caer en una lambda distinta, así que un contador
 * en memoria sólo ve una fracción del tráfico. Pero un contador en Postgres
 * necesita que la migración esté corrida — y en BLOX las migraciones se aplican
 * a mano.
 *
 * Solución: se intenta Postgres y si la función no existe se cae a memoria.
 *   • Al mergear esto, ya frena el ataque ingenuo (mismo cliente, misma lambda).
 *   • Al correr la migración `rate_limits`, pasa a ser durable y distribuido,
 *     sin tocar una línea de código.
 *
 * ── Fail-open, a propósito ───────────────────────────────────────────────────
 * Si el limitador falla (DB caída, timeout), se DEJA PASAR. Un limitador roto
 * que bloquea a todos es peor que no tener limitador: te tira el login del
 * plantel entero un domingo. El riesgo de brute force se acota además con el
 * contador de intentos del propio OTP.
 */

import { createHash } from 'crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface RateLimitResult {
  allowed: boolean
  /** Intentos que quedan en la ventana actual. */
  remaining: number
  /** Segundos hasta que se libere. 0 si está permitido. */
  retryAfterSeconds: number
}

export interface RateLimitOptions {
  /** Identificador del recurso. Ej: 'reset-password:send'. */
  scope: string
  /**
   * Quién consume. Se hashea antes de guardarse: en la tabla nunca queda un
   * email ni una IP en claro. BLOX maneja datos de salud — no acumulamos PII
   * en tablas de infraestructura.
   */
  identifier: string
  limit: number
  windowSeconds: number
}

const ALLOW: RateLimitResult = { allowed: true, remaining: -1, retryAfterSeconds: 0 }

/** Clave opaca: scope en claro (sirve para debuggear) + identificador hasheado. */
function buildKey(scope: string, identifier: string): string {
  const digest = createHash('sha256').update(identifier.trim().toLowerCase()).digest('hex')
  return `${scope}:${digest.slice(0, 32)}`
}

// ─── Capa 1: memoria del proceso ─────────────────────────────────────────────

type Bucket = { count: number; resetAt: number }
const memory = new Map<string, Bucket>()

/** Poda perezosa: sin esto el Map crece para siempre en una lambda caliente. */
function pruneMemory(now: number): void {
  if (memory.size < 5_000) return
  for (const [key, bucket] of memory) {
    if (bucket.resetAt <= now) memory.delete(key)
  }
}

function consumeMemory(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now()
  pruneMemory(now)

  const bucket = memory.get(key)
  if (!bucket || bucket.resetAt <= now) {
    memory.set(key, { count: 1, resetAt: now + windowSeconds * 1000 })
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 }
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    }
  }

  bucket.count += 1
  return { allowed: true, remaining: limit - bucket.count, retryAfterSeconds: 0 }
}

// ─── Capa 2: Postgres (cuando la migración esté corrida) ─────────────────────

/** `null` = ya sabemos que la función no existe; no reintentar en este proceso. */
let pgAvailable: boolean | null = null

function getAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

async function consumePostgres(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult | null> {
  if (pgAvailable === false) return null

  const supabase = getAdminClient()
  if (!supabase) return null

  const { data, error } = await supabase.rpc('consume_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  })

  if (error) {
    // 42883 = undefined_function → la migración todavía no corrió.
    // Se cachea para no pagar un round-trip fallido en cada request.
    if (error.code === '42883' || /consume_rate_limit/i.test(error.message)) {
      pgAvailable = false
    }
    return null
  }

  pgAvailable = true

  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row.allowed !== 'boolean') return null

  return {
    allowed: row.allowed,
    remaining: Number(row.remaining ?? 0),
    retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
  }
}

// ─── API pública ─────────────────────────────────────────────────────────────

export async function checkRateLimit(options: RateLimitOptions): Promise<RateLimitResult> {
  const { scope, identifier, limit, windowSeconds } = options

  if (!identifier) return ALLOW

  const key = buildKey(scope, identifier)

  try {
    const fromPg = await consumePostgres(key, limit, windowSeconds)
    if (fromPg) return fromPg
  } catch {
    // Cae a memoria. No se reporta: es el camino esperado antes de la migración.
  }

  try {
    return consumeMemory(key, limit, windowSeconds)
  } catch {
    return ALLOW
  }
}

/**
 * IP del request. Detrás de Vercel, `x-forwarded-for` es confiable: lo setea el
 * proxy y pisa lo que mande el cliente.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]!.trim()
  return request.headers.get('x-real-ip')?.trim() || 'ip-desconocida'
}

/** Respuesta estándar 429, con `Retry-After` para que el cliente sepa cuándo volver. */
export function tooManyRequests(result: RateLimitResult, message: string): Response {
  return new Response(JSON.stringify({ error: message }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(Math.max(1, result.retryAfterSeconds)),
    },
  })
}
