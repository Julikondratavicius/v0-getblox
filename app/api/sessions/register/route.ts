import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { z } from 'zod'
import { getSession } from '@/lib/sessions/events'
import { normalizeSessionEmail } from '@/lib/sessions/email'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/security/rate-limit'

/**
 * Remitente compartido de Resend. Tiene un límite duro: sólo puede escribirle a
 * la casilla dueña de la cuenta (getbloxapp@gmail.com). Por eso, mientras no
 * haya un dominio verificado, el aviso interno es el ÚNICO mail que sale y
 * quien se anota no recibe nada.
 *
 * Para levantar el límite: verificar getblox.io en resend.com/domains y setear
 * SESSIONS_EMAIL_FROM (ej: "Blox Sessions <sessions@getblox.io>"). Desde ese
 * momento la confirmación al inscripto se envía sola, sin tocar código.
 */
const SHARED_RESEND_SENDER = 'onboarding@resend.dev'
const RESEND_FROM = process.env.SESSIONS_EMAIL_FROM || `Blox Sessions <${SHARED_RESEND_SENDER}>`
const NOTIFICATION_EMAIL = process.env.SESSIONS_NOTIFICATION_EMAIL || 'getbloxapp@gmail.com'
const CAN_EMAIL_REGISTRANT = !RESEND_FROM.includes(SHARED_RESEND_SENDER)
const EMAIL_FLOW_VERSION = 'v2'

const registrationSchema = z.object({
  eventId: z.string().trim().min(3).max(80).regex(/^[a-z0-9-]+$/),
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().min(5).max(254),
  website: z.string().max(200).optional().default(''),
})

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function isMissingRegistrationTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  return error.code === 'PGRST205' || error.code === '42P01' || /session_registrations.*not found/i.test(error.message ?? '')
}

function registrationEmailKey(eventId: string, email: string): string {
  const digest = createHash('sha256').update(email).digest('hex').slice(0, 32)
  return `session-registration/${EMAIL_FLOW_VERSION}/${eventId}/${digest}`
}

function rateLimitStorageKey(scope: string, identifier: string): string {
  const digest = createHash('sha256')
    .update(identifier.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32)
  return `${scope}:${digest}`
}

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  if (!origin || process.env.NODE_ENV === 'development') return true
  if (origin === 'https://www.getblox.io' || origin === 'https://getblox.io') return true
  return process.env.VERCEL_ENV !== 'production' && origin.endsWith('.vercel.app')
}

export async function POST(request: NextRequest) {
  try {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json({ error: 'Origen no autorizado.' }, { status: 403 })
    }

    const ipLimit = await checkRateLimit({
      scope: `session-registration:${EMAIL_FLOW_VERSION}:ip`,
      identifier: getClientIp(request),
      limit: 8,
      windowSeconds: 60 * 60,
    })
    if (!ipLimit.allowed) {
      return tooManyRequests(ipLimit, 'Demasiados intentos. Esperá un rato y volvé a probar.')
    }

    const parsed = registrationSchema.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Revisá los datos del formulario.' },
        { status: 400 },
      )
    }

    const input = parsed.data

    // Honeypot: éxito silencioso para no enseñarle el filtro al bot.
    if (input.website) {
      return NextResponse.json({ ok: true })
    }

    const session = getSession(input.eventId)
    if (!session) {
      return NextResponse.json({ error: 'La Session no está disponible.' }, { status: 404 })
    }

    const email = normalizeSessionEmail(input.email)
    if (!email) {
      return NextResponse.json(
        { error: 'Escribí un email válido.', field: 'email' },
        { status: 400 },
      )
    }

    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('[sessions/register] Falta RESEND_API_KEY.')
      return NextResponse.json(
        { error: 'La inscripción no está disponible en este momento.' },
        { status: 503 },
      )
    }

    const emailLimit = await checkRateLimit({
      scope: `session-registration:${EMAIL_FLOW_VERSION}:${session.eventId}`,
      identifier: email,
      limit: 4,
      windowSeconds: 24 * 60 * 60,
    })
    if (!emailLimit.allowed) {
      return tooManyRequests(emailLimit, 'Ya recibimos varios intentos con este email.')
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[sessions/register] Falta configuración de Supabase.')
      return NextResponse.json(
        { error: 'La inscripción no está disponible en este momento.' },
        { status: 503 },
      )
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data: registration, error: insertError } = await supabase
      .from('session_registrations')
      .insert({
        event_id: session.eventId,
        first_name: input.firstName,
        last_name: input.lastName,
        email,
        email_normalized: email,
      })
      .select('id, created_at')
      .single()

    if (insertError?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya hay una inscripción con este email.', field: 'email' },
        { status: 409 },
      )
    }

    let registrationId = registration?.id ?? null
    let total: number | null = null
    let fallbackRateLimitKey: string | null = null

    if (isMissingRegistrationTable(insertError)) {
      // Las migraciones de este proyecto se aplican manualmente. Mientras la
      // tabla nueva todavía no exista, el rate limiter durable evita duplicados
      // y el email funciona como registro operativo de la inscripción.
      const fallbackScope = `session-registration:fallback:${EMAIL_FLOW_VERSION}:${session.eventId}`
      const fallbackDedupe = await checkRateLimit({
        scope: fallbackScope,
        identifier: email,
        limit: 1,
        windowSeconds: 400 * 24 * 60 * 60,
      })

      if (!fallbackDedupe.allowed) {
        return NextResponse.json(
          { error: 'Ya hay una inscripción con este email.', field: 'email' },
          { status: 409 },
        )
      }

      registrationId = null
      fallbackRateLimitKey = rateLimitStorageKey(fallbackScope, email)
      console.warn('[sessions/register] session_registrations pendiente; usando respaldo durable.')
    } else if (insertError || !registration) {
      console.error('[sessions/register] Supabase insert error:', insertError?.message)
      return NextResponse.json(
        { error: 'No pudimos guardar la inscripción. Probá de nuevo.' },
        { status: 500 },
      )
    } else {
      const countResult = await supabase
        .from('session_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', session.eventId)

      total = countResult.count
    }

    const resend = new Resend(resendApiKey)

    async function rollbackUnnotifiedRegistration() {
      if (registrationId) {
        const { error } = await supabase
          .from('session_registrations')
          .delete()
          .eq('id', registrationId)
        if (error) console.error('[sessions/register] Registration rollback error:', error.message)
      }

      if (fallbackRateLimitKey) {
        const { error } = await supabase
          .from('rate_limits')
          .delete()
          .eq('key', fallbackRateLimitKey)
        if (error) console.error('[sessions/register] Fallback rollback error:', error.message)
      }
    }

    try {
      const totalSuffix = total !== null ? ` · #${total}` : ''
      const totalRow = total !== null
        ? `<tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Total</td><td style="padding:7px 0;color:#007633;font-size:18px;font-weight:700;">${total} inscripciones</td></tr>`
        : ''
      const { error: emailError } = await resend.emails.send(
        {
          from: RESEND_FROM,
          to: [NOTIFICATION_EMAIL],
          replyTo: email,
          subject: `Nueva inscripción · ${session.edition}${totalSuffix}`,
          text: [
            `Session: ${session.edition}`,
            `Nombre: ${input.firstName} ${input.lastName}`,
            `Email: ${email}`,
            `Fecha: ${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`,
            ...(total !== null ? [`Total: ${total} inscripciones`] : []),
          ].join('\n'),
          html: `
            <!doctype html>
            <html lang="es">
              <body style="margin:0;background:#f2f5f2;font-family:Arial,sans-serif;color:#182019;">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;background:#f2f5f2;">
                  <tr><td align="center">
                    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;overflow:hidden;border-radius:18px;background:#ffffff;">
                      <tr><td style="padding:24px 28px;background:#0c0e0b;">
                        <p style="margin:0;color:#5ae493;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Blox · Sessions</p>
                        <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;line-height:1.2;">Nueva inscripción</h1>
                      </td></tr>
                      <tr><td style="padding:26px 28px;">
                        <table width="100%" cellpadding="0" cellspacing="0">
                          <tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Session</td><td style="padding:7px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(session.edition)}</td></tr>
                          <tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Nombre</td><td style="padding:7px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(`${input.firstName} ${input.lastName}`)}</td></tr>
                          <tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Email</td><td style="padding:7px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(email)}</td></tr>
                          <tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Fecha</td><td style="padding:7px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(`${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`)}</td></tr>
                          ${totalRow}
                        </table>
                      </td></tr>
                    </table>
                  </td></tr>
                </table>
              </body>
            </html>
          `,
        },
        { idempotencyKey: registrationEmailKey(session.eventId, email) },
      )

      if (emailError) {
        console.error('[sessions/register] Resend error:', emailError.message)
        await rollbackUnnotifiedRegistration()
        return NextResponse.json(
          { error: 'No pudimos enviar la inscripción. Probá de nuevo.' },
          { status: 502 },
        )
      }

      if (registrationId) {
        const { error: notifiedError } = await supabase
          .from('session_registrations')
          .update({ notified_at: new Date().toISOString() })
          .eq('id', registrationId)
        if (notifiedError) {
          console.error('[sessions/register] notified_at update error:', notifiedError.message)
        }
      }
    } catch (emailError) {
      console.error('[sessions/register] Email exception:', emailError)
      await rollbackUnnotifiedRegistration()
      return NextResponse.json(
        { error: 'No pudimos enviar la inscripción. Probá de nuevo.' },
        { status: 502 },
      )
    }

    // Confirmación a quien se anota. Best-effort a propósito: la inscripción ya
    // está guardada y avisada, así que un fallo acá NO puede tirarla abajo ni
    // devolverle un error a alguien que quedó anotado de verdad.
    if (CAN_EMAIL_REGISTRANT) {
      try {
        const { error: confirmationError } = await resend.emails.send(
          {
            from: RESEND_FROM,
            to: [email],
            replyTo: NOTIFICATION_EMAIL,
            subject: `Estás anotado · ${session.edition}`,
            text: [
              `Hola ${input.firstName},`,
              '',
              `Confirmamos tu lugar en ${session.edition}.`,
              `${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`,
              '',
              'Te vamos a escribir con los detalles antes del evento.',
              session.registration.publicUrl,
            ].join('\n'),
            html: `
              <!doctype html>
              <html lang="es">
                <body style="margin:0;background:#f2f5f2;font-family:Arial,sans-serif;color:#182019;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;background:#f2f5f2;">
                    <tr><td align="center">
                      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;overflow:hidden;border-radius:18px;background:#ffffff;">
                        <tr><td style="padding:28px;background:#0c0e0b;">
                          <p style="margin:0;color:#5ae493;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">${escapeHtml(session.edition)}</p>
                          <h1 style="margin:10px 0 0;color:#ffffff;font-size:28px;line-height:1.15;">Estás anotado.</h1>
                        </td></tr>
                        <tr><td style="padding:26px 28px;">
                          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;">Hola ${escapeHtml(input.firstName)}, confirmamos tu lugar.</p>
                          <table width="100%" cellpadding="0" cellspacing="0">
                            <tr><td style="padding:7px 0;color:#7c857d;font-size:12px;">Cuándo</td><td style="padding:7px 0;color:#182019;font-size:13px;font-weight:600;">${escapeHtml(`${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`)}</td></tr>
                          </table>
                          <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#4a544b;">Te vamos a escribir con los detalles antes del evento.</p>
                          <p style="margin:22px 0 0;"><a href="${escapeHtml(session.registration.publicUrl)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#5ae493;color:#0c0e0b;font-size:14px;font-weight:700;text-decoration:none;">Ver la Session</a></p>
                        </td></tr>
                      </table>
                    </td></tr>
                  </table>
                </body>
              </html>
            `,
          },
          { idempotencyKey: `${registrationEmailKey(session.eventId, email)}/confirmation` },
        )

        if (confirmationError) {
          console.error('[sessions/register] Confirmación al inscripto falló:', confirmationError.message)
        }
      } catch (confirmationError) {
        console.error('[sessions/register] Confirmación al inscripto falló:', confirmationError)
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[sessions/register] Unexpected error:', error)
    return NextResponse.json(
      { error: 'Ocurrió un error. Probá de nuevo en unos minutos.' },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido.' }, { status: 405 })
}
