// ──────────────────────────────────────────────────────────────
// Motor de periodización.
//
// Dado el árbol de una rutina (días → secciones → ejercicios) y su
// progresión, computa la "forma" del mesociclo: cuánto volumen toca cada
// semana. Esto es lo que alimenta la vista de periodización — el coach ve
// la onda de carga (acumulación → deload → acumulación) sin hacer cuentas.
//
// Funciones puras, sin side effects. Reusa el resolver de progression.ts.
// ──────────────────────────────────────────────────────────────

import type { RoutineDay, RoutineExercise } from './types'
import { clamp, parseNum, resolveExerciseWeek } from './progression'

export type WeekStats = {
  week: number          // 1-based
  totalSets: number     // series totales de la semana (siempre computable)
  tonnage: number       // kg movidos: Σ sets × reps × peso (solo ejercicios en kg)
  reps: number          // repeticiones totales (sets × reps)
  isDeload: boolean     // la semana es deload para al menos un ejercicio
  exerciseCount: number
}

export type PeriodizationSummary = {
  weeks: WeekStats[]
  /** Métrica primaria para graficar: 'tonnage' si hay carga en kg, si no 'sets'. */
  primaryMetric: 'tonnage' | 'sets'
  maxTonnage: number
  maxSets: number
  hasProgression: boolean
}

/** Toma el primer número de un campo de reps flexible: "8-12" → 8, "AMRAP" → 0. */
function repsToNumber(reps: string): number {
  const m = /\d+(?:[.,]\d+)?/.exec(reps ?? '')
  return m ? parseNum(m[0]) ?? 0 : 0
}

/** Itera todos los ejercicios del árbol, en orden. */
function* iterExercises(days: RoutineDay[]): Generator<RoutineExercise> {
  for (const d of days) {
    for (const s of d.sections) {
      for (const ex of s.exercises) yield ex
    }
  }
}

/**
 * Computa las estadísticas por semana de un programa.
 * weekIndex va de 0 a totalWeeks-1; cada ejercicio se resuelve a esa semana.
 */
export function computePeriodization(days: RoutineDay[], totalWeeks: number): PeriodizationSummary {
  const count = clamp(totalWeeks, 1, 52)
  const weeks: WeekStats[] = []
  let hasProgression = false

  for (let i = 0; i < count; i++) {
    let totalSets = 0
    let tonnage = 0
    let reps = 0
    let isDeload = false
    let exerciseCount = 0

    for (const ex of iterExercises(days)) {
      // Solo ejercicios de fuerza/reps cuentan para volumen (no tiempo/distancia).
      if (ex.measurementType === 'time') continue
      exerciseCount++
      if (ex.progression?.weeks?.length) hasProgression = true

      const resolved = resolveExerciseWeek(ex, i)
      if (resolved.isDeload) isDeload = true

      const sets = parseNum(ex.sets) ?? 0
      const repCount = repsToNumber(resolved.reps)
      totalSets += sets
      reps += sets * repCount

      // Tonelaje solo cuando la carga está en kg (no %RM/RPE/BW).
      if (resolved.weightType === 'kg') {
        const w = parseNum(resolved.weight) ?? 0
        tonnage += sets * repCount * w
      }
    }

    weeks.push({
      week: i + 1,
      totalSets,
      tonnage: Math.round(tonnage),
      reps,
      isDeload,
      exerciseCount,
    })
  }

  const maxTonnage = weeks.reduce((m, w) => Math.max(m, w.tonnage), 0)
  const maxSets = weeks.reduce((m, w) => Math.max(m, w.totalSets), 0)

  return {
    weeks,
    primaryMetric: maxTonnage > 0 ? 'tonnage' : 'sets',
    maxTonnage,
    maxSets,
    hasProgression,
  }
}

/** Formatea tonelaje a una etiqueta corta: 12450 → "12.5t", 800 → "800kg". */
export function formatTonnage(kg: number): string {
  if (kg >= 1000) {
    const t = kg / 1000
    return `${Math.round(t * 10) / 10}t`
  }
  return `${kg}kg`
}
