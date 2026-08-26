/**
 * Duración de una rutina, medida en días.
 *
 * Hasta acá todo el producto contaba en semanas (`duration_weeks`), y eso no
 * entra en el caso más común del club: la sesión del miércoles dura UN día, no
 * una semana. Con la duración en semanas, esa rutina quedaba viva siete días y
 * el atleta la seguía viendo el domingo.
 *
 * El día es la unidad chica; semanas y meses son sólo formas de escribirlo. El
 * mes son 28 días (4 semanas exactas) para que un mesociclo caiga siempre en
 * la misma grilla de microciclos, no en el calendario.
 */

export type DurationUnit = 'days' | 'weeks' | 'months'

const DAYS_PER: Record<DurationUnit, number> = { days: 1, weeks: 7, months: 28 }

/** Un año: nada de lo que el coach programa acá dura más que eso. */
export const MAX_DURATION_DAYS = 366

export const DURATION_UNITS: { value: DurationUnit; label: string }[] = [
  { value: 'days', label: 'Días' },
  { value: 'weeks', label: 'Semanas' },
  { value: 'months', label: 'Meses' },
]

/** Cuántas unidades de `unit` entran, como mucho, en MAX_DURATION_DAYS. */
export function maxAmountFor(unit: DurationUnit): number {
  return Math.floor(MAX_DURATION_DAYS / DAYS_PER[unit])
}

export function durationToDays(amount: number, unit: DurationUnit): number {
  const n = Math.floor(Number(amount))
  if (!Number.isFinite(n) || n < 1) return DAYS_PER[unit]
  return Math.min(n * DAYS_PER[unit], MAX_DURATION_DAYS)
}

/**
 * Días → la forma más corta de escribirlos, para volver a llenar el formulario.
 * 28 días vuelven como "1 mes"; 21 como "3 semanas"; 5 como "5 días".
 */
export function durationFromDays(days: number | null | undefined): { amount: number; unit: DurationUnit } {
  const d = Math.floor(Number(days))
  if (!Number.isFinite(d) || d < 1) return { amount: 4, unit: 'weeks' }
  if (d % DAYS_PER.months === 0) return { amount: d / DAYS_PER.months, unit: 'months' }
  if (d % DAYS_PER.weeks === 0) return { amount: d / DAYS_PER.weeks, unit: 'weeks' }
  return { amount: d, unit: 'days' }
}

/**
 * Semanas equivalentes, redondeando para arriba y nunca abajo de 1.
 *
 * `duration_weeks` sigue existiendo en la base y lo lee medio producto. Lo
 * seguimos escribiendo para que nada se rompa, pero el que manda para el
 * vencimiento es `duration_days`.
 */
export function durationToWeeks(days: number | null | undefined): number {
  const d = Math.floor(Number(days))
  if (!Number.isFinite(d) || d < 1) return 4
  return Math.max(1, Math.ceil(d / DAYS_PER.weeks))
}

/** Días de una rutina que puede venir de antes de la migración. */
export function routineDurationDays(row: { duration_days?: number | null; duration_weeks?: number | null }): number {
  const d = Math.floor(Number(row.duration_days))
  if (Number.isFinite(d) && d > 0) return d
  const w = Math.floor(Number(row.duration_weeks))
  return Number.isFinite(w) && w > 0 ? w * DAYS_PER.weeks : 28
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "1 día" · "3 semanas" · "2 meses" — para leer, no para el formulario. */
export function durationLabel(days: number | null | undefined): string {
  const { amount, unit } = durationFromDays(days)
  if (unit === 'months') return plural(amount, 'mes', 'meses')
  if (unit === 'weeks') return plural(amount, 'semana', 'semanas')
  return plural(amount, 'día', 'días')
}

/** Igual que `durationLabel` pero abreviado, para chips y tablas. */
export function durationShort(days: number | null | undefined): string {
  const { amount, unit } = durationFromDays(days)
  if (unit === 'months') return plural(amount, 'mes', 'meses')
  if (unit === 'weeks') return `${amount} sem.`
  return plural(amount, 'día', 'días')
}
