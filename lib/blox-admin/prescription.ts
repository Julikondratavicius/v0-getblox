// ════════════════════════════════════════════════════════════════════════════
// Prescripción adaptativa (builder v2) — capa pura, compartida por el builder
// del admin y el render de la app del atleta.
//
// Un ejercicio puede tener `prescription: Prescription`: Series fijo + una
// "medida" (reps | rango | al fallo | RPE | RIR | duración | distancia | texto
// libre) + una "carga" (peso | duración | ritmo | velocidad | intensidad).
// Cuando está definida es la fuente de verdad; `collapsePrescription` deriva las
// columnas colapsadas (sets/reps/weight/time/distance/sets_reps_text) para que
// los lectores legacy y el fallback del atleta no vean vacío.
// ════════════════════════════════════════════════════════════════════════════

import type { LoadType, MeasureType, Prescription, RoutineExercise, WeightType } from '@/lib/blox-admin/types'

// ── Catálogo de opciones (para los selectores de la fila) ─────────────────────

export const MEASURE_OPTIONS: { value: MeasureType; label: string }[] = [
  { value: 'reps', label: 'Repeticiones' },
  { value: 'rep_range', label: 'Rango de reps' },
  { value: 'to_failure', label: 'Al fallo' },
  { value: 'rpe', label: 'RPE' },
  { value: 'rir', label: 'RIR' },
  { value: 'duration', label: 'Duración' },
  { value: 'distance', label: 'Distancia' },
  { value: 'free', label: 'Texto libre' },
]

export const LOAD_OPTIONS: { value: LoadType; label: string }[] = [
  { value: 'weight', label: 'Peso' },
  { value: 'duration', label: 'Duración' },
  { value: 'pace', label: 'Ritmo' },
  { value: 'speed', label: 'Velocidad' },
  { value: 'intensity', label: 'Intensidad' },
  { value: 'none', label: 'Sin carga' },
]

export function measureLabel(m: MeasureType): string {
  return MEASURE_OPTIONS.find((o) => o.value === m)?.label ?? m
}
export function loadLabel(l: LoadType): string {
  return LOAD_OPTIONS.find((o) => o.value === l)?.label ?? l
}

// ── Formato ───────────────────────────────────────────────────────────────────

/** Parte "medida" de la prescripción (sin series). Ej: "8-12", "Al fallo", "30″". */
function measureText(p: Prescription): string {
  const v = (p.value ?? '').trim()
  switch (p.measure) {
    case 'reps':
      return v || '?'
    case 'rep_range':
      return `${v || '?'}-${(p.valueTo ?? '').trim() || '?'}`
    case 'to_failure':
      return 'Al fallo'
    case 'rpe':
      return v ? `RPE ${v}` : 'RPE'
    case 'rir':
      return v ? `RIR ${v}` : 'RIR'
    case 'duration':
      return v ? `${v}″` : '—'
    case 'distance':
      return v ? `${v} m` : '—'
    case 'free':
      return v
  }
}

/** Parte "carga". Ej: "80kg", "75% RM", "5:00 min/km", "12 km/h", "80%". */
function loadText(p: Prescription): string {
  if (p.load === 'none') return ''
  const v = (p.loadValue ?? '').trim()
  if (!v) return ''
  switch (p.load) {
    case 'weight':
      return p.loadUnit === 'pct_rm' ? `${v}% RM` : `${v}kg`
    case 'duration':
      return `${v}s`
    case 'pace':
      return `${v} min/km`
    case 'speed':
      return `${v} km/h`
    case 'intensity':
      return `${v}%`
    default:
      return v
  }
}

/** Línea legible de la prescripción (fila del builder + app del atleta). */
export function formatPrescription(p: Prescription | null | undefined): string {
  if (!p) return '—'
  const series = (p.series ?? '').trim()
  const m = measureText(p)
  const head =
    p.measure === 'free'
      ? m || '—'
      : series && series !== '1'
        ? `${series} × ${m}`
        : m
  const load = loadText(p)
  return load ? `${head} · ${load}` : head || '—'
}

/** ¿El jsonb guardado es un objeto Prescription (vs. array per-set abandonado)? */
export function isPrescription(v: unknown): v is Prescription {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && 'measure' in (v as object)
}

// ── Seeds / defaults ──────────────────────────────────────────────────────────

export function emptyPrescription(): Prescription {
  return { series: '3', measure: 'reps', value: '', load: 'weight', loadUnit: 'kg', loadValue: '' }
}

/** Prescripción para un ejercicio manual nuevo (texto libre por default). */
export function manualPrescription(): Prescription {
  return { series: '', measure: 'free', value: '', load: 'none' }
}

/** Legacy → Prescription, para hidratar la fila v2 desde un ejercicio viejo. */
export function prescriptionFromLegacy(ex: RoutineExercise): Prescription {
  if (ex.prescription) return ex.prescription
  const series = (ex.sets ?? '').trim()
  const loadUnit: string = ex.weightType === 'pct_rm' ? 'pct_rm' : 'kg'
  const load: LoadType = ex.weightType === 'bw' ? 'none' : 'weight'
  if (ex.freeText != null) {
    return { series, measure: 'free', value: ex.freeText, load }
  }
  if (ex.measurementType === 'time') {
    return { series, measure: 'duration', value: ex.durationSeconds ?? '', load, loadUnit, loadValue: ex.weight }
  }
  return { series, measure: 'reps', value: ex.reps ?? '', load, loadUnit, loadValue: ex.weight }
}

// ════════════════════════════════════════════════════════════════════════════
// Lectura de una fila de routine_exercises (app del atleta + listas del admin)
//
// Fuente única: antes había tres copias de este formateo (client-session-view,
// routine-day-list y rutinas-list-client) y podían divergir. Además la copia
// vieja chequeaba sets_reps_text ANTES que los campos estructurados, así que un
// ejercicio con sets=2 y sets_reps_text="2" se mostraba como un "2" pelado en
// vez de "2 series".
// ════════════════════════════════════════════════════════════════════════════

/** Lo mínimo que necesitamos de una fila para formatearla. */
export type PrescribableRow = {
  sets: number | null
  reps: string | null
  time_seconds: number | null
  distance_m?: number | null
  sets_reps_text: string | null
  set_specs?: unknown
}

/**
 * Un tramo de la prescripción: el número va fuerte, la unidad atenuada.
 * `unit` ausente = texto que no supimos descomponer (se muestra tal cual).
 */
export type PrescriptionPart = { value: string; unit?: string }

/** ¿El texto es solo un número? Entonces no aporta nada por sí solo. */
function isBareNumber(text: string): boolean {
  return /^\d+$/.test(text.trim())
}

function seriesPart(sets: number): PrescriptionPart {
  return { value: String(sets), unit: sets === 1 ? 'serie' : 'series' }
}

/**
 * Prescripción de una fila, en tramos listos para renderizar.
 * Orden de preferencia: prescripción v2 → campos estructurados → texto libre.
 */
export function prescriptionParts(ex: PrescribableRow): PrescriptionPart[] {
  // 1) Builder v2: la prescripción manda.
  if (isPrescription(ex.set_specs)) {
    const text = formatPrescription(ex.set_specs)
    return text && text !== '—' ? [{ value: text }] : []
  }

  const parts: PrescriptionPart[] = []

  // 2) Estructurado: tiempo, reps o distancia — siempre con su etiqueta.
  if (ex.time_seconds != null) {
    if (ex.sets != null) parts.push(seriesPart(ex.sets))
    parts.push({ value: String(ex.time_seconds), unit: 'seg' })
    return parts
  }

  if (ex.distance_m != null) {
    if (ex.sets != null) parts.push(seriesPart(ex.sets))
    parts.push({ value: String(ex.distance_m), unit: 'm' })
    return parts
  }

  if (ex.sets != null && ex.reps) {
    parts.push(seriesPart(ex.sets))
    parts.push({ value: ex.reps, unit: 'reps' })
    return parts
  }

  // 3) Texto libre: solo si aporta algo más que un número suelto.
  const free = ex.sets_reps_text?.trim() ?? ''
  if (free && !isBareNumber(free)) return [{ value: free }]

  // 4) Último recurso: las series solas, pero dichas con todas las letras.
  if (ex.sets != null) return [seriesPart(ex.sets)]

  return []
}

/** Versión en texto plano (listas del admin, resúmenes). */
export function formatExercisePrescription(ex: PrescribableRow): string {
  const parts = prescriptionParts(ex)
  if (parts.length === 0) return '—'
  return parts.map((p) => (p.unit ? `${p.value} ${p.unit}` : p.value)).join(' · ')
}

/**
 * Cuántas series representa la fila — para el contador del encabezado.
 *
 * El texto libre del coach codifica las series con guiones ("3-3-3" = 3 series
 * de 3 reps) o con "+" ("10\" + 10\"" = 2 isometrías). Sin esto, todo ejercicio
 * de texto libre contaba 0 y el total quedaba muy por debajo del real.
 */
export function seriesCount(ex: PrescribableRow): number {
  if (isPrescription(ex.set_specs)) {
    const n = parseInt((ex.set_specs.series ?? '').trim(), 10)
    return Number.isFinite(n) && n > 0 ? n : 1
  }

  if (ex.sets != null && ex.sets > 0) return ex.sets

  const free = ex.sets_reps_text?.trim() ?? ''
  if (free) {
    // "3-3-3 rep c/pp" → 3   ·   "5-5 rep" → 2
    const dash = /^\d+(?:\s*-\s*\d+)+/.exec(free)
    if (dash) return dash[0].split('-').length

    // '10" + 10"' → 2
    const plus = /^\d+\s*"?\s*(?:\+\s*\d+\s*"?\s*)+/.exec(free)
    if (plus) return plus[0].split('+').length
  }

  // Algo hay que hacer, aunque no sepamos cuántas veces.
  return 1
}

// ── Colapso a columnas legacy (para serializeExercise + fallback del atleta) ──

export type CollapsedPrescription = {
  sets: number | null
  reps: string | null
  weightKg: number | null
  /** Prefijo a anteponer en notes ("75% RM · ") para lectores legacy. */
  weightNotePrefix: string
  timeSeconds: number | null
  distanceM: number | null
  setsRepsText: string | null
}

export function collapsePrescription(p: Prescription): CollapsedPrescription {
  const sets = parseInt((p.series ?? '').trim(), 10)
  const setsNum = Number.isFinite(sets) && sets > 0 ? sets : null

  // reps estructurado solo cuando measure === 'reps'
  const reps = p.measure === 'reps' ? ((p.value ?? '').trim() || null) : null

  const timeSeconds =
    p.measure === 'duration' ? intOrNull(p.value) : p.load === 'duration' ? intOrNull(p.loadValue) : null
  const distanceM = p.measure === 'distance' ? intOrNull(p.value) : null

  // Carga = peso → weight_kg (kg) o prefijo en notes (%RM)
  let weightKg: number | null = null
  let weightNotePrefix = ''
  if (p.load === 'weight' && (p.loadValue ?? '').trim()) {
    if (p.loadUnit === 'pct_rm') weightNotePrefix = `${(p.loadValue ?? '').trim()}% RM · `
    else weightKg = parseFloat((p.loadValue ?? '').trim()) || null
  }

  // sets_reps_text legible cuando no hay reps estructurado (rango/al fallo/rpe/rir/texto/dist/dur)
  let setsRepsText: string | null = null
  if (p.measure === 'free') {
    setsRepsText = (p.value ?? '').trim() || null
  } else if (reps == null) {
    setsRepsText = formatPrescriptionNoLoad(p) || null
  }

  return { sets: setsNum, reps, weightKg, weightNotePrefix, timeSeconds, distanceM, setsRepsText }
}

/** Como formatPrescription pero sin la parte de carga (para sets_reps_text). */
function formatPrescriptionNoLoad(p: Prescription): string {
  const series = (p.series ?? '').trim()
  const m = measureText(p)
  if (p.measure === 'free') return m
  return series && series !== '1' ? `${series} × ${m}` : m
}

function intOrNull(v: string | undefined): number | null {
  const n = parseInt((v ?? '').trim(), 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

// ── Descanso ─────────────────────────────────────────────────────────────────

/**
 * Descanso legible. Los segundos se guardan siempre en segundos (una sola
 * unidad en la base), pero nadie piensa en "300 segundos": arriba del minuto
 * se lee en minutos.
 *
 *   45  → "45 s"      ·  120 → "2 min"  ·  150 → "2:30 min"
 */
export function formatRestSeconds(sec: number | null | undefined): string {
  if (sec == null || !Number.isFinite(sec) || sec <= 0) return ''
  const total = Math.round(sec)
  if (total < 60) return `${total} s`
  const m = Math.floor(total / 60)
  const s = total % 60
  return s === 0 ? `${m} min` : `${m}:${String(s).padStart(2, '0')} min`
}

/**
 * Unidad con la que conviene EDITAR este descanso en el armador.
 *
 * Un múltiplo exacto de minuto lo pensó en minutos ("3 min"), cualquier otra
 * cosa la pensó en segundos ("90"). Así el coach vuelve a abrir la rutina y ve
 * lo que escribió, sin que tengamos que guardar la unidad en la base.
 */
export function preferredRestUnit(sec: number | null | undefined): 's' | 'min' {
  if (sec == null || !Number.isFinite(sec) || sec < 60) return 's'
  return sec % 60 === 0 ? 'min' : 's'
}

/** Unidad de carga peso legible para el selector. */
export const WEIGHT_UNIT_OPTIONS: { value: string; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'pct_rm', label: '% RM' },
]

export function weightTypeFromUnit(unit: string | undefined): WeightType {
  return unit === 'pct_rm' ? 'pct_rm' : 'kg'
}
