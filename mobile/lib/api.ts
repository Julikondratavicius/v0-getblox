import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { toArgentinaDateStr, todayArgStr, subtractDays } from './time'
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

// ─── Streak + heatmap ────────────────────────────────────────────────────────

export type StreakInfo = {
  streak: number
  weekHeatmap: boolean[] // [lunes … domingo], true = entrenó
}

export function computeStreakInfo(sessions: SessionLogRow[]): StreakInfo {
  const trainingDays = new Set(sessions.map((s) => toArgentinaDateStr(s.logged_at)))

  // Streak: días consecutivos hacia atrás desde hoy (o ayer si hoy no entrenó aún)
  let streak = 0
  let cursor = todayArgStr()
  while (trainingDays.has(cursor)) {
    streak++
    cursor = subtractDays(cursor, 1)
  }
  // Si hoy no entrenó pero ayer sí, empezamos desde ayer
  if (streak === 0) {
    cursor = subtractDays(todayArgStr(), 1)
    while (trainingDays.has(cursor)) {
      streak++
      cursor = subtractDays(cursor, 1)
    }
  }

  // Heatmap: últimos 7 días (índice 0 = hace 6 días, índice 6 = hoy)
  const weekHeatmap = Array.from({ length: 7 }, (_, i) => {
    const d = subtractDays(todayArgStr(), 6 - i)
    return trainingDays.has(d)
  })

  return { streak, weekHeatmap }
}

// ─── Fetch datos del cliente ──────────────────────────────────────────────────

async function fetchClientAppData(token: string): Promise<ClientAppData> {
  // 1) Cliente
  const { data: client, error: eClient } = await supabase
    .from('clients')
    .select('id, name, email, client_token')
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

  // 3) Últimas 30 sesiones (para streak + heatmap + historial)
  const { data: sessions } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', clientRow.id)
    .order('logged_at', { ascending: false })
    .limit(30)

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
