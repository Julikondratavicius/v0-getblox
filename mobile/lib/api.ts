import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { toArgentinaDateStr, todayArgStr } from './time'
import type {
  ClientAppData,
  ClientRow,
  DayWithTree,
  ExerciseCompleted,
  RoutineDayRow,
  RoutineExerciseRow,
  RoutineRow,
  RoutineSectionRow,
  RoutineWithDays,
  SessionLogRow,
} from './supabase'

// ─── Racha SEMANAL + heatmap ─────────────────────────────────────────────────
// Semántica compartida con la web (ver lib/weekly-streak.ts del repo raíz):
//   · Semana = lunes a domingo. Cumplida = días distintos >= meta del coach.
//   · Racha = semanas cumplidas consecutivas; la actual suma solo si ya cerró.
//   · Sin meta cargada → sin racha (streakWeeks = 0, goal = null).

export type StreakInfo = {
  streakWeeks: number
  goal: number | null
  weekSessions: number
  weekDone: boolean
  weekHeatmap: boolean[] // [lunes … domingo] de la semana ACTUAL, true = entrenó
}

/** Lunes de la semana a la que pertenece una fecha YYYY-MM-DD. */
function weekStartOf(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00Z')
  const dow = d.getUTCDay() // 0 = domingo
  const daysSinceMonday = dow === 0 ? 6 : dow - 1
  d.setUTCDate(d.getUTCDate() - daysSinceMonday)
  return d.toISOString().slice(0, 10)
}

function addDaysStr(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function computeStreakInfo(
  sessions: SessionLogRow[],
  goalRaw: string | null = null,
): StreakInfo {
  const parsed = goalRaw ? parseInt(goalRaw, 10) : NaN
  const goal = Number.isFinite(parsed) && parsed >= 1 && parsed <= 7 ? parsed : null

  const trainedByWeek = new Map<string, Set<string>>()
  for (const s of sessions) {
    const day = toArgentinaDateStr(s.logged_at)
    const wk = weekStartOf(day)
    const set = trainedByWeek.get(wk) ?? new Set<string>()
    set.add(day)
    trainedByWeek.set(wk, set)
  }

  const weekStart = weekStartOf(todayArgStr())
  const thisWeek = trainedByWeek.get(weekStart) ?? new Set<string>()
  const weekSessions = thisWeek.size
  const weekDone = goal !== null && weekSessions >= goal

  let streakWeeks = 0
  if (goal !== null) {
    if (weekDone) streakWeeks = 1
    let wk = addDaysStr(weekStart, -7)
    for (let i = 0; i < 110; i++) {
      const days = trainedByWeek.get(wk)
      if (days && days.size >= goal) {
        streakWeeks++
        wk = addDaysStr(wk, -7)
      } else {
        break
      }
    }
  }

  // Heatmap: la semana calendario actual (lunes a domingo)
  const weekHeatmap = Array.from({ length: 7 }, (_, i) =>
    thisWeek.has(addDaysStr(weekStart, i)),
  )

  return { streakWeeks, goal, weekSessions, weekDone, weekHeatmap }
}

// ─── Fetch datos del cliente ──────────────────────────────────────────────────

async function fetchClientAppData(token: string): Promise<ClientAppData> {
  // 1) Cliente
  const { data: client, error: eClient } = await supabase
    .from('clients')
    .select('id, name, email, client_token, training_days_per_week')
    .eq('client_token', token)
    .maybeSingle()

  if (eClient) throw new Error(eClient.message)
  if (!client) throw new Error('Token inválido')

  const clientRow = client as ClientRow

  // 2) Rutina activa
  const { data: assignments } = await supabase
    .from('routine_assignments')
    .select('routine_id')
    .eq('client_id', clientRow.id)
    .is('unassigned_at', null)
    .limit(1)

  let routine: RoutineWithDays | null = null

  if (assignments && assignments.length > 0) {
    const routineId = (assignments[0] as { routine_id: string }).routine_id

    const { data: routineRow } = await supabase
      .from('routines')
      .select('id, name, duration_weeks, status')
      .eq('id', routineId)
      .neq('status', 'archived')
      .maybeSingle()

    if (routineRow) {
      const { data: days } = await supabase
        .from('routine_days')
        .select('*')
        .eq('routine_id', routineId)
        .order('order_index')

      const dayRows = (days ?? []) as RoutineDayRow[]
      const dayIds = dayRows.map((d) => d.id)

      let sectionRows: RoutineSectionRow[] = []
      let exerciseRows: RoutineExerciseRow[] = []

      if (dayIds.length > 0) {
        const { data: sections } = await supabase
          .from('routine_sections')
          .select('*')
          .in('day_id', dayIds)
          .order('order_index')

        sectionRows = (sections ?? []) as RoutineSectionRow[]
        const sectionIds = sectionRows.map((s) => s.id)

        if (sectionIds.length > 0) {
          const { data: exercises } = await supabase
            .from('routine_exercises')
            .select('*')
            .in('section_id', sectionIds)
            .order('order_index')

          exerciseRows = (exercises ?? []) as RoutineExerciseRow[]
        }
      }

      const exBySection = new Map<string, RoutineExerciseRow[]>()
      exerciseRows.forEach((ex) => {
        const arr = exBySection.get(ex.section_id) ?? []
        arr.push(ex)
        exBySection.set(ex.section_id, arr)
      })

      const secByDay = new Map<
        string,
        Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
      >()
      sectionRows.forEach((s) => {
        const arr = secByDay.get(s.day_id) ?? []
        arr.push({ ...s, exercises: exBySection.get(s.id) ?? [] })
        secByDay.set(s.day_id, arr)
      })

      const builtDays: DayWithTree[] = dayRows.map((d) => ({
        ...d,
        sections: secByDay.get(d.id) ?? [],
      }))

      routine = { ...(routineRow as RoutineRow), days: builtDays }
    }
  }

  // 3) Últimas sesiones (racha semanal + heatmap + historial).
  // 120 alcanza para reconstruir varias decenas de semanas de racha.
  const { data: sessions } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', clientRow.id)
    .order('logged_at', { ascending: false })
    .limit(120)

  return {
    client: clientRow,
    routine,
    sessions: (sessions ?? []) as SessionLogRow[],
  }
}

// ─── TanStack Query hooks ─────────────────────────────────────────────────────

export function useClientAppData(token: string | null) {
  return useQuery({
    queryKey: ['clientApp', token],
    queryFn: () => fetchClientAppData(token!),
    enabled: !!token,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  })
}

// ─── Guardar sesión ───────────────────────────────────────────────────────────

export type SaveSessionInput = {
  clientId: string
  routineId: string | null
  routineDayId: string | null
  rpe: number | null
  durationMinutes: number
  comments: string | null
  exercisesCompleted: ExerciseCompleted[]
}

async function saveSession(input: SaveSessionInput): Promise<void> {
  const { error } = await supabase.from('session_logs').insert({
    client_id: input.clientId,
    routine_id: input.routineId,
    routine_day_id: input.routineDayId,
    rpe: input.rpe,
    duration_minutes: input.durationMinutes,
    comments: input.comments,
    exercises_completed: input.exercisesCompleted,
  })

  if (error) throw new Error(error.message)
}

export function useSaveSession(token: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: saveSession,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['clientApp', token] })
    },
  })
}
