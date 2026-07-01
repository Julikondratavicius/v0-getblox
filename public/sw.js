/* BLOX Service Worker — cache-first for static assets, network-first for API */
const CACHE = 'blox-v4'
const PRECACHE = ['/favicon.svg']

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

  // Always network-first for Supabase, API routes and Next.js RSC
  if (
    url.includes('supabase.co') ||
    url.includes('/api/') ||
    url.includes('_next/data') ||
    e.request.method !== 'GET'
  ) {
    e.respondWith(fetch(e.request))
    return
  }

  // Network-first with cache fallback for everything else
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && res.status < 400) {
          const clone = res.clone()
          caches.open(CACHE).then((c) => c.put(e.request, clone))
        }
        return res
      })
      .catch(() => caches.match(e.request)),
  )
})
