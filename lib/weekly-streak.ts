// Racha SEMANAL del atleta — tipos + fallback client-side + descubrimientos.
//
// Semántica (espejo exacto del RPC get_athlete_week_state, ver migración
// 20260714150000_weekly_streak_engine.sql):
//   · Semana = lunes a domingo, hora argentina.
//   · Semana cumplida = días distintos con sesión >= meta del coach.
//   · Racha = semanas cumplidas consecutivas; la actual suma solo si ya cerró.
//   · Sin meta → sin racha: la app muestra solo el conteo.
//
// La fuente de verdad es el RPC (conoce las asignaciones y protege las semanas
// sin rutina). El fallback de acá corre cuando el RPC no está desplegado y es
// más estricto: no protege gaps, solo cuenta.

import type { SessionLogRow, ExerciseCompleted } from '@/lib/supabase/sessionLogsRepo'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type WeekState = {
  goal: number | null
  weekStart: string           // YYYY-MM-DD (lunes)
  weekSessions: number        // días distintos entrenados esta semana
  weekDone: boolean
  streakWeeks: number
  weekProtected: boolean      // sin rutina vigente esta semana
  trainedDays: string[]       // YYYY-MM-DD de esta semana
}

export type Discovery =
  | { type: 'pr'; exerciseName: string; weightKg: number; prevWeightKg: number }
  | { type: 'top_volume_month'; volumeKg: number }
  | { type: 'milestone'; milestoneId: MilestoneId }

export type MilestoneId =
  | 'first_session'
  | 'sessions_10'
  | 'sessions_25'
  | 'sessions_50'
  | 'sessions_100'
  | 'streak_4'
  | 'streak_8'
  | 'streak_12'
  | 'streak_26'
  | 'streak_52'

export const MILESTONE_COPY: Record<MilestoneId, { title: string; subtitle: string }> = {
  first_session: { title: 'Primera sesión',   subtitle: 'Arrancaste. Lo más difícil ya está hecho.' },
  sessions_10:   { title: '10 sesiones',      subtitle: 'Diez veces que elegiste entrenar.' },
  sessions_25:   { title: '25 sesiones',      subtitle: 'Esto ya es un hábito, no un intento.' },
  sessions_50:   { title: '50 sesiones',      subtitle: 'Medio centenar. El trabajo se nota.' },
  sessions_100:  { title: '100 sesiones',     subtitle: 'Cien sesiones. Sos otra persona que cuando empezaste.' },
  streak_4:      { title: '1 mes de racha',   subtitle: '4 semanas cumpliendo tu plan.' },
  streak_8:      { title: '2 meses de racha', subtitle: '8 semanas seguidas. Constancia real.' },
  streak_12:     { title: '3 meses de racha', subtitle: 'Un trimestre entero sin fallar.' },
  streak_26:     { title: '6 meses de racha', subtitle: 'Medio año de plan cumplido, semana a semana.' },
  streak_52:     { title: '1 año de racha',   subtitle: '52 semanas. Esto ya es parte de quién sos.' },
}

// ─── Fechas (hora argentina) ─────────────────────────────────────────────────

const TZ = 'America/Argentina/Buenos_Aires'

/** YYYY-MM-DD de un instante, en hora argentina. */
export function arDateKey(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-CA', { timeZone: TZ })
}

/** Lunes de la semana (ISO) a la que pertenece una fecha YYYY-MM-DD. */
export function weekStartOf(dateKey: string): string {
  const d = new Date(dateKey + 'T12:00:00Z')
  const dow = d.getUTCDay() // 0 = domingo
  const daysSinceMonday = dow === 0 ? 6 : dow - 1
  d.setUTCDate(d.getUTCDate() - daysSinceMonday)
  return d.toISOString().slice(0, 10)
}

function addDays(dateKey: string, days: number): string {
  const d = new Date(dateKey + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// ─── Fallback client-side (sin protección de gaps) ──────────────────────────

export function computeWeekStateFallback(
  sessions: SessionLogRow[],
  goal: number | null,
  now: Date = new Date(),
): WeekState {
  const safeGoal = goal !== null && goal >= 1 && goal <= 7 ? goal : null
  const todayKey = arDateKey(now)
  const weekStart = weekStartOf(todayKey)

  const trainedByWeek = new Map<string, Set<string>>()
  for (const s of sessions) {
    const day = arDateKey(s.logged_at)
    const wk = weekStartOf(day)
    const set = trainedByWeek.get(wk) ?? new Set<string>()
    set.add(day)
    trainedByWeek.set(wk, set)
  }

  const thisWeek = trainedByWeek.get(weekStart) ?? new Set<string>()
  const weekSessions = thisWeek.size
  const weekDone = safeGoal !== null && weekSessions >= safeGoal

  let streakWeeks = 0
  if (safeGoal !== null) {
    if (weekDone) streakWeeks = 1
    let wk = addDays(weekStart, -7)
    // 110 semanas, mismo horizonte que el RPC.
    for (let i = 0; i < 110; i++) {
      const days = trainedByWeek.get(wk)
      if (days && days.size >= safeGoal) {
        streakWeeks++
        wk = addDays(wk, -7)
      } else {
        break
      }
    }
  }

  return {
    goal: safeGoal,
    weekStart,
    weekSessions,
    weekDone,
    streakWeeks,
    weekProtected: false,
    trainedDays: [...thisWeek].sort(),
  }
}

/** Parsea la respuesta jsonb del RPC get_athlete_week_state. */
export function parseWeekStateRpc(raw: unknown): WeekState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (r.ok !== true) return null
  return {
    goal: typeof r.goal === 'number' ? r.goal : null,
    weekStart: String(r.week_start ?? ''),
    weekSessions: Number(r.week_sessions ?? 0),
    weekDone: r.week_done === true,
    streakWeeks: Number(r.streak_weeks ?? 0),
    weekProtected: r.week_protected === true,
    trainedDays: Array.isArray(r.trained_days) ? r.trained_days.map(String) : [],
  }
}

// ─── Descubrimientos (beat 3 del cierre de sesión) ──────────────────────────
// Regla de honestidad: como máximo UN descubrimiento por sesión, y solo si es
// real. Si no hay nada para destacar, el beat se saltea sin ruido.

function parseWeight(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : null
}

function parseReps(raw: string | null | undefined): number | null {
  if (!raw) return null
  const m = String(raw).match(/\d+/)
  if (!m) return null
  const n = parseInt(m[0]!, 10)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** Volumen estimado de una sesión en kg (solo ejercicios con datos numéricos). */
export function sessionVolumeKg(exercises: ExerciseCompleted[]): number {
  let total = 0
  for (const ex of exercises) {
    const weight = parseWeight(ex.weight_used)
    if (weight === null) continue
    const sets = ex.sets_done ?? 1
    const reps = parseReps(ex.reps_done) ?? 1
    total += sets * reps * weight
  }
  return Math.round(total)
}

/**
 * Detecta el mejor descubrimiento de la sesión recién guardada, comparando
 * contra el historial (sesiones ANTERIORES, sin incluir la actual).
 * Prioridad: PR > volumen del mes > hito de sesiones/racha.
 */
export function detectDiscovery(params: {
  current: ExerciseCompleted[]
  history: SessionLogRow[]
  totalSessions: number       // incluyendo la actual
  streakWeeks: number
  seenMilestones: Set<string>
}): Discovery | null {
  const { current, history, totalSessions, streakWeeks, seenMilestones } = params

  // 1) PR de peso: máximo histórico por nombre de ejercicio.
  const historicMax = new Map<string, number>()
  for (const s of history) {
    for (const ex of s.exercises_completed ?? []) {
      const w = parseWeight(ex.weight_used)
      if (w === null) continue
      const key = ex.exercise_name.trim().toLowerCase()
      if (w > (historicMax.get(key) ?? 0)) historicMax.set(key, w)
    }
  }
  let bestPr: { exerciseName: string; weightKg: number; prevWeightKg: number } | null = null
  for (const ex of current) {
    const w = parseWeight(ex.weight_used)
    if (w === null) continue
    const prev = historicMax.get(ex.exercise_name.trim().toLowerCase())
    // Solo cuenta como PR si HABÍA una marca previa que superar.
    if (prev !== undefined && w > prev) {
      const gain = w - prev
      if (!bestPr || gain > bestPr.weightKg - bestPr.prevWeightKg) {
        bestPr = { exerciseName: ex.exercise_name.trim(), weightKg: w, prevWeightKg: prev }
      }
    }
  }
  if (bestPr) return { type: 'pr', ...bestPr }

  // 2) Sesión de mayor volumen de los últimos 30 días (mínimo 5 previas para
  //    que "tu mejor del mes" signifique algo).
  const cutoff = Date.now() - 30 * 86_400_000
  const recent = history.filter((s) => new Date(s.logged_at).getTime() >= cutoff)
  if (recent.length >= 5) {
    const currentVol = sessionVolumeKg(current)
    if (currentVol > 0) {
      const maxRecent = Math.max(...recent.map((s) => sessionVolumeKg(s.exercises_completed ?? [])))
      if (currentVol > maxRecent) return { type: 'top_volume_month', volumeKg: currentVol }
    }
  }

  // 3) Hitos de cantidad y de racha, una sola vez cada uno.
  const candidates: MilestoneId[] = []
  if (totalSessions === 1) candidates.push('first_session')
  if (totalSessions >= 10) candidates.push('sessions_10')
  if (totalSessions >= 25) candidates.push('sessions_25')
  if (totalSessions >= 50) candidates.push('sessions_50')
  if (totalSessions >= 100) candidates.push('sessions_100')
  if (streakWeeks >= 4) candidates.push('streak_4')
  if (streakWeeks >= 8) candidates.push('streak_8')
  if (streakWeeks >= 12) candidates.push('streak_12')
  if (streakWeeks >= 26) candidates.push('streak_26')
  if (streakWeeks >= 52) candidates.push('streak_52')

  const next = candidates.find((id) => !seenMilestones.has(id))
  if (next) return { type: 'milestone', milestoneId: next }

  return null
}
