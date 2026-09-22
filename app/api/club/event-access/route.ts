/**
 * POST /api/club/event-access
 * Body: { event_id: string, email: string }
 *
 * El jugador que abrió /e/[eventId] en un device sin su app pone su email.
 * Buscamos al jugador en el club del evento por email y le enviamos a SU correo
 * su link personal de acceso (/c/[token]/convocatoria/[eventId]). El token nunca se
 * devuelve al navegador: solo viaja al email verificado del jugador.
 *
 * Para un jugador nuevo (sin contraseña creada) ese link lo lleva a su app
 * donde crea su contraseña; para uno existente es su acceso directo.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { athleteLinkOrigin } from '@/lib/brand'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const body = await req.json() as { event_id: string; email: string }
    const eventId = body.event_id
    const email   = body.email?.trim().toLowerCase()

    if (!eventId || !email) {
      return NextResponse.json({ error: 'event_id y email requeridos' }, { status: 400 })
    }

    const { data: event } = await supabase
      .from('club_events')
      .select('id, club_id, title, opponent')
      .eq('id', eventId)
      .maybeSingle()
    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    // Buscar al jugador por email dentro del club del evento.
    const { data: player } = await supabase
      .from('players')
      .select('id, full_name, client_id, user_id')
      .eq('club_id', event.club_id as string)
      .ilike('email', email)
      .maybeSingle()

    if (!player) {
      return NextResponse.json({ found: false })
    }

    // Token de acceso del jugador (vía su cliente vinculado).
    let clientToken: string | null = null
    if (player.client_id) {
      const { data: client } = await supabase
        .from('clients').select('client_token').eq('id', player.client_id as string).maybeSingle()
      clientToken = (client?.client_token as string | undefined) ?? null
    }

    if (!clientToken) {
      // El jugador existe pero no tiene token de app todavía: avisamos al staff.
      return NextResponse.json({ found: true, sent: false, reason: 'sin_acceso' })
    }

    const playerOrigin = process.env.NEXT_PUBLIC_PLAYER_ORIGIN ?? athleteLinkOrigin()
    // Cae directo en la pantalla de respuesta de ese partido, no en la agenda.
    const link = `${playerOrigin}/c/${clientToken}/convocatoria/${eventId}`
    const isNew = !player.user_id

    const { data: club } = await supabase
      .from('clubs').select('name').eq('id', event.club_id as string).maybeSingle()

    if (process.env.RESEND_API_KEY) {
      const resend    = new Resend(process.env.RESEND_API_KEY)
      const clubName  = esc(club?.name ?? 'tu club')
      const safeLink  = esc(link)
      const safeName  = esc(player.full_name ?? '')
      const matchName = esc(event.opponent ? `vs ${event.opponent}` : (event.title ?? 'el partido'))

      await resend.emails.send({
        from:    'Blox <noreply@getblox.io>',
        to:      [email],
        subject: `Confirmá tu disponibilidad · ${club?.name ?? 'tu club'} · BLOX`,
        html: `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f0f9f4;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9f4;padding:40px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #c8ecd8;">
      <tr><td style="background:#0c1e14;padding:28px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">BLOX · ${clubName}</p>
        <p style="margin:10px 0 0;color:#ffffff;font-size:22px;font-weight:800;line-height:1.3;">Confirmá tu disponibilidad</p>
      </td></tr>
      <tr><td style="padding:32px 40px;">
        <p style="margin:0 0 6px;color:#302f2b;font-size:16px;line-height:1.6;">Hola <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 16px;color:#5e5d5c;font-size:14px;line-height:1.6;">
          Tu club compartió <strong>${matchName}</strong>. ${isNew ? 'Entrá para crear tu contraseña y responder si vas a estar.' : 'Entrá a tu app para responder si vas a estar.'}
        </p>
        <table cellpadding="0" cellspacing="0">
          <tr><td style="background:#2a6b4a;border-radius:12px;">
            <a href="${safeLink}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">${isNew ? 'Crear mi contraseña y responder' : 'Responder ahora'} &rarr;</a>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;color:#9ca3af;font-size:12px;">Este link es tu acceso personal. No lo compartas.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
      })
    }

    return NextResponse.json({ found: true, sent: true, is_new: isNew })
  } catch (err) {
    console.error('[club/event-access POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
