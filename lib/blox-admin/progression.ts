// ──────────────────────────────────────────────────────────────
// Motor de progresión programada.
//
// La idea central: un ejercicio tiene una prescripción "base" (sets/reps/peso)
// y, opcionalmente, una progresión que describe cómo cambia la carga semana
// a semana. En vez de que el coach edite la rutina cada lunes, define la curva
// una vez y el sistema resuelve qué toca en cada semana.
//
// Todas las funciones son puras y testeables — sin side effects, sin fetch.
// ──────────────────────────────────────────────────────────────

import type {
  ExerciseProgression,
  ProgressionMode,
  RoutineExercise,
  WeekOverride,
  WeightType,
} from './types'

/** Tope defensivo: ningún programa razonable supera esto. */
export const MAX_PROGRESSION_WEEKS = 24

// ──────────────────────────────────────────────────────────────
// Parsing / formateo de números
// El peso vive como string en la UI ("82.5") para soportar campos vacíos.
// ──────────────────────────────────────────────────────────────

/** Parsea un peso desde string tolerando coma decimal y vacíos. */
export function parseNum(raw: string | undefined | null): number | null {
  if (raw == null) return null
  const cleaned = String(raw).trim().replace(',', '.')
  if (cleaned === '') return null
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

/** Formatea un número quitando decimales redundantes: 82.5 → "82.5", 80.0 → "80". */
export function formatNum(n: number): string {
  if (!Number.isFinite(n)) return ''
  // Redondeo a 2 decimales para evitar 80.00000001 de la aritmética flotante.
  const rounded = Math.round(n * 100) / 100
  return String(rounded)
}

// ──────────────────────────────────────────────────────────────
// Generador lineal
// "+X kg cada semana" o "+X% cada semana", arrancando de la carga base.
// Devuelve el array de overrides resuelto (uno por semana).
// ──────────────────────────────────────────────────────────────

export type LinearOptions = {
  weeks: number              // cantidad de semanas a generar
  baseWeight: string         // carga de la semana 1
  step: number               // incremento por semana
  stepUnit: 'kg' | 'pct'     // kg absolutos o % del valor base
  deloadWeeks?: number[]     // semanas (1-based) que son deload
  deloadFactor?: number      // multiplicador del deload (default 0.6 = -40%)
}

export function generateLinearWeeks(opts: LinearOptions): WeekOverride[] {
  const { weeks, baseWeight, step, stepUnit, deloadWeeks = [], deloadFactor = 0.6 } = opts
  const base = parseNum(baseWeight)
  const count = clamp(weeks, 1, MAX_PROGRESSION_WEEKS)
  const deloadSet = new Set(deloadWeeks)

  const out: WeekOverride[] = []
  for (let i = 0; i < count; i++) {
    const weekNum = i + 1
    const isDeload = deloadSet.has(weekNum)

    // Si no hay carga base numérica (ej. ejercicio a RPE o peso corporal),
    // no podemos calcular kg — devolvemos override vacío marcando solo el deload.
    if (base == null) {
      out.push({ isDeload })
      continue
    }

    let value: number
    if (stepUnit === 'pct') {
      // El step es un % del valor base que se suma cada semana.
      value = base * (1 + (step / 100) * i)
    } else {
      value = base + step * i
    }

    if (isDeload) value = value * deloadFactor

    out.push({ weight: formatNum(value), isDeload })
  }
  return out
}

// ──────────────────────────────────────────────────────────────
// Materialización / normalización
// Asegura que el array `weeks` tenga exactamente `count` elementos.
// Al cambiar la duración del programa, extendemos o recortamos sin perder
// lo que el coach ya cargó.
// ──────────────────────────────────────────────────────────────

export function resizeWeeks(weeks: WeekOverride[], count: number): WeekOverride[] {
  const n = clamp(count, 1, MAX_PROGRESSION_WEEKS)
  if (weeks.length === n) return weeks
  if (weeks.length > n) return weeks.slice(0, n)
  // Extender repitiendo el último override conocido (sin el flag de deload).
  const last = weeks[weeks.length - 1]
  const filler: WeekOverride = last ? { weight: last.weight, reps: last.reps, weightType: last.weightType } : {}
  return [...weeks, ...Array.from({ length: n - weeks.length }, () => ({ ...filler }))]
}

/** Crea una progresión manual inicial: copia la base en cada semana. */
export function blankManualProgression(
  ex: Pick<RoutineExercise, 'weight' | 'reps' | 'weightType'>,
  count: number,
): ExerciseProgression {
  const n = clamp(count, 1, MAX_PROGRESSION_WEEKS)
  return {
    mode: 'manual',
    target: 'weight',
    weeks: Array.from({ length: n }, () => ({
      weight: ex.weight,
      reps: ex.reps,
      weightType: ex.weightType,
    })),
  }
}

// ──────────────────────────────────────────────────────────────
// Resolución: ¿qué toca esta semana?
// Combina la prescripción base con el override de la semana pedida.
// weekIndex es 0-based (semana 1 = index 0).
// ──────────────────────────────────────────────────────────────

export type ResolvedPrescription = {
  weight: string
  weightType: WeightType
  reps: string
  isDeload: boolean
  /** true si esta semana viene de una progresión (no es la base estática). */
  fromProgression: boolean
}

export function resolveExerciseWeek(
  ex: Pick<RoutineExercise, 'weight' | 'weightType' | 'reps' | 'progression'>,
  weekIndex: number,
): ResolvedPrescription {
  const prog = ex.progression
  const base: ResolvedPrescription = {
    weight: ex.weight,
    weightType: ex.weightType,
    reps: ex.reps,
    isDeload: false,
    fromProgression: false,
  }

  if (!prog || !prog.weeks?.length) return base

  const idx = clamp(weekIndex, 0, prog.weeks.length - 1)
  const wk = prog.weeks[idx]
  if (!wk) return base

  return {
    weight: wk.weight ?? base.weight,
    weightType: wk.weightType ?? base.weightType,
    reps: wk.reps ?? base.reps,
    isDeload: wk.isDeload ?? false,
    fromProgression: true,
  }
}

/** ¿El ejercicio tiene una progresión activa con al menos una semana? */
export function hasProgression(ex: Pick<RoutineExercise, 'progression'>): boolean {
  return !!ex.progression && Array.isArray(ex.progression.weeks) && ex.progression.weeks.length > 0
}

// ──────────────────────────────────────────────────────────────
// Eje temporal: ¿en qué semana está el atleta hoy?
// Derivado de la fecha de asignación + duración del programa.
// ──────────────────────────────────────────────────────────────

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000

/**
 * Semana actual (0-based) de un atleta dado el inicio de su programa.
 * Se clampa a [0, totalWeeks-1] para que un programa "vencido" muestre la
 * última semana en vez de romper.
 */
export function currentWeekIndex(
  startIso: string | null | undefined,
  totalWeeks: number,
  now: Date = new Date(),
): number {
  const total = clamp(totalWeeks, 1, MAX_PROGRESSION_WEEKS)
  if (!startIso) return 0
  const start = new Date(startIso).getTime()
  if (!Number.isFinite(start)) return 0
  const elapsed = now.getTime() - start
  if (elapsed < 0) return 0
  const week = Math.floor(elapsed / MS_PER_WEEK)
  return clamp(week, 0, total - 1)
}

// ──────────────────────────────────────────────────────────────
// Resumen para preview (lo que ve el coach al cerrar el editor)
// Ej: "70 → 75 → 80 → 60 (deload)"
// ──────────────────────────────────────────────────────────────

export function progressionSummary(prog: ExerciseProgression | undefined, unitLabel = ''): string {
  if (!prog?.weeks?.length) return ''
  const parts = prog.weeks.map((w) => {
    const val = w.weight?.trim() ? w.weight.trim() : '·'
    return w.isDeload ? `${val}↓` : val
  })
  const suffix = unitLabel ? ` ${unitLabel}` : ''
  return parts.join(' → ') + suffix
}

// ──────────────────────────────────────────────────────────────
// util
// ──────────────────────────────────────────────────────────────

export function clamp(n: number, min: number, max: number): number {
  if (Number.isNaN(n)) return min
  return Math.min(Math.max(n, min), max)
}

export function modeLabel(mode: ProgressionMode): string {
  return mode === 'linear' ? 'Lineal' : 'Manual'
}
