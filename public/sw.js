/* BLOX Service Worker — network-only for HTML, network-first for assets/API */
const CACHE = 'blox-v6'
const PRECACHE = ['/favicon.svg']

/**
 * Última línea: un asset sin red y sin copia en caché tiene que devolver una
 * Response igual. Devolver undefined (o dejar que la promesa rechace) hace que
 * el navegador tire "Failed to convert value to 'Response'".
 */
function OFFLINE_RESPONSE() {
  return new Response('', { status: 503, statusText: 'Sin conexión' })
}

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// ── Web Push ─────────────────────────────────────────────────────────────────
self.addEventListener('push', (e) => {
  let data = {}
  try {
    data = e.data ? e.data.json() : {}
  } catch {
    data = { body: e.data ? e.data.text() : '' }
  }

  const title = data.title || 'BLOX'
  const options = {
    body:  data.body || '',
    icon:  data.icon || '/pwa-512.png',
    badge: '/favicon.svg',
    tag:   data.tag || undefined,
    renotify: !!data.tag,
    data:  { url: data.url || '/' },
  }

  e.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'

  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      // Si ya hay una ventana abierta, la enfocamos y navegamos.
      for (const client of clients) {
        if ('focus' in client) {
          if ('navigate' in client) { try { client.navigate(url) } catch (_) {} }
          return client.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})

self.addEventListener('fetch', (e) => {
  const url = e.request.url

  // Solo manejar http/https — ignorar chrome-extension://, data:, etc.
  if (!url.startsWith('http://') && !url.startsWith('https://')) return

  // Documentos HTML (navegación): SIEMPRE network, nunca cachear ni servir
  // HTML viejo. Un HTML cacheado referencia chunks de un build anterior que,
  // tras un deploy, ya no existen → 404 en _next/static (css/js). Sirviendo el
  // HTML siempre fresco, las refs de chunks son siempre las del deploy vigente.
  //
  // Se sale SIN respondWith a propósito. Antes hacía `respondWith(fetch(req))`,
  // que es un pass-through que no agrega nada pero SÍ rompe: si el fetch
  // rechaza (sin señal, o un redirect cross-origin frenado por CORS), el
  // respondWith recibe una promesa rechazada y el navegador tira
  // "FetchEvent resulted in a network error response: the promise was
  // rejected" + "Failed to convert value to 'Response'". Sin interceptar, el
  // navegador hace su propio pedido y muestra su página de error nativa.
  if (e.request.mode === 'navigate') return

  // Supabase, rutas de API, RSC y todo lo que no sea GET: misma lógica, van
  // directo a la red sin que el SW se meta en el medio.
  //
  // Supabase se detecta por PATH y no por dominio. Nació porque en producción
  // corría sobre un dominio propio (auth.getblox.io) y el viejo chequeo de
  // "supabase.co" no lo agarraba: las respuestas con datos del atleta
  // terminaban en la caché del navegador.
  //
  // Ese custom domain se dio de baja al volver al plan Free y hoy la API vuelve
  // a estar en *.supabase.co, pero el chequeo por path se queda igual: es el que
  // aguanta cualquier cambio de host sin que haya que tocar el SW (y un SW viejo
  // cacheado en el celu de un atleta puede seguir vivo semanas).
  if (
    url.includes('/rest/v1/') ||
    url.includes('/auth/v1/') ||
    url.includes('/storage/v1/') ||
    url.includes('/realtime/v1/') ||
    url.includes('supabase.co') ||
    url.includes('/api/') ||
    url.includes('_next/data') ||
    url.includes('_rsc=') ||
    e.request.method !== 'GET'
  ) {
    return
  }

  // Assets: network-first con la caché como red de contención.
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && res.status < 400) {
          const clone = res.clone()
          caches.open(CACHE).then((c) => c.put(e.request, clone))
        }
        return res
      })
      .catch(() =>
        // `caches.match` resuelve UNDEFINED cuando no hay nada cacheado, y
        // respondWith(undefined) es el otro origen del "Failed to convert
        // value to 'Response'". Siempre tiene que salir una Response real.
        caches.match(e.request).then((cached) => cached || OFFLINE_RESPONSE()),
      ),
  )
})
