import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { z } from 'zod'
import { getSession } from '@/lib/sessions/events'
import { normalizeSessionEmail } from '@/lib/sessions/email'
import {
  sessionsNotificationEmail,
  sessionsNotificationFrom,
} from '@/lib/sessions/email-config'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/security/rate-limit'

const EMAIL_FLOW_VERSION = 'v2'

/**
 * Contrato de esta API: una inscripción se responde OK únicamente si quedó
 * guardada en Postgres.
 *
 * Antes había un "respaldo durable" sobre `rate_limits` para cuando la
 * migración todavía no estaba corrida. No era durable: si la función
 * `consume_rate_limit` tampoco existe, el limiter cae a memoria, y en serverless
 * la memoria muere con la lambda. Resultado: la API devolvía `ok: true` y la
 * inscripción no existía en ninguna parte. Eso ya no puede pasar — sin tabla,
 * la API falla fuerte y a la vista.
 *
 * El mail es una NOTIFICACIÓN, no el registro. Si Resend falla, la inscripción
 * sigue guardada y se ve en /hq/sessions; `notified_at` queda en null para saber
 * exactamente a quién no se le avisó.
 */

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
  return (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    /session_registrations.*not found/i.test(error.message ?? '')
  )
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

    // Tope alto: sólo frena un bot. Probar la inscripción muchas veces seguidas
    // desde la misma IP tiene que poder hacerse sin chocarse con el limitador.
    const ipLimit = await checkRateLimit({
      scope: `session-registration:${EMAIL_FLOW_VERSION}:ip`,
      identifier: getClientIp(request),
      limit: 120,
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
      return NextResponse.json({ error: 'Escribí un email válido.', field: 'email' }, { status: 400 })
    }

    // Sin tope por email: hay que poder anotarse y volver a probar con el mismo
    // mail las veces que haga falta. Lo único que frena abuso es el tope por IP.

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

    // ── 1. Guardar. Es lo único que define si la inscripción existe. ─────────
    let { data: registration, error: insertError } = await supabase
      .from('session_registrations')
      .insert({
        event_id: session.eventId,
        first_name: input.firstName,
        last_name: input.lastName,
        email,
        email_normalized: email,
      })
      .select('id')
      .single()

    /**
     * Mail repetido: NO se rechaza.
     *
     * El índice único sigue existiendo (una persona = una fila), pero volver a
     * anotarse con el mismo mail actualiza la fila y vuelve a mandar el aviso,
     * en vez de devolver un 409. Así se puede probar el circuito completo las
     * veces que haga falta sin quedar bloqueado por el propio mail.
     */
    if (insertError?.code === '23505') {
      const { data: updated, error: updateError } = await supabase
        .from('session_registrations')
        .update({ first_name: input.firstName, last_name: input.lastName, email })
        .eq('event_id', session.eventId)
        .eq('email_normalized', email)
        .select('id')
        .single()

      registration = updated
      insertError = updateError
    }

    if (isMissingRegistrationTable(insertError)) {
      console.error(
        '[sessions/register] FALTA LA TABLA session_registrations. Correr la migración ' +
          'supabase/migrations/20260814170000_session_registrations.sql. ' +
          'Hasta entonces la inscripción se rechaza para no perder gente en silencio.',
      )
      return NextResponse.json(
        { error: 'La inscripción no está disponible en este momento. Escribinos y te anotamos.' },
        { status: 503 },
      )
    }

    if (insertError || !registration) {
      console.error('[sessions/register] Supabase insert error:', insertError?.message)
      return NextResponse.json(
        { error: 'No pudimos guardar la inscripción. Probá de nuevo.' },
        { status: 500 },
      )
    }

    // A partir de acá la persona YA está anotada. Nada de lo que sigue puede
    // hacerle creer lo contrario.
    const { count } = await supabase
      .from('session_registrations')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', session.eventId)

    const total = count ?? null

    // ── 2. Avisar. Best-effort: `notified_at` deja el rastro de qué salió. ───
    const resendApiKey = process.env.RESEND_API_KEY
    let notificationStatus: 'accepted' | 'failed' | 'not_configured' = 'not_configured'
    if (!resendApiKey) {
      console.error('[sessions/register] Falta RESEND_API_KEY: inscripción guardada sin aviso.')
      return NextResponse.json({ ok: true, notificationStatus })
    }

    const resend = new Resend(resendApiKey)
    const cuando = `${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`

    try {
      const totalSuffix = total !== null ? ` · #${total}` : ''

      // Un solo correo HTML a la casilla interna. No se le manda nada a la
      // persona que se anotó; este flujo sólo confirma su lugar en la landing.
      const { error: emailError } = await resend.emails.send({
        from: sessionsNotificationFrom(),
        to: [sessionsNotificationEmail()],
        subject: `Nueva inscripcion - ${session.edition}${totalSuffix}`,
        html: `
          <div style="font-family:Arial,sans-serif;padding:24px;color:#182019">
            <h2 style="margin:0 0 20px;color:#2a6b4a">Nueva inscripción a ${escapeHtml(session.edition)}</h2>
            <p><strong>Nombre:</strong> ${escapeHtml(`${input.firstName} ${input.lastName}`)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Cuándo:</strong> ${escapeHtml(cuando)}</p>
            ${total !== null ? `<p><strong>Total:</strong> ${total} inscripciones</p>` : ''}
            <p style="margin-top:24px"><a href="https://www.getblox.io/hq/sessions">Ver inscripciones</a></p>
          </div>
        `,
      })

      if (emailError) {
        console.error('[sessions/register] Aviso interno falló:', emailError.message)
      } else {
        notificationStatus = 'accepted'
        const { error: notifiedError } = await supabase
          .from('session_registrations')
          .update({ notified_at: new Date().toISOString() })
          .eq('id', registration.id)
        if (notifiedError) {
          console.error('[sessions/register] notified_at update error:', notifiedError.message)
        }
      }
    } catch (emailError) {
      console.error('[sessions/register] Aviso interno falló:', emailError)
    }

    if (notificationStatus !== 'accepted') notificationStatus = 'failed'
    return NextResponse.json({ ok: true, notificationStatus })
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
