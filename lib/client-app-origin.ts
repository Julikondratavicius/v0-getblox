/**
 * Origin de la app del atleta (dominio principal).
 *
 * El panel del coach/club vive en subdominios (coach./club./athletes.) pero la
 * app del atleta y los links compartibles (/c, /e, /r) van SIEMPRE al dominio
 * principal. Este helper deriva ese origin quitando el prefijo de subdominio.
 * En localhost usa el origin actual.
 *
 * Ojo con el `www`: getblox.io responde 307 hacia www.getblox.io. Un redirect
 * de más en un link compartido es un preview menos — varios crawlers de
 * mensajería no lo siguen y muestran la URL pelada. Por eso los links salen
 * derecho al host final.
 */

const MAIN_HOST = 'getblox.io'
const CANONICAL_HOST = `www.${MAIN_HOST}`

/** Salta el redirect de apex a www: los links compartidos van al host final. */
function canonical(protocol: string, host: string): string {
  return `${protocol}//${host === MAIN_HOST ? CANONICAL_HOST : host}`
}

export function clientAppOrigin(): string {
  if (typeof window === 'undefined') return `https://${CANONICAL_HOST}`
  const { protocol, host, origin, hostname } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') return origin
  for (const prefix of ['coach.', 'club.', 'athletes.']) {
    if (host.startsWith(prefix)) return canonical(protocol, host.slice(prefix.length))
  }
  return canonical(protocol, host)
}

/** URL completa del link para compartir una rutina. */
export function routineShareUrl(shareToken: string): string {
  return `${clientAppOrigin()}/r/${shareToken}`
}

/** URL pública de un evento de club (partido, entrenamiento) para el plantel. */
export function eventPublicUrl(eventId: string): string {
  return `${clientAppOrigin()}/e/${eventId}`
}

/** URL personal de la app del atleta. */
export function clientAppUrl(clientToken: string): string {
  return `${clientAppOrigin()}/c/${clientToken}`
}
