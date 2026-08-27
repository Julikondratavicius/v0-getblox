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

const EMAIL_FLOW_VERSION = 'v3'

/**
 * Contrato de esta API: la landing se confirma sólo cuando Resend aceptó el
 * aviso para getbloxapp@gmail.com. Guardar la fila en Supabase queda como
 * respaldo operativo y nunca puede impedir ese aviso.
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

    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('[sessions/register] Falta RESEND_API_KEY.')
      return NextResponse.json(
        { error: 'No pudimos enviar la inscripción. Probá de nuevo.' },
        { status: 503 },
      )
    }

    const resend = new Resend(resendApiKey)
    const cuando = `${session.when.weekday} ${session.when.shortDate} · ${session.when.timeRange}`

    // ── 1. Avisar. Este es el resultado que importa para la landing. ────────
    try {
      const { error: emailError } = await resend.emails.send({
        from: sessionsNotificationFrom(),
        to: [sessionsNotificationEmail()],
        subject: `Nueva inscripción - ${session.edition}`,
        html: `
          <div style="font-family:Arial,sans-serif;padding:24px;color:#182019">
            <h2 style="margin:0 0 20px;color:#2a6b4a">Nueva inscripción a ${escapeHtml(session.edition)}</h2>
            <p><strong>Nombre:</strong> ${escapeHtml(`${input.firstName} ${input.lastName}`)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Cuándo:</strong> ${escapeHtml(cuando)}</p>
            <p style="margin-top:24px"><a href="https://www.getblox.io/hq/sessions">Ver inscripciones</a></p>
          </div>
        `,
      })

      if (emailError) {
        console.error('[sessions/register] Aviso interno falló:', emailError.message)
        return NextResponse.json(
          { error: 'No pudimos enviar la inscripción. Probá de nuevo.' },
          { status: 502 },
        )
      }
    } catch (emailError) {
      console.error('[sessions/register] Aviso interno falló:', emailError)
      return NextResponse.json(
        { error: 'No pudimos enviar la inscripción. Probá de nuevo.' },
        { status: 502 },
      )
    }

    // ── 2. Guardar. Es un respaldo de la inscripción, no un bloqueo del mail.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[sessions/register] Aviso enviado, pero falta configuración de Supabase.')
      return NextResponse.json({ ok: true, notificationStatus: 'accepted' })
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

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

    // La misma persona puede volver a anotarse y volver a generar el aviso.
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

    if (insertError || !registration) {
      console.error('[sessions/register] Aviso enviado, pero Supabase no guardó la inscripción:', insertError?.message)
      return NextResponse.json({ ok: true, notificationStatus: 'accepted' })
    }

    const { error: notifiedError } = await supabase
      .from('session_registrations')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', registration.id)
    if (notifiedError) {
      console.error('[sessions/register] notified_at update error:', notifiedError.message)
    }

    return NextResponse.json({ ok: true, notificationStatus: 'accepted' })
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
