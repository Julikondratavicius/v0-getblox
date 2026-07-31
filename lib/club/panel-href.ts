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

const CLUB_HOST  = 'club.getblox.io'
const COACH_HOST = 'coach.getblox.io'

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
