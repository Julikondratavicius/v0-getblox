'use client'

/**
 * Suscripción a Web Push desde el navegador.
 * Pide permiso, se suscribe con la clave pública VAPID y guarda la
 * suscripción en el servidor (/api/push/subscribe).
 */

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function pushPermission(): NotificationPermission | null {
  if (typeof Notification === 'undefined') return null
  return Notification.permission
}

export type SubscribeResult = 'ok' | 'denied' | 'unsupported' | 'error'

type SubscribeOptions = {
  accessToken?: string
  clientToken?: string
}

type StoredSubscription = { endpoint?: string; keys?: { p256dh?: string; auth?: string } }

function subscriptionToStored(sub: PushSubscription): StoredSubscription | null {
  const json = sub.toJSON() as StoredSubscription
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return null
  return json
}

async function saveSubscription(sub: PushSubscription, options: SubscribeOptions): Promise<boolean> {
  const json = subscriptionToStored(sub)
  if (!json) return false

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (options.accessToken) headers.Authorization = `Bearer ${options.accessToken}`

  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      subscription: { endpoint: json.endpoint, keys: { p256dh: json.keys!.p256dh, auth: json.keys!.auth } },
      client_token: options.clientToken,
      user_agent: navigator.userAgent,
    }),
  })

  return res.ok
}

export async function getExistingPushSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return await reg.pushManager.getSubscription()
}

export async function syncExistingPushSubscription(options: SubscribeOptions): Promise<SubscribeResult> {
  if (!pushSupported()) return 'unsupported'
  if (pushPermission() !== 'granted') return 'denied'

  try {
    const existing = await getExistingPushSubscription()
    if (!existing) return 'error'
    return await saveSubscription(existing, options) ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}

/**
 * Pide permiso y suscribe el device. Devuelve el resultado para que la UI
 * muestre el estado. `token` = access_token de Supabase del usuario logueado.
 */
export async function subscribeToPush(options: SubscribeOptions): Promise<SubscribeResult> {
  if (!pushSupported()) return 'unsupported'

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  if (!publicKey) return 'error'

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') return 'denied'

    const reg = await navigator.serviceWorker.ready
    const existing = await reg.pushManager.getSubscription()
    const sub = existing ?? await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    })

    return await saveSubscription(sub, options) ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}
