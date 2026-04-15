import { createClient } from '@supabase/supabase-js'
import type { RoutineRow, RoutineDayRow, RoutineSectionRow, RoutineExerciseRow } from './routinesRepo'
import type { SessionLogRow } from './sessionLogsRepo'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type ClientAppProfile = {
  id: string
  name: string
  email: string | null
  client_token: string
  trainer_name: string | null
  created_at: string
}

export type ClientAppRoutine = RoutineRow & {
  days: Array<
    RoutineDayRow & {
      sections: Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
    }
  >
}

export type ClientAppData = {
  client: ClientAppProfile
  routine: ClientAppRoutine | null
  recentSessions: SessionLogRow[]
}

// ─── Helper: Supabase server client ──────────────────────────────────────────

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key)
}

// ─── MAIN: resolver datos completos por client_token ─────────────────────────

export async function getClientAppData(token: string): Promise<ClientAppData | null> {
  const supabase = getServerSupabase()
  if (!supabase) return null

  // 1) Resolver cliente por token
  const { data: client, error: eClient } = await supabase
    .from('clients')
    .select('id, name, email, client_token, created_at')
    .eq('client_token', token)
    .maybeSingle()

  if (eClient || !client) return null

  // 2) Buscar rutina activa asignada
  const { data: assignments } = await supabase
    .from('routine_assignments')
    .select('routine_id')
    .eq('client_id', client.id)
    .is('unassigned_at', null)
    .limit(1)

  let routine: ClientAppRoutine | null = null

  if (assignments && assignments.length > 0) {
    const routineId = (assignments[0] as { routine_id: string }).routine_id

    const { data: routineRow } = await supabase
      .from('routines')
      .select('*')
      .eq('id', routineId)
      .neq('status', 'archived')
      .maybeSingle()

    if (routineRow) {
      // Días
      const { data: days } = await supabase
        .from('routine_days')
        .select('*')
        .eq('routine_id', routineId)
        .order('order_index', { ascending: true })

      const dayRows = (days ?? []) as RoutineDayRow[]
      const dayIds = dayRows.map((d) => d.id)

      let sectionRows: RoutineSectionRow[] = []
      let exerciseRows: RoutineExerciseRow[] = []

      if (dayIds.length > 0) {
        const { data: sections } = await supabase
          .from('routine_sections')
          .select('*')
          .in('day_id', dayIds)
          .order('order_index', { ascending: true })

        sectionRows = (sections ?? []) as RoutineSectionRow[]
        const sectionIds = sectionRows.map((s) => s.id)

        if (sectionIds.length > 0) {
          const { data: exercises } = await supabase
            .from('routine_exercises')
            .select('*')
            .in('section_id', sectionIds)
            .order('order_index', { ascending: true })

          exerciseRows = (exercises ?? []) as RoutineExerciseRow[]
        }
      }

      // Armar árbol
      const exBySection = new Map<string, RoutineExerciseRow[]>()
      exerciseRows.forEach((ex) => {
        const arr = exBySection.get(ex.section_id) ?? []
        arr.push(ex)
        exBySection.set(ex.section_id, arr)
      })

      const secByDay = new Map<string, Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>>()
      sectionRows.forEach((s) => {
        const arr = secByDay.get(s.day_id) ?? []
        arr.push({ ...s, exercises: exBySection.get(s.id) ?? [] })
        secByDay.set(s.day_id, arr)
      })

      routine = {
        ...(routineRow as RoutineRow),
        days: dayRows.map((d) => ({ ...d, sections: secByDay.get(d.id) ?? [] })),
      }
    }
  }

  // 3) Últimas 5 sesiones
  const { data: sessions } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', client.id)
    .order('logged_at', { ascending: false })
    .limit(5)

  return {
    client: { ...client, trainer_name: null } as ClientAppProfile,
    routine,
    recentSessions: (sessions ?? []) as SessionLogRow[],
  }
}
