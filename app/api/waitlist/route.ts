import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/** Escapa caracteres HTML para evitar inyección en emails */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

// ── IP rate limiting en memoria ──────────────────────────────────────────────
// En producción con múltiples instancias usar Redis/Upstash.
// Esto cubre el caso más común: el mismo IP enviando ráfagas.
const ipWindowMs = 60_000
const ipMaxSubmits = 3
const ipHits = new Map<string, number[]>()

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now()
  const hits = (ipHits.get(ip) ?? []).filter((t) => now - t < ipWindowMs)
  if (hits.length >= ipMaxSubmits) return false
  hits.push(now)
  ipHits.set(ip, hits)
  // Limpiar IPs viejas cada ~500 llamadas para evitar memory leak
  if (ipHits.size > 500) {
    for (const [k, v] of ipHits.entries()) {
      if (v.every((t) => now - t > ipWindowMs)) ipHits.delete(k)
    }
  }
  return true
}

/** Dominios de email desechables más comunes */
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com','guerrillamail.com','tempmail.com','throwam.com',
  'sharklasers.com','guerrillamailblock.com','grr.la','spam4.me',
  'trashmail.com','trashmail.me','yopmail.com','dispostable.com',
  'maildrop.cc','mailnull.com','spamgourmet.com','10minutemail.com',
])

function isDisposableEmail(email: string): boolean {
  const domain = email.split('@')[1]?.toLowerCase() ?? ''
  return DISPOSABLE_DOMAINS.has(domain)
}

export async function POST(request: NextRequest) {
  try {
    // ── Validación de origen ─────────────────────────────────────────────────
    const origin = request.headers.get('origin') ?? ''
    const allowedOrigins = ['https://www.getblox.io', 'https://getblox.io']
    const isDev = process.env.NODE_ENV === 'development'
    if (!isDev && origin && !allowedOrigins.some((o) => origin.startsWith(o))) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }

    // ── IP rate limiting ─────────────────────────────────────────────────────
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      request.headers.get('x-real-ip') ??
      'unknown'
    if (!checkIpRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Demasiados intentos. Esperá un momento.' },
        { status: 429 },
      )
    }

    const body = await request.json() as { email?: unknown; ref?: unknown }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const ref = typeof body.ref === 'string' && body.ref.trim().length > 0
      ? body.ref.trim().toUpperCase()
      : null

    // ── Validación de email ──────────────────────────────────────────────────
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }
    if (email.length > 254) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }
    if (isDisposableEmail(email)) {
      // Respuesta exitosa falsa para no revelar el filtro
      return NextResponse.json({ success: true, position: null })
    }

    // ── Guardar en Supabase + calcular posición ───────────────────────────
    let position: number | null = null

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey)

      // Upsert: si el email ya existe, no falla — solo actualiza created_at
      const upsertPayload: Record<string, string> = { email }
      if (ref) upsertPayload.referred_by = ref
      await supabase
        .from('waitlist_signups')
        .upsert(upsertPayload, { onConflict: 'email', ignoreDuplicates: true })

      // Contar posición real en la fila
      const { count } = await supabase
        .from('waitlist_signups')
        .select('*', { count: 'exact', head: true })

      // Offset configurable (para arrancar con social proof inicial)
      const offset = parseInt(process.env.WAITLIST_POSITION_OFFSET ?? '50', 10)
      position = (count ?? 0) + offset
    } else {
      console.info('[waitlist] Sin Supabase configurado — solo email, sin posición')
    }

    // ── Enviar email de notificación al equipo ────────────────────────────
    if (!process.env.RESEND_API_KEY) {
      console.info('[waitlist] Sin RESEND_API_KEY — registro guardado sin email:', email)
      return NextResponse.json({ success: true, position })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const safeEmail = escapeHtml(email)
    const positionText = position !== null ? ` · Posición #${position}` : ''

    await resend.emails.send({
      from: 'Blox Waitlist <onboarding@resend.dev>',
      to: ['getbloxapp@gmail.com'],
      subject: `🎉 Nuevo registro en la waitlist de Blox${positionText}`,
      html: `
        <div style="font-family: sans-serif; padding: 24px;">
          <h2 style="color: #2a6b4a;">Nuevo registro en la waitlist</h2>
          <p><strong>Email:</strong> ${safeEmail}</p>
          ${position !== null ? `<p><strong>Posición en la fila:</strong> #${position}</p>` : ''}
          <p><strong>Fecha:</strong> ${escapeHtml(new Date().toLocaleString('es-AR'))}</p>
        </div>
      `,
    })

    return NextResponse.json({ success: true, position })
  } catch (error) {
    console.error('Waitlist error:', error)
    return NextResponse.json(
      { error: 'Error interno. Intentá de nuevo.' },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
