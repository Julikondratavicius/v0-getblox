/**
 * Storage de sesión compartido entre subdominios de getblox.io (SSO).
 *
 * Problema: la app corre en varios subdominios (coach./club./athletes.getblox.io)
 * y la sesión de Supabase se guardaba en localStorage, que está aislado por
 * origen. Al cambiar de subdominio la sesión no viajaba → pedía login de nuevo.
 *
 * Solución: localStorage sigue siendo la fuente primaria (nada cambia en el
 * mismo subdominio, nadie se desloguea), pero además espejamos la sesión en una
 * cookie con Domain=.getblox.io. Al entrar a otro subdominio con localStorage
 * vacío, hidratamos desde esa cookie → login automático.
 *
 * Falla segura: TODA operación de cookie está envuelta en try/catch y el
 * localStorage se toca SIEMPRE primero. Si el espejo fallara, el peor caso es el
 * comportamiento anterior (login por subdominio) — nunca rompe el login primario.
 *
 * Solo espejamos la clave de sesión (`...auth-token`), no el code-verifier de
 * PKCE (ese es transitorio y same-origin por diseño del flujo OAuth).
 */

// Cada cookie va en base al valor ya url-encodeado, para no pasar los ~4KB por cookie.
const CHUNK_SIZE = 3500
// Cuántas cookies-chunk barrer al limpiar cuando no sabemos el conteo exacto.
const MAX_PROBE = 12
// Prefijo propio: NO reusar la key cruda de Supabase como nombre de cookie, para
// no colisionar con las cookies que @supabase/ssr (server/middleware) escribe con
// el mismo patrón `sb-<ref>-auth-token.0`. Ese cliente ignora este prefijo.
const COOKIE_PREFIX = 'blox_sso__'

function cookieBase(key: string): string {
  return `${COOKIE_PREFIX}${key}`
}

/** Dominio compartido solo en getblox.io (prod). En localhost/preview → null (host-scoped). */
function sharedDomain(): string | null {
  if (typeof window === 'undefined') return null
  const h = window.location.hostname
  if (h === 'getblox.io' || h.endsWith('.getblox.io')) return '.getblox.io'
  return null
}

/** Solo la clave de sesión se espeja a cookie; el code-verifier queda local. */
function shouldMirror(key: string): boolean {
  return key.includes('auth-token') && !key.includes('code-verifier') && sharedDomain() !== null
}

function writeCookie(name: string, value: string): void {
  const domain = sharedDomain()
  if (!domain) return
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${value}; Domain=${domain}; Path=/; Max-Age=34560000; SameSite=Lax${secure}`
}

function readCookie(name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = document.cookie.match(new RegExp('(?:^|; )' + escaped + '=([^;]*)'))
  return match ? match[1]! : null
}

function deleteCookie(name: string): void {
  const domain = sharedDomain()
  if (!domain) return
  document.cookie = `${name}=; Domain=${domain}; Path=/; Max-Age=0; SameSite=Lax`
}

function writeChunked(key: string, value: string): void {
  deleteChunked(key)
  const base = cookieBase(key)
  const enc = encodeURIComponent(value)
  const count = Math.ceil(enc.length / CHUNK_SIZE) || 1
  writeCookie(`${base}.n`, String(count))
  for (let i = 0; i < count; i++) {
    writeCookie(`${base}.${i}`, enc.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE))
  }
}

function readChunked(key: string): string | null {
  const base = cookieBase(key)
  const n = readCookie(`${base}.n`)
  if (!n) return null
  const count = parseInt(n, 10)
  if (!Number.isFinite(count) || count <= 0) return null
  let enc = ''
  for (let i = 0; i < count; i++) {
    const part = readCookie(`${base}.${i}`)
    if (part == null) return null
    enc += part
  }
  try {
    return decodeURIComponent(enc)
  } catch {
    return null
  }
}

function deleteChunked(key: string): void {
  const base = cookieBase(key)
  const n = readCookie(`${base}.n`)
  const count = n ? parseInt(n, 10) : 0
  deleteCookie(`${base}.n`)
  const upTo = Math.max(Number.isFinite(count) ? count : 0, MAX_PROBE)
  for (let i = 0; i < upTo; i++) deleteCookie(`${base}.${i}`)
}

/**
 * Barrido de espejos huérfanos.
 *
 * La clave de sesión de Supabase se deriva del host: supabase-js usa
 * `sb-<primer-label-del-host>-auth-token`. Con el custom domain era
 * `sb-auth-auth-token`; con la URL nativa pasa a ser `sb-<ref>-auth-token`.
 *
 * O sea: cambiar NEXT_PUBLIC_SUPABASE_URL cambia la clave, y los espejos de la
 * clave anterior quedan en .getblox.io con Max-Age de 400 días. Son inertes
 * (nadie los lee) pero se mandan en TODOS los requests a TODOS los subdominios,
 * y son chunks de 3.5KB: eso infla los headers al pedo y puede llegar a rozar el
 * límite del server. Los barremos la primera vez que tocamos un espejo válido.
 */
let swept = false

function sweepForeignMirrors(currentKey: string): void {
  if (swept) return
  swept = true
  if (sharedDomain() === null) return
  const keep = cookieBase(currentKey)
  const seen = new Set<string>()
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0]?.trim()
    if (!name || !name.startsWith(COOKIE_PREFIX)) continue
    // Sacamos el sufijo de chunk (".n" o ".0", ".1", …) para quedarnos con la base.
    const base = name.replace(/\.(n|\d+)$/, '')
    if (base === keep || seen.has(base)) continue
    seen.add(base)
    deleteCookie(name)
    deleteCookie(`${base}.n`)
    for (let i = 0; i < MAX_PROBE; i++) deleteCookie(`${base}.${i}`)
  }
}

/**
 * Adapter compatible con la interfaz `storage` de Supabase (getItem/setItem/
 * removeItem). localStorage primario + espejo en cookie compartida.
 */
export const crossDomainStorage = {
  getItem(key: string): string | null {
    let ls: string | null = null
    try {
      ls = window.localStorage.getItem(key)
    } catch {
      /* noop */
    }
    if (!shouldMirror(key)) return ls
    try {
      sweepForeignMirrors(key)
    } catch {
      /* noop */
    }
    if (ls != null) return ls
    try {
      const fromCookie = readChunked(key)
      // Rehidratamos localStorage para que el resto de la app lo encuentre normal.
      if (fromCookie != null) {
        try {
          window.localStorage.setItem(key, fromCookie)
        } catch {
          /* noop */
        }
      }
      return fromCookie
    } catch {
      return null
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value)
    } catch {
      /* noop */
    }
    if (!shouldMirror(key)) return
    try {
      sweepForeignMirrors(key)
    } catch {
      /* noop */
    }
    try {
      writeChunked(key, value)
    } catch {
      /* noop */
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* noop */
    }
    if (!shouldMirror(key)) return
    try {
      deleteChunked(key)
    } catch {
      /* noop */
    }
  },
}
