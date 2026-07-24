// ════════════════════════════════════════════════════════════════════════════
// Prescripción por serie (builder v2) — capa pura, compartida por el builder
// del admin y el render de la app del atleta.
//
// Un ejercicio puede tener `setSpecs: SetSpec[]` (una fila por serie). Eso
// habilita reps por serie ("3-3-3-3-3"), secuencias de isometrías, iso con
// carga, wave/drop sets y por-lado. Cuando no hay setSpecs, se cae al par
// legacy sets×reps. `collapseSetSpecs` deriva las columnas colapsadas para que
// los lectores viejos no vean vacío.
// ════════════════════════════════════════════════════════════════════════════

import type { RoutineExercise, SetSpec, WeightType } from '@/lib/blox-admin/types'

/** Etiqueta corta de carga: "80kg" · "75%" · "RPE 8" · "" (BW o vacío). */
export function formatLoad(load?: string, loadType?: WeightType): string {
  const v = (load ?? '').trim()
  if (loadType === 'bw') return ''
  if (!v) return ''
  if (loadType === 'pct_rm') return `${v}%`
  if (loadType === 'rpe') return `RPE ${v}`
  return `${v}kg`
}

/** Token de "cuánto" de una serie: tiempo (30″) tiene prioridad sobre reps. */
function setAmount(s: SetSpec): string {
  const t = (s.timeSec ?? '').trim()
  if (t) return `${t}″`
  const d = (s.distanceM ?? '').trim()
  if (d) return `${d}m`
  return (s.reps ?? '').trim() || '—'
}

export function emptySet(base?: Partial<SetSpec>): SetSpec {
  return { reps: '', loadType: 'kg', ...base }
}

/** ¿Todas las series comparten reps/tiempo/carga/lado? → vista simple. */
export function setsAreUniform(specs: SetSpec[]): boolean {
  if (specs.length <= 1) return true
  const f = specs[0]!
  return specs.every(
    (s) =>
      (s.reps ?? '') === (f.reps ?? '') &&
      (s.timeSec ?? '') === (f.timeSec ?? '') &&
      (s.distanceM ?? '') === (f.distanceM ?? '') &&
      (s.load ?? '') === (f.load ?? '') &&
      (s.loadType ?? 'kg') === (f.loadType ?? 'kg') &&
      Boolean(s.perSide) === Boolean(f.perSide),
  )
}

/**
 * Línea legible desde una lista de sets. Ej: "5 × 3 · 75% RM" · "30″ · 20kg c/l".
 * `withLoad=false` omite la carga (cuando se muestra en un chip aparte).
 */
export function formatSpecs(specs: SetSpec[], opts?: { withLoad?: boolean }): string {
  if (specs.length === 0) return '—'
  const withLoad = opts?.withLoad !== false
  const count = specs.length
  const amounts = specs.map(setAmount)
  const loads = withLoad ? specs.map((s) => formatLoad(s.load, s.loadType)) : specs.map(() => '')
  const perSide = specs.some((s) => s.perSide)
  const sideSuffix = perSide ? ' c/l' : ''
  const allAmounts = amounts.every((a) => a === amounts[0])
  const allLoads = loads.every((l) => l === loads[0])
  const loadPart = allLoads && loads[0] ? ` · ${loads[0]}` : ''

  if (allAmounts) {
    const head = count > 1 ? `${count} × ${amounts[0]}` : amounts[0]
    return `${head}${loadPart}${sideSuffix}`
  }
  if (allLoads) {
    return `${count} series · ${amounts.join('·')}${loadPart}${sideSuffix}`
  }
  return specs.map((s, i) => (loads[i] ? `${amounts[i]}@${loads[i]}` : amounts[i])).join(' · ') + sideSuffix
}

/**
 * Línea legible de la prescripción, desde setSpecs con fallback a legacy.
 * Ej: "5 × 3 · 75% RM" · "5 series · 3·3·3·3·3 · 40%" · "30″ · 20kg c/l".
 */
export function formatPrescription(ex: RoutineExercise): string {
  const specs = ex.setSpecs
  if (specs && specs.length > 0) return formatSpecs(specs)
  if (ex.freeText != null) return ex.freeText.trim() || '—'
  if (ex.measurementType === 'time') {
    const t = (ex.durationSeconds ?? '').trim()
    const n = (ex.sets ?? '').trim()
    return t ? (n && n !== '1' ? `${n} × ${t}″` : `${t}″`) : '—'
  }
  const load = formatLoad(ex.weight, ex.weightType)
  const base = `${(ex.sets || '?').trim()} × ${(ex.reps || '?').trim()}`
  return load ? `${base} · ${load}` : base
}

/** Columnas colapsadas (compat legacy) derivadas de setSpecs. */
export function collapseSetSpecs(specs: SetSpec[]): {
  sets: string
  reps: string
  weight: string
  weightType: WeightType
  durationSeconds?: string
  timeMode: boolean
  note: string
} {
  const count = specs.length
  const first = specs[0] ?? emptySet()
  const uniform = setsAreUniform(specs)
  const timeMode =
    count > 0 && specs.every((s) => (s.timeSec ?? '').trim() !== '' && !(s.reps ?? '').trim())
  const reps = uniform ? (first.reps ?? '') : specs.map((s) => (s.reps ?? '').trim() || '?').join('-')
  const notes = specs.map((s) => (s.note ?? '').trim()).filter(Boolean)
  return {
    sets: String(count),
    reps,
    weight: first.loadType === 'bw' ? '' : (first.load ?? ''),
    weightType: first.loadType ?? 'kg',
    durationSeconds: (first.timeSec ?? '').trim() || undefined,
    timeMode,
    note: notes.join(' · '),
  }
}

/** Legacy → setSpecs, para poblar el editor v2 al abrir un ejercicio viejo. */
export function expandToSetSpecs(ex: RoutineExercise): SetSpec[] {
  if (ex.setSpecs?.length) return ex.setSpecs
  const count = Math.max(1, parseInt(ex.sets || '1', 10) || 1)
  const load = ex.weightType === 'bw' ? '' : ex.weight
  const base: SetSpec =
    ex.measurementType === 'time'
      ? { timeSec: ex.durationSeconds || '', load, loadType: ex.weightType }
      : { reps: ex.reps || '', load, loadType: ex.weightType }
  return Array.from({ length: count }, () => ({ ...base }))
}
