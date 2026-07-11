/**
 * POST /api/push/notify-message   { message_id, client_token? }
 *
 * Manda un push al destinatario de un mensaje recién enviado. Best-effort:
 * lo llaman los clientes (coach y atleta) apenas guardan el mensaje, sin
 * bloquear el envío. Nunca tira: si algo falla, responde ok:false y loguea.
 *
 * Autorización (evita que cualquiera dispare pushes con message_ids ajenos):
 *   • outbound (coach → atleta): Bearer del coach, debe ser el trainer del mensaje.
 *   • inbound  (atleta → coach): client_token, debe mapear al cliente del mensaje.
 */

import { NextRequest, NextResponse } from 'next/server'
import { pushAdmin, sendPushToUsers } from '@/lib/push/webpush'

type MessageRow = {
  id: string
  trainer_id: string | null
  client_id: string
  direction: 'inbound' | 'outbound' | string
  body: string | null
  channel: string | null
}

function preview(body: string | null): string {
  const t = (body ?? '').trim().replace(/\s+/g, ' ')
  return t.length > 120 ? t.slice(0, 117) + '…' : (t || 'Nuevo mensaje')
}

export async function POST(req: NextRequest) {
  try {
    const supabase = pushAdmin()
    const body = await req.json().catch(() => null) as { message_id?: string; client_token?: string } | null
    const messageId = body?.message_id
    if (!messageId) return NextResponse.json({ ok: false, error: 'message_id requerido' }, { status: 400 })

    const { data: msg } = await supabase
      .from('messages')
      .select('id, trainer_id, client_id, direction, body, channel')
      .eq('id', messageId)
      .maybeSingle()

    const message = msg as MessageRow | null
    if (!message) return NextResponse.json({ ok: false, error: 'Mensaje no encontrado' }, { status: 404 })

    // Las notas internas del coach no van a nadie.
    if (message.channel === 'note') return NextResponse.json({ ok: true, notified: 0, skipped: 'note' })

    // Datos del cliente involucrado (destino o remitente según la dirección).
    const { data: clientRow } = await supabase
      .from('clients')
      .select('id, name, user_id, client_token, trainer_id')
      .eq('id', message.client_id)
      .maybeSingle()
    const client = clientRow as {
      id: string; name: string | null; user_id: string | null; client_token: string | null; trainer_id: string | null
    } | null
    if (!client) return NextResponse.json({ ok: false, error: 'Cliente no encontrado' }, { status: 404 })

    const bearer = req.headers.get('Authorization')?.replace('Bearer ', '')
    const clientToken = body?.client_token

    let recipientUserId: string | null = null
    let title = 'BLOX'
    let url = '/'

    if (message.direction === 'outbound') {
      // Coach → atleta. Autoriza el coach dueño del mensaje.
      if (!bearer) return NextResponse.json({ ok: false, error: 'Falta Bearer del coach' }, { status: 401 })
      const { data: { user } } = await supabase.auth.getUser(bearer)
      if (!user || user.id !== message.trainer_id) {
        return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 403 })
      }
      recipientUserId = client.user_id
      // Nombre del coach para el título.
      const { data: trainer } = await supabase.from('trainers').select('name').eq('id', message.trainer_id).maybeSingle()
      const coachName = (trainer as { name?: string } | null)?.name?.split(' ')[0]
      title = coachName ? `💬 ${coachName}` : '💬 Tu entrenador'
      url = client.client_token ? `/c/${client.client_token}/mensajes` : '/'
    } else {
      // Atleta → coach. Autoriza el token del atleta que mandó el mensaje.
      if (!clientToken || clientToken !== client.client_token) {
        return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 403 })
      }
      recipientUserId = message.trainer_id
      title = client.name ? `💬 ${client.name.split(' ')[0]}` : '💬 Nuevo mensaje'
      url = '/blox/admin/mensajes'
    }

    if (!recipientUserId) {
      // El destinatario todavía no vinculó su cuenta / no está suscripto.
      return NextResponse.json({ ok: true, notified: 0, skipped: 'no_recipient_user' })
    }

    const result = await sendPushToUsers([recipientUserId], {
      title,
      body: preview(message.body),
      url,
      tag: `msg-${message.client_id}`,
    })

    return NextResponse.json({ ok: true, notified: result.sent })
  } catch (err) {
    console.error('[push/notify-message]', err)
    return NextResponse.json({ ok: false, error: 'Error interno' }, { status: 500 })
  }
}
