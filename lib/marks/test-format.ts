/**
 * Formato y parseo de valores de tests/marcas, según la unidad del catálogo
 * (athlete_movements.measurement). Un solo lugar para que la grilla del coach y
 * "Mis Marcas" del atleta hablen el mismo idioma.
 *
 * Unidades: weight_kg | time_seconds | reps | cm | level | distance_m
 */

export type Measurement =
  | 'weight_kg'
  | 'time_seconds'
  | 'reps'
  | 'cm'
  | 'level'
  | 'distance_m'

export type Direction = 'lower_better' | 'higher_better' | null

/** Redondea a 2 decimales y saca ceros sobrantes ("4.50" → "4.5", "100.0" → "100"). */
function tidy(n: number): string {
  return String(Math.round(n * 100) / 100)
}

/** Segundos → "4:52" (≥60s) o "4.82s" (<60s, sprints). */
export function formatSeconds(total: number): string {
  if (total < 60) return `${tidy(total)}s`
  const m = Math.floor(total / 60)
  const s = Math.round(total % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/** Valor numérico → texto con unidad, listo para mostrar. */
export function formatValue(value: number, measurement: string): string {
  switch (measurement) {
    case 'weight_kg':    return `${tidy(value)} kg`
    case 'cm':           return `${tidy(value)} cm`
    case 'distance_m':   return `${tidy(value)} m`
    case 'reps':         return `${tidy(value)} reps`
    case 'level':        return `Nivel ${tidy(value)}`
    case 'time_seconds': return formatSeconds(value)
    default:             return tidy(value)
  }
}

/**
 * Parsea lo que el usuario tipeó a un valor numérico en la unidad del test.
 * Para tiempo acepta "4:52" (m:ss), "292" (seg) o "4.82". Devuelve null si no
 * es válido. Acepta coma o punto decimal (input rioplatense).
 */
export function parseValue(raw: string, measurement: string): number | null {
  const t = raw.trim()
  if (!t) return null

  if (measurement === 'time_seconds' && t.includes(':')) {
    const [mm, ss] = t.split(':')
    const mi = Number(mm)
    const se = Number((ss ?? '').replace(',', '.'))
    if (!Number.isFinite(mi) || !Number.isFinite(se) || se >= 60 || se < 0) return null
    return mi * 60 + se
  }

  const n = Number(t.replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return null
  return n
}

/** Placeholder/ayuda del input según la unidad. */
export function inputHint(measurement: string): string {
  switch (measurement) {
    case 'weight_kg':    return 'kg'
    case 'cm':           return 'cm'
    case 'distance_m':   return 'metros'
    case 'reps':         return 'reps'
    case 'level':        return 'nivel (ej. 18.5)'
    case 'time_seconds': return 'seg o m:ss (ej. 4:52)'
    default:             return ''
  }
}

/** ¿`a` es mejor marca que `b` según la dirección del test? */
export function isBetter(a: number, b: number, direction: Direction): boolean {
  return direction === 'lower_better' ? a < b : a > b
}

/** Mejor valor de una lista según dirección (PR). null si vacía. */
export function bestOf(values: number[], direction: Direction): number | null {
  if (values.length === 0) return null
  return values.reduce((best, v) => (isBetter(v, best, direction) ? v : best))
}

/** Delta con signo vs la marca anterior, formateado ("−37s", "+5 kg"). */
export function formatDelta(current: number, previous: number, measurement: string): string {
  const diff = current - previous
  const sign = diff > 0 ? '+' : '−'
  const abs = Math.abs(diff)
  const body =
    measurement === 'time_seconds'
      ? (abs < 60 ? `${tidy(abs)}s` : formatSeconds(abs))
      : formatValue(abs, measurement)
  return `${sign}${body}`
}

/** Etiqueta corta y legible de las categorías del catálogo. */
export function categoryLabel(category: string): string {
  switch (category) {
    case 'strength':  return 'Fuerza'
    case 'benchmark': return 'Benchmarks'
    case 'hyrox':     return 'HYROX'
    case 'endurance': return 'Resistencia'
    case 'campo':     return 'Tests de campo'
    default:          return category
  }
}
