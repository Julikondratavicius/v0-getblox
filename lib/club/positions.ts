/**
 * Grupo de puesto de un jugador de rugby.
 *
 * `playing_position` se guarda como texto libre con el número adelante
 * ("1 - Pilar izquierdo", "9 - Medio scrum"), así que el número manda: 1 a 8 son
 * forwards, 9 a 15 tres cuartos. Se acepta también el grupo escrito directo, que
 * es como lo cargan algunos clubes.
 */

export type PosGroup = 'Forwards' | 'Tres cuartos'

export function posGroupFrom(position: string | null | undefined): PosGroup | null {
  if (!position) return null
  const value = position.trim()
  if (value === 'Forwards') return 'Forwards'
  if (value === 'Tres cuartos') return 'Tres cuartos'

  const n = parseInt(value, 10)
  if (Number.isNaN(n)) return null
  if (n >= 1 && n <= 8) return 'Forwards'
  if (n >= 9 && n <= 15) return 'Tres cuartos'
  return null
}

/** Orden de armado: primero los forwards, después los tres cuartos, al final el resto. */
export function posGroupRank(position: string | null | undefined): number {
  const group = posGroupFrom(position)
  if (group === 'Forwards') return 0
  if (group === 'Tres cuartos') return 1
  return 2
}

export const POS_GROUP_LABEL: Record<number, string> = {
  0: 'Forwards',
  1: 'Tres cuartos',
  2: 'Sin puesto',
}

/** Número de camiseta que sugiere el puesto, para ordenar dentro del grupo. */
export function positionNumber(position: string | null | undefined): number {
  const n = parseInt((position ?? '').trim(), 10)
  return Number.isNaN(n) ? 99 : n
}
