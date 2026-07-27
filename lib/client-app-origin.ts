/**
 * Origin de la app del atleta (dominio principal).
 *
 * El panel del coach/club vive en subdominios (coach./club./athletes.) pero la
 * app del atleta y los links compartibles (/c, /e, /r) van SIEMPRE al dominio
 * principal. Este helper deriva ese origin quitando el prefijo de subdominio.
 * En localhost usa el origin actual.
 */
export function clientAppOrigin(): string {
  if (typeof window === 'undefined') return 'https://getblox.io'
  const { protocol, host, origin, hostname } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') return origin
  for (const prefix of ['coach.', 'club.', 'athletes.']) {
    if (host.startsWith(prefix)) return `${protocol}//${host.slice(prefix.length)}`
  }
  return origin
}

/** URL completa del link para compartir una rutina. */
export function routineShareUrl(shareToken: string): string {
  return `${clientAppOrigin()}/r/${shareToken}`
}
