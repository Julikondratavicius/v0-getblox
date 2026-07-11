import 'server-only'
import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'

/**
 * Envío de notificaciones Web Push.
 *
 * Usa las claves VAPID (NEXT_PUBLIC_VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY).
 * No depende de ningún servicio externo de pago: el navegador (FCM/APNs/Mozilla)
 * entrega la notificación gratis. Ver supabase/migrations/*push_subscriptions*.
 */

export type PushPayload = {
  title: string
  body:  string
  url?:  string
  tag?:  string
  icon?: string
}

let configured = false
export function configureWebPush(): boolean {
  if (configured) return true
  const publicKey  = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject    = process.env.VAPID_SUBJECT || 'mailto:getbloxapp@gmail.com'
  if (!publicKey || !privateKey) {
    console.warn('[push] VAPID keys no configuradas — se omite el envío')
    return false
  }
  webpush.setVapidDetails(subject, publicKey, privateKey)
  configured = true
  return true
}

export function pushAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

type SubRow = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }

/**
 * Envía `payload` a todos los devices suscriptos de los `userIds` dados.
 * Limpia las suscripciones muertas (404/410). Nunca tira: si falla, loguea.
 */
export async function sendPushToUsers(userIds: string[], payload: PushPayload): Promise<{ sent: number; sentUserIds: string[] }> {
  const unique = Array.from(new Set(userIds.filter(Boolean)))
  if (unique.length === 0 || !configureWebPush()) return { sent: 0, sentUserIds: [] }

  const supabase = pushAdmin()
  const { data: subs } = await supabase
    .from('push_subscriptions')
    .select('id, user_id, endpoint, p256dh, auth')
    .in('user_id', unique)

  const rows = (subs ?? []) as SubRow[]
  if (rows.length === 0) return { sent: 0, sentUserIds: [] }

  const body = JSON.stringify(payload)
  const stale: string[] = []
  const sentUsers = new Set<string>()
  let sent = 0

  await Promise.all(rows.map(async (s) => {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        body,
      )
      sent++
      sentUsers.add(s.user_id)
    } catch (err) {
      const status = (err as { statusCode?: number })?.statusCode
      if (status === 404 || status === 410) stale.push(s.id)
      else console.error('[push] error enviando', status)
    }
  }))

  if (stale.length > 0) {
    await supabase.from('push_subscriptions').delete().in('id', stale)
  }

  return { sent, sentUserIds: Array.from(sentUsers) }
}
