/**
 * Formato compartido de las Notas.
 *
 * Vive acá porque lo usan la card, el tablero y la pantalla de detalle, y con
 * tres copias se desincronizan solas.
 */

import { ROLE_LABELS, type StaffRole } from '@/lib/club/staff-roles'

export const CLUB_TZ = 'America/Argentina/Buenos_Aires'

/**
 * Hora en 24 h, siempre, con "hs".
 *
 * `es-AR` devuelve am/pm en varios navegadores, así que el 24 h se fuerza a
 * mano: en un cuerpo técnico nadie dice "seis y doce de la tarde", dice 18:12.
 */
export function fmtTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.toLocaleTimeString('es-AR', {
    hour: '2-digit', minute: '2-digit', hour12: false, timeZone: CLUB_TZ,
  })} hs`
}

export function fmtDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-AR', {
    day: 'numeric', month: 'long', timeZone: CLUB_TZ,
  })
}

export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)} · ${fmtTime(iso)}`
}

/**
 * En qué carácter escribió alguien.
 *
 * `club_admin` devuelve null a propósito: "Admin del Club" es un rol
 * administrativo, no una mirada profesional, y arriba de una observación no
 * significa nada. El rol se muestra cuando aporta — que la haya escrito el
 * preparador físico o el kinesiólogo cambia cómo se lee la misma frase.
 */
export function roleLabel(role: string | null | undefined): string | null {
  if (!role || role === 'club_admin') return null
  return ROLE_LABELS[role as StaffRole] ?? null
}
