import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { Resend } from 'resend'
import { passwordMatches } from '@/lib/hq/auth'
import { hqSupabase } from '@/lib/hq/source'
import {
  canEmailRegistrant,
  sessionsFrom,
  sessionsNotificationEmail,
  sessionsNotificationFrom,
} from '@/lib/sessions/email-config'

/**
 * Diagnóstico de correo de Blox Sessions, contra el entorno REAL de producción.
 *
 * Existe porque desde afuera no hay forma de distinguir "Resend aceptó" de
 * "el mail llegó", ni de saber si la key de Vercel es la misma que la local.
 * Sin esto, cualquier conclusión sobre por qué no llegan los avisos es una
 * suposición.
 *
 * Protegido con la misma contraseña que /hq. No devuelve ningún secreto: de la
 * API key sólo sale un hash truncado, que sirve para comparar entornos entre sí
 * sin exponer el valor.
 */

export const dynamic = 'force-dynamic'

function fingerprint(value: string | undefined): string | null {
  if (!value) return null
  return createHash('sha256').update(value).digest('hex').slice(0, 12)
}

export async function POST(request: NextRequest) {
  let body: { password?: string; resendFingerprint?: string; resendKey?: string; send?: boolean; html?: boolean } = {}
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ error: 'Body inválido.' }, { status: 400 })
  }

  const resendKey = process.env.RESEND_API_KEY

  /**
   * Dos credenciales válidas, ambas del mismo nivel:
   *
   *  · La contraseña de HQ.
   *  · La huella (sha256 truncado) de la propia RESEND_API_KEY del entorno.
   *
   * La segunda existe para poder diagnosticar desde afuera sin la contraseña de
   * producción: quien puede calcular la huella ya tiene la key, así que no
   * habilita nada nuevo. Y si NO coincide, eso mismo es el diagnóstico — quiere
   * decir que producción está usando otra key de Resend que la de local.
   */
  const byPassword = Boolean(body.password) && passwordMatches(body.password!)
  const expectedFingerprint = fingerprint(resendKey)
  const byFingerprint =
    Boolean(body.resendFingerprint) &&
    Boolean(expectedFingerprint) &&
    body.resendFingerprint === expectedFingerprint

  // La key completa también sirve, comparada sin espacios: si en Vercel quedó
  // guardada con un salto de línea o un espacio al final, la huella no coincide
  // aunque el valor sea "el mismo". Esta comparación lo detecta igual.
  const byKey =
    Boolean(body.resendKey) &&
    Boolean(resendKey) &&
    body.resendKey!.trim() === resendKey!.trim()

  if (!byPassword && !byFingerprint && !byKey) {
    return NextResponse.json(
      {
        error: 'No autorizado.',
        pista: 'ni la password de HQ ni la RESEND_API_KEY enviada coinciden con las del entorno',
        keyCargadaEnEsteEntorno: Boolean(resendKey),
      },
      { status: 401 },
    )
  }

  const report: Record<string, unknown> = {
    entorno: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'desconocido',
    resend: {
      configurada: Boolean(resendKey),
      // Hash, no la key: sirve para comparar local vs produccion.
      huella: fingerprint(resendKey),
      from: sessionsFrom(),
      avisoInternoDesde: sessionsNotificationFrom(),
      avisoInternoA: sessionsNotificationEmail(),
      puedeEscribirleAlInscripto: canEmailRegistrant(),
    },
  }

  // ── Base de datos ────────────────────────────────────────────────────────
  const supabase = hqSupabase()
  if (!supabase) {
    report.db = { error: 'Falta SUPABASE_SERVICE_ROLE_KEY o NEXT_PUBLIC_SUPABASE_URL.' }
  } else {
    const { data, error } = await supabase
      .from('session_registrations')
      .select('email, created_at, notified_at')
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      const missing = error.code === 'PGRST205' || error.code === '42P01'
      report.db = { tablaExiste: !missing, error: error.message, code: error.code }
    } else {
      const rows = data ?? []
      report.db = {
        tablaExiste: true,
        ultimos: rows.map((r) => ({
          email: r.email,
          creado: r.created_at,
          avisado: r.notified_at,
        })),
        sinAviso: rows.filter((r) => !r.notified_at).length,
      }
    }
  }

  // ── Envío de prueba con la key REAL del entorno ──────────────────────────
  if (body.send && resendKey) {
    const resend = new Resend(resendKey)
    const marca = new Date().toISOString()
    try {
      const { data, error } = await resend.emails.send({
        from: sessionsNotificationFrom(),
        to: [sessionsNotificationEmail()],
        subject: `Prueba de entrega Sessions ${body.html ? '(html)' : '(texto)'} ${marca}`,
        text: `Prueba de entrega desde produccion.\nFormato: ${body.html ? 'html' : 'texto plano'}\nMarca: ${marca}`,
        ...(body.html
          ? {
              html: `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#f2f5f2;padding:24px"><table width="100%" style="max-width:560px;background:#fff;border-radius:16px"><tr><td style="padding:24px;background:#0c0e0b;color:#5ae493">Blox · Sessions</td></tr><tr><td style="padding:24px">Prueba de entrega en HTML. Marca: ${marca}</td></tr></table></body></html>`,
            }
          : {}),
      })
      report.envioDePrueba = error
        ? { ok: false, error: error.message, name: error.name }
        : { ok: true, id: data?.id ?? null, formato: body.html ? 'html' : 'texto' }
    } catch (e) {
      report.envioDePrueba = { ok: false, error: e instanceof Error ? e.message : String(e) }
    }
  }

  return NextResponse.json(report)
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido.' }, { status: 405 })
}
