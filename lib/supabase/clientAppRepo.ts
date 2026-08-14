import { createClient } from '@supabase/supabase-js'
import {
  getFullRoutine,
  type RoutineRow,
  type RoutineDayRow,
  type RoutineSectionRow,
  type RoutineExerciseRow,
} from './routinesRepo'
import type { SessionLogRow } from './sessionLogsRepo'
import { currentWeekIndex } from '@/lib/blox-admin/progression'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type ClientAppProfile = {
  id: string
  name: string
  email: string | null
  client_token: string
  trainer_name: string | null
  created_at: string
  /** 1RM por movimiento (Fuerza Base). Con esto resolvemos los "% RM". */
  strength_data: Record<string, number> | null
}

export type ClientAppRoutine = RoutineRow & {
  days: Array<
    RoutineDayRow & {
      sections: Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
    }
  >
  /** Semana actual del atleta (0-based), derivada de la fecha de asignación. */
  currentWeekIndex: number
  /** Total de semanas del programa. */
  totalWeeks: number
}

export type ClientAppData = {
  client: ClientAppProfile
  routine: ClientAppRoutine | null
  recentSessions: SessionLogRow[]
}

type ClubEventRef = { title: string | null; type: string | null }

type EventCheckinRow = {
  id: string
  player_id: string
  last_event_id: string
  event_type: string
  rpe: number | null
  feeling: number | null
  note: string | null
  status: string
  responded_at: string
  club_events: ClubEventRef | ClubEventRef[] | null
}

function clubEventRef(value: EventCheckinRow['club_events']): ClubEventRef | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value
}

function mergeTrainingLoadEntries(
  sessions: SessionLogRow[],
  checkins: EventCheckinRow[],
  clientId: string,
): SessionLogRow[] {
  const routineEntries = sessions.map((session) => ({ ...session, source: 'routine' as const }))
  const calendarEntries = checkins
    .filter((checkin) => checkin.status === 'responded')
    .map((checkin) => {
      const event = clubEventRef(checkin.club_events)
      return {
        id: `event-checkin:${checkin.id}`,
        client_id: clientId,
        routine_id: null,
        routine_day_id: null,
        logged_at: checkin.responded_at,
        rpe: checkin.rpe,
        duration_minutes: null,
        comments: checkin.note,
        exercises_completed: [],
        source: 'calendar' as const,
        event_type: event?.type ?? checkin.event_type,
        event_title: event?.title ?? null,
        feeling: checkin.feeling,
      }
    })

  return [...routineEntries, ...calendarEntries]
    .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime())
}

type AssignmentScheduleRow = {
  routine_id: string
  assigned_at: string | null
  starts_on: string | null
  end_date: string | null
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function assignmentStartKey(a: AssignmentScheduleRow): string {
  return a.starts_on ?? a.assigned_at?.slice(0, 10) ?? todayKey()
}

function pickVisibleAssignment(rows: AssignmentScheduleRow[]): AssignmentScheduleRow | null {
  const today = todayKey()
  const active = rows
    .filter((a) => assignmentStartKey(a) <= today && (!a.end_date || a.end_date.slice(0, 10) >= today))
    .sort((a, b) => assignmentStartKey(b).localeCompare(assignmentStartKey(a)) || String(b.assigned_at).localeCompare(String(a.assigned_at)))
  if (active[0]) return active[0]

  const future = rows
    .filter((a) => assignmentStartKey(a) > today)
    .sort((a, b) => assignmentStartKey(a).localeCompare(assignmentStartKey(b)) || String(b.assigned_at).localeCompare(String(a.assigned_at)))
  return future[0] ?? null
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

  // 1) Resolver cliente por token (incluye nombre del trainer via FK)
  const { data: client, error: eClient } = await supabase
    .from('clients')
    .select('id, name, email, client_token, created_at, trainer_id, strength_data, trainers(name)')
    .eq('client_token', token)
    .maybeSingle()

  if (eClient || !client) return null

  const { data: linkedPlayers } = await supabase
    .from('players')
    .select('id')
    .eq('client_id', client.id)

  const playerIds = ((linkedPlayers ?? []) as { id: string }[]).map((player) => player.id)

  // 2) Assignments + sesiones + Pulse de calendario en paralelo
  const [{ data: assignments }, { data: sessionRows }, { data: checkinRows }] = await Promise.all([
    supabase
      .from('routine_assignments')
      .select('routine_id, assigned_at, starts_on, end_date')
      .eq('client_id', client.id)
      .is('unassigned_at', null)
      .order('assigned_at', { ascending: false })
      .limit(10),
    supabase
      .from('session_logs')
      .select('*')
      .eq('client_id', client.id)
      .order('logged_at', { ascending: false })
      .limit(100),
    playerIds.length > 0
      ? supabase
        .from('event_checkins')
        .select('id, player_id, last_event_id, event_type, rpe, feeling, note, status, responded_at, club_events(title, type)')
        .in('player_id', playerIds)
        .eq('status', 'responded')
        .order('responded_at', { ascending: false })
        .limit(100)
      : Promise.resolve({ data: [] }),
  ])

  let routine: ClientAppRoutine | null = null

  const assignment = pickVisibleAssignment((assignments ?? []) as AssignmentScheduleRow[])

  if (assignment) {
    const routineId = assignment.routine_id

    const { data: routineRow } = await supabase
      .from('routines')
      .select('*')
      .eq('id', routineId)
      .neq('status', 'archived')
      .maybeSingle()

    if (routineRow) {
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

      const rRow = routineRow as RoutineRow
      const totalWeeks = rRow.duration_weeks || 1
      // El inicio del programa para este atleta: su fecha de asignación,
      // con fallback a la fecha de inicio de la rutina.
      const startIso = assignment.starts_on ?? assignment.assigned_at ?? rRow.start_date
      routine = {
        ...rRow,
        start_date: assignment.starts_on ?? rRow.start_date,
        days: dayRows.map((d) => ({ ...d, sections: secByDay.get(d.id) ?? [] })),
        currentWeekIndex: currentWeekIndex(startIso, totalWeeks),
        totalWeeks,
      }
    }
  }

  return {
    client: {
      id: client.id,
      name: client.name,
      email: client.email,
      client_token: client.client_token,
      created_at: client.created_at,
      trainer_name: (client.trainers as { name?: string } | null)?.name ?? null,
      strength_data: (client.strength_data as Record<string, number> | null) ?? null,
    } as ClientAppProfile,
    routine,
    recentSessions: mergeTrainingLoadEntries(
      (sessionRows ?? []) as SessionLogRow[],
      (checkinRows ?? []) as unknown as EventCheckinRow[],
      client.id,
    ).slice(0, 100),
  }
}

/**
 * Resuelve la rutina incluida en un evento visible para este atleta.
 *
 * No crea una routine_assignment: el calendario del club sigue siendo la
 * fuente de verdad y el evento aparece una sola vez en la semana.
 */
export async function getClientEventRoutineData(
  token: string,
  eventId: string,
): Promise<ClientAppData | null> {
  const supabase = getServerSupabase()
  if (!supabase) return null

  const base = await getClientAppData(token)
  if (!base) return null

  const { data: event } = await supabase
    .from('club_events')
    .select('id, starts_at')
    .eq('id', eventId)
    .maybeSingle()

  const startsAt = event?.starts_at as string | undefined
  if (!startsAt) return null

  // El service role puede leer todo, por eso la autorización real se hace con
  // el mismo RPC que arma el calendario del jugador.
  const eventStart = new Date(startsAt)
  const eventEnd = new Date(eventStart.getTime() + 60_000)
  const { data: visibleEvents, error: visibleError } = await supabase.rpc('get_player_calendar', {
    p_token: token,
    p_from: eventStart.toISOString(),
    p_to: eventEnd.toISOString(),
  })
  if (visibleError) return null
  const visibleEvent = ((visibleEvents ?? []) as { id: string; linked_routine_id: string | null }[])
    .find((item) => item.id === eventId)
  const linkedRoutineId = visibleEvent?.linked_routine_id
  if (!linkedRoutineId) return null

  const full = await getFullRoutine(supabase, linkedRoutineId)
  if (!full || full.routine.status === 'archived') return null

  const totalWeeks = full.routine.duration_weeks || 1
  return {
    ...base,
    routine: {
      ...full.routine,
      start_date: startsAt.slice(0, 10),
      days: full.days,
      currentWeekIndex: currentWeekIndex(startsAt, totalWeeks),
      totalWeeks,
    },
  }
}
