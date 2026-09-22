/**
 * URL de una sección del panel de club.
 *
 * En producción el admin del coach vive en coach.getblox.io y el panel de club en
 * club.getblox.io — subdominios distintos, así que hace falta un link absoluto.
 * En local y en preview es el mismo host y alcanza con la ruta relativa /club.
 *
 * Usar siempre esto en vez de hardcodear https://club.getblox.io: de lo contrario
 * los links no funcionan en local y no se puede probar nada.
 */

import { LEGACY_HOSTS, clubOrigin } from '@/lib/brand'

const CLUB_HOST  = LEGACY_HOSTS.club
const COACH_HOST = LEGACY_HOSTS.coach

export function clubPanelHref(slug: string, section = 'dashboard'): string {
  const path = `/${slug}/${section}`.replace(/\/+$/, '')

  if (typeof window !== 'undefined' && window.location.host === COACH_HOST) {
    return `https://${CLUB_HOST}${path}`
  }
  if (typeof window !== 'undefined' && window.location.host === CLUB_HOST) {
    return path
  }
  return `/club${path}`
}

/** Link al selector de clubes cuando el usuario tiene más de uno. */
export function clubPickerHref(): string {
  if (typeof window !== 'undefined' && window.location.host === COACH_HOST) {
    return `https://${CLUB_HOST}/`
  }
  return '/club'
}

/**
 * URL ABSOLUTA de una sección del panel de club, para copiar y compartir.
 *
 * clubPanelHref() devuelve una ruta relativa cuando ya estás en el host
 * correcto — perfecto para navegar, inservible para pegar en un mensaje. Esta
 * siempre devuelve el link completo.
 */
export function clubPanelUrl(slug: string, section = 'dashboard'): string {
  const origin = clubOrigin()
  const path   = `/${slug}/${section}`.replace(/\/+$/, '')
  // En el subdominio de club el prefijo /club lo agrega el middleware; en host
  // único se entra por el path posta.
  return origin.includes(LEGACY_HOSTS.club) ? `${origin}${path}` : `${origin}/club${path}`
}
