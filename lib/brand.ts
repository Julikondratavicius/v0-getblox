/**
 * Fuente de verdad de dominio y marca.
 *
 * Antes el dominio estaba hardcodeado en ~110 archivos y la marca en ~1.100
 * lugares. Cambiar cualquiera de las dos cosas era una cacería. Acá viven las
 * dos, y todo lo demás las lee de acá.
 *
 * ── Dos topologías ──────────────────────────────────────────────────────────
 *
 * LEGACY (getblox.io): el producto vivía en cinco hosts y el middleware
 * traducía host → path (coach.getblox.io/clientes → /blox/admin/clientes).
 *
 * SINGLE-HOST (dominio nuevo): un solo host y se entra por el path posta
 * (/blox/admin/clientes). Los paths ya existían — el middleware simplemente
 * deja de traducir.
 *
 * El modo NO se elige con un flag: se deriva del host en cada request. Así
 * este código convive con los dos mundos y el corte lo hace el DNS, no un
 * deploy. Nada de flag day.
 */

// ── Marca ────────────────────────────────────────────────────────────────────

/**
 * Nombre visible del producto. Los identificadores internos (rutas /blox/admin,
 * clases CSS, BLOX_SESSION_COOKIE) NO salen de acá a propósito: no son uso
 * público de la marca y renombrarlos es riesgo sin beneficio.
 */
export const BRAND_NAME = 'BLOX'

/** Variante capitalizada, para prosa donde la versalita grita de más. */
export const BRAND_NAME_PROSE = 'Blox'

// ── Dominios ─────────────────────────────────────────────────────────────────

/** Dominio histórico. Se conserva solo para reconocer requests que todavía caen acá. */
export const LEGACY_DOMAIN = 'getblox.io'

/** Los cinco hosts del esquema viejo. */
export const LEGACY_HOSTS = {
  main:     LEGACY_DOMAIN,
  www:      `www.${LEGACY_DOMAIN}`,
  coach:    `coach.${LEGACY_DOMAIN}`,
  club:     `club.${LEGACY_DOMAIN}`,
  athletes: `athletes.${LEGACY_DOMAIN}`,
  hq:       `hq.${LEGACY_DOMAIN}`,
} as const

/** Superficies del producto: cada una es un path base en single-host. */
export const SURFACE_BASE = {
  coach:    '/blox/admin',
  club:     '/club',
  athletes: '/athletes',
  hq:       '/hq',
  main:     '/',
} as const

export type Surface = keyof typeof SURFACE_BASE

// ── Origin absoluto ──────────────────────────────────────────────────────────

/**
 * Origin del sitio, con protocolo y sin barra final.
 *
 * En el cliente y en single-host la respuesta correcta es SIEMPRE el origin
 * actual: no hay nada que configurar y no se puede desincronizar. Solo el
 * server necesita el valor absoluto (mails, tarjetas OG, crons), y ahí sale de
 * env.
 *
 * Orden en el server:
 *   1. NEXT_PUBLIC_SITE_URL       — el que configurás a mano, manda siempre
 *   2. VERCEL_PROJECT_PRODUCTION_URL — lo inyecta Vercel; en un proyecto sin
 *      dominio propio es justamente el <proyecto>.vercel.app
 *   3. localhost                  — dev
 */
export function siteOrigin(): string {
  if (typeof window !== 'undefined') return window.location.origin

  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return stripTrailingSlash(withProtocol(explicit))

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return stripTrailingSlash(withProtocol(vercel))

  return 'http://localhost:3000'
}

function withProtocol(value: string): string {
  return /^https?:\/\//.test(value) ? value : `https://${value}`
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

/** URL absoluta a partir de un path del sitio. */
export function siteUrl(path = '/'): string {
  return `${siteOrigin()}${path.startsWith('/') ? path : `/${path}`}`
}

// ── Resolución de host ───────────────────────────────────────────────────────

export type HostRouting =
  /** Host legacy: hay que traducir host → path como siempre. */
  | { mode: 'legacy-subdomain'; surface: Surface }
  /** Host único (dominio nuevo, vercel.app, preview, localhost): el path manda. */
  | { mode: 'single-host' }

/** Compara host contra un hostname ignorando el puerto. */
function hostIs(host: string, hostname: string): boolean {
  return host === hostname || host.startsWith(`${hostname}:`)
}

/**
 * ¿Por dónde entró este request?
 *
 * Solo los hosts legacy activan el ruteo por subdominio. Cualquier otro host
 * —el dominio nuevo, un preview de Vercel, localhost— es single-host.
 */
export function resolveHostRouting(host: string): HostRouting {
  if (hostIs(host, LEGACY_HOSTS.coach))    return { mode: 'legacy-subdomain', surface: 'coach' }
  if (hostIs(host, LEGACY_HOSTS.club))     return { mode: 'legacy-subdomain', surface: 'club' }
  if (hostIs(host, LEGACY_HOSTS.athletes)) return { mode: 'legacy-subdomain', surface: 'athletes' }
  if (hostIs(host, LEGACY_HOSTS.hq))       return { mode: 'legacy-subdomain', surface: 'hq' }
  if (hostIs(host, LEGACY_HOSTS.main) || hostIs(host, LEGACY_HOSTS.www)) {
    return { mode: 'legacy-subdomain', surface: 'main' }
  }
  return { mode: 'single-host' }
}

/**
 * ¿El SSO necesita el espejo en cookie?
 *
 * Solo en legacy: ahí la sesión tenía que cruzar entre coach./club./athletes.,
 * que son orígenes distintos y no comparten localStorage. En single-host es un
 * solo origen y el espejo sobra.
 */
export function needsCrossSubdomainSso(host: string): boolean {
  return resolveHostRouting(host).mode === 'legacy-subdomain'
}

// ── Origins por superficie (server-side) ─────────────────────────────────────

/**
 * Origin del panel de club.
 *
 * En legacy vive en su propio subdominio; en host único es el mismo sitio y la
 * superficie se alcanza por /club. Quien consuma esto tiene que agregar el path
 * cuando NO es el subdominio — igual que hace la ruta de invitaciones.
 */
export function clubOrigin(): string {
  const origin = siteOrigin()
  return origin.includes(LEGACY_DOMAIN) ? `https://${LEGACY_HOSTS.club}` : origin
}

/**
 * Origin de los links que se le mandan al atleta (/c, /e, /r).
 *
 * Siempre el host principal: nunca un panel. En legacy eso es www; en host
 * único es el sitio, a secas.
 */
export function athleteLinkOrigin(): string {
  const origin = siteOrigin()
  return origin.includes(LEGACY_DOMAIN) ? `https://${LEGACY_HOSTS.www}` : origin
}

// ── Baja del dominio histórico ───────────────────────────────────────────────

/**
 * ¿Qué responde el dominio histórico?
 *
 *   live (default) — sigue sirviendo la app, como siempre
 *   gone           — 404 en TODO: páginas, API, assets
 *
 * Por qué un interruptor y no un borrado: un dominio que ya no controlás no
 * puede devolver 404 — el DNS deja de resolver y el navegador tira un error de
 * red. Para responder 404 el dominio tiene que seguir apuntando acá. Lo que se
 * da de baja es el servicio, no el registro.
 *
 * Arranca en `live` a propósito. Prenderlo antes de que el dominio nuevo esté
 * andando deja la app muerta para todo el mundo.
 */
export type LegacyDomainStatus = 'live' | 'gone'

export function legacyDomainStatus(): LegacyDomainStatus {
  return process.env.LEGACY_DOMAIN_STATUS === 'gone' ? 'gone' : 'live'
}
