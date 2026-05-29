/* BLOX Service Worker — cache-first for static assets, network-first for API */
const CACHE = 'blox-v1'
const PRECACHE = ['/favicon.svg', '/apple-icon.png']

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
