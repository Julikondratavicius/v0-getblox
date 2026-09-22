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

import { LEGACY_HOSTS, siteOrigin } from '@/lib/brand'

const MAIN_HOST = LEGACY_HOSTS.main
const CANONICAL_HOST = LEGACY_HOSTS.www

/** Salta el redirect de apex a www: los links compartidos van al host final. */
function canonical(protocol: string, host: string): string {
  return `${protocol}//${host === MAIN_HOST ? CANONICAL_HOST : host}`
}

/**
 * En host único no hay nada que derivar: la app del atleta vive en el mismo
 * origen que el panel, así que el origin actual YA es la respuesta. El pelado
 * de prefijos de abajo solo aplica al esquema viejo de subdominios.
 */
export function clientAppOrigin(): string {
  if (typeof window === 'undefined') return siteOrigin()
  const { protocol, host, origin, hostname } = window.location
  if (hostname === 'localhost' || hostname === '127.0.0.1') return origin
  for (const prefix of ['coach.', 'club.', 'athletes.']) {
    if (host.startsWith(prefix)) return canonical(protocol, host.slice(prefix.length))
  }
  return canonical(protocol, host)
}

/**
 * Sello de version de un link compartido, derivado de la ultima edicion.
 *
 * WhatsApp scrapea el preview UNA vez por URL y despues sirve esa copia
 * durante semanas. Como el link de una rutina es estable (el mismo token toda
 * la vida de la rutina), el coach que renombraba "Caranchos MIERCOLES lineal
 * 22-7" a "...26-8" y volvia a pegar el mismo link seguia viendo la tarjeta
 * vieja. Con el sello la URL cambia en cada edicion y el crawler vuelve a
 * leerla. Base36 de los segundos: corto y siempre [a-z0-9].
 */
export function shareVersion(updatedAt: string | null | undefined): string | null {
  if (!updatedAt) return null
  const ms = new Date(updatedAt).getTime()
  if (!Number.isFinite(ms)) return null
  return Math.floor(ms / 1000).toString(36)
}

/** El sello viaja por la URL: solo se acepta de vuelta si sigue siendo un sello. */
export function isShareVersion(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]{1,12}$/.test(value)
}

/** URL completa del link para compartir una rutina. */
export function routineShareUrl(shareToken: string, version?: string | null): string {
  const base = `${clientAppOrigin()}/r/${shareToken}`
  return isShareVersion(version) ? `${base}?v=${version}` : base
}

/** URL pública de un evento de club (partido, entrenamiento) para el plantel. */
export function eventPublicUrl(eventId: string): string {
  return `${clientAppOrigin()}/e/${eventId}`
}

/** URL personal de la app del atleta. */
export function clientAppUrl(clientToken: string): string {
  return `${clientAppOrigin()}/c/${clientToken}`
}
