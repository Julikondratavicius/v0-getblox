import type { SupabaseClient } from '@supabase/supabase-js'
import {
  buildProgramPlan,
  currentWeekOf,
  addDaysISO,
  todayISO,
  type ProgramVertical,
  type ProgramStatus,
  type Readiness,
  type SessionType,
  type Intensity,
  type Phase,
} from '@/lib/blox-admin/program-templates'

// ── Tipos de fila ─────────────────────────────────────────────────────────────

export type ProgramEventRow = {
  id: string
  name: string
  vertical: ProgramVertical
  event_date: string
  city: string | null
  country: string | null
  modality: string | null
  category: string | null
  organizer: string | null
  registration_url: string | null
  source: 'blox' | 'coach' | 'club'
  status: 'draft' | 'published' | 'archived'
}

export type ProgramRow = {
  id: string
  trainer_id: string
  club_id: string | null
  event_id: string | null
  name: string
  vertical: ProgramVertical
  objective: string | null
  duration_weeks: number
  start_date: string | null
  target_date: string | null
  status: ProgramStatus
  created_at: string
}

export type ProgramMemberRow = {
  id: string
  program_id: string
  client_id: string
  status: 'active' | 'paused' | 'completed' | 'removed'
  target_category: string | null
  target_time_seconds: number | null
  name: string
  avatar_url: string | null
  readiness: Readiness | null
  lastCheckinDate: string | null
  openAlerts: number
}

export type ProgramWeekRow = {
  id: string
  program_id: string
  week_index: number
  starts_on: string | null
  focus: string | null
  notes: string | null
}

export type ProgramSessionRow = {
  id: string
  program_id: string
  week_id: string | null
  routine_id: string | null
  title: string
  session_type: SessionType
  scheduled_date: string | null
  order_index: number
  intensity: Intensity | null
  notes: string | null
  /** Día 1..7 dentro de la semana del programa (null = sin ubicar). */
  day_of_week: number | null
}

export type ProgramAlertRow = {
  id: string
  program_id: string
  client_id: string | null
  alert_type:
    | 'missed_checkin'
    | 'low_adherence'
    | 'high_fatigue'
    | 'pain'
    | 'taper'
    | 'payment'
    | 'coach_note'
  severity: 'low' | 'medium' | 'high'
  status: 'open' | 'acknowledged' | 'resolved'
  title: string
  body: string | null
  created_at: string
}

/** Programa + agregados listos para las cards y la cola de atención. */
export type ProgramOverview = ProgramRow & {
  event: ProgramEventRow | null
  athleteCount: number
  openAlertCount: number
  highAlertCount: number
  hasFinalReport: boolean
  currentWeek: number
  weeksPlanned: number
  readiness: Readiness
}

export type ProgramDetail = ProgramOverview & {
  members: ProgramMemberRow[]
  weeks: ProgramWeekRow[]
  sessions: ProgramSessionRow[]
  alerts: ProgramAlertRow[]
}

// ── Errores de esquema faltante ───────────────────────────────────────────────

/** La migración fundacional todavía no corrió en esta base. */
export class ProgramsSchemaMissingError extends Error {
  constructor() {
    super('El esquema de Programas no existe. Corré la migración 20260714120000.')
    this.name = 'ProgramsSchemaMissingError'
  }
}

function isMissingRelation(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  // 42P01 = undefined_table. PostgREST devuelve PGRST205 cuando no encuentra la tabla.
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    /relation .* does not exist|could not find the table/i.test(error.message ?? '')
  )
}

/** La columna day_of_week todavía no existe (migración 20260719120000 sin correr). */
function isMissingDayColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false
  // 42703 = undefined_column. PostgREST devuelve PGRST204 cuando no encuentra la columna.
  return (
    (error.code === '42703' || error.code === 'PGRST204') &&
    /day_of_week/i.test(error.message ?? '')
  )
}

/** Orden estable de sesiones dentro de la semana: día primero, luego order_index. */
export function sortSessions(sessions: ProgramSessionRow[]): ProgramSessionRow[] {
  return [...sessions].sort(
    (a, b) =>
      (a.day_of_week ?? 99) - (b.day_of_week ?? 99) || a.order_index - b.order_index,
  )
}

// ── Lectura ───────────────────────────────────────────────────────────────────

/**
 * Programas del coach con agregados (atletas, alertas, semana, readiness).
 * Hace pocas queries y agrega en JS para no depender de vistas extra.
 */
export async function listProgramsOverview(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<ProgramOverview[]> {
  const { data: programs, error } = await supabase
    .from('programs')
    .select('*')
    .eq('trainer_id', trainerId)
    .neq('status', 'archived')
    .order('created_at', { ascending: false })

  if (error) {
    if (isMissingRelation(error)) throw new ProgramsSchemaMissingError()
    throw new Error(`listProgramsOverview: ${error.message}`)
  }
  const rows = (programs ?? []) as ProgramRow[]
  if (rows.length === 0) return []

  const ids = rows.map((r) => r.id)
  const eventIds = rows.map((r) => r.event_id).filter((v): v is string => Boolean(v))

  const [membersRes, alertsRes, reportsRes, weeksWithSessionsRes, eventsRes] = await Promise.all([
    supabase.from('program_members').select('program_id, status').in('program_id', ids),
    supabase.from('program_alerts').select('program_id, severity, status').in('program_id', ids),
    supabase.from('program_reports').select('program_id, report_type').in('program_id', ids),
    supabase.from('program_sessions').select('program_id, week_id').in('program_id', ids),
    eventIds.length
      ? supabase.from('program_events').select('*').in('id', eventIds)
      : Promise.resolve({ data: [], error: null }),
  ])

  const members = (membersRes.data ?? []) as { program_id: string; status: string }[]
  const alerts = (alertsRes.data ?? []) as { program_id: string; severity: string; status: string }[]
  const reports = (reportsRes.data ?? []) as { program_id: string; report_type: string }[]
  const sessions = (weeksWithSessionsRes.data ?? []) as { program_id: string; week_id: string | null }[]
  const events = (eventsRes.data ?? []) as ProgramEventRow[]

  return rows.map((program) => {
    const athleteCount = members.filter(
      (m) => m.program_id === program.id && m.status !== 'removed',
    ).length
    const openAlerts = alerts.filter((a) => a.program_id === program.id && a.status !== 'resolved')
    const highAlertCount = openAlerts.filter((a) => a.severity === 'high').length
    const hasFinalReport = reports.some(
      (r) => r.program_id === program.id && r.report_type === 'program_summary',
    )
    const plannedWeekIds = new Set(
      sessions.filter((s) => s.program_id === program.id && s.week_id).map((s) => s.week_id),
    )

    return {
      ...program,
      event: events.find((e) => e.id === program.event_id) ?? null,
      athleteCount,
      openAlertCount: openAlerts.length,
      highAlertCount,
      hasFinalReport,
      currentWeek: currentWeekOf(program.start_date, program.duration_weeks),
      weeksPlanned: plannedWeekIds.size,
      readiness: readinessFromAlerts(highAlertCount, openAlerts.length),
    }
  })
}

function readinessFromAlerts(high: number, open: number): Readiness {
  if (high > 0) return 'red'
  if (open > 0) return 'yellow'
  return 'green'
}

/** Detalle completo de un programa con atletas, semanas, sesiones y alertas. */
export async function getProgramDetail(
  supabase: SupabaseClient,
  programId: string,
): Promise<ProgramDetail | null> {
  const { data: program, error } = await supabase
    .from('programs')
    .select('*')
    .eq('id', programId)
    .maybeSingle()

  if (error) {
    if (isMissingRelation(error)) throw new ProgramsSchemaMissingError()
    throw new Error(`getProgramDetail: ${error.message}`)
  }
  if (!program) return null
  const p = program as ProgramRow

  const [membersRes, weeksRes, sessionsRes, alertsRes, reportsRes, checkinsRes, eventRes] =
    await Promise.all([
      supabase
        .from('program_members')
        .select('*, clients:client_id (name, avatar_url)')
        .eq('program_id', programId)
        .neq('status', 'removed'),
      supabase.from('program_weeks').select('*').eq('program_id', programId).order('week_index'),
      supabase
        .from('program_sessions')
        .select('*')
        .eq('program_id', programId)
        .order('order_index'),
      supabase
        .from('program_alerts')
        .select('*')
        .eq('program_id', programId)
        .order('created_at', { ascending: false }),
      supabase.from('program_reports').select('report_type').eq('program_id', programId),
      supabase
        .from('program_checkins')
        .select('client_id, checkin_date, readiness_status')
        .eq('program_id', programId)
        .order('checkin_date', { ascending: false }),
      p.event_id
        ? supabase.from('program_events').select('*').eq('id', p.event_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ])

  const checkins = (checkinsRes.data ?? []) as {
    client_id: string
    checkin_date: string
    readiness_status: Readiness | null
  }[]
  const alerts = (alertsRes.data ?? []) as ProgramAlertRow[]

  const members: ProgramMemberRow[] = (
    (membersRes.data ?? []) as (Record<string, unknown> & {
      clients: { name: string; avatar_url: string | null } | null
    })[]
  ).map((m) => {
    const latest = checkins.find((c) => c.client_id === m.client_id)
    return {
      id: m.id as string,
      program_id: m.program_id as string,
      client_id: m.client_id as string,
      status: m.status as ProgramMemberRow['status'],
      target_category: (m.target_category as string) ?? null,
      target_time_seconds: (m.target_time_seconds as number) ?? null,
      name: m.clients?.name ?? 'Atleta',
      avatar_url: m.clients?.avatar_url ?? null,
      readiness: latest?.readiness_status ?? null,
      lastCheckinDate: latest?.checkin_date ?? null,
      openAlerts: alerts.filter(
        (a) => a.client_id === m.client_id && a.status !== 'resolved',
      ).length,
    }
  })

  const sessions = sortSessions((sessionsRes.data ?? []) as ProgramSessionRow[])
  const weeks = (weeksRes.data ?? []) as ProgramWeekRow[]
  const reports = (reportsRes.data ?? []) as { report_type: string }[]
  const openAlerts = alerts.filter((a) => a.status !== 'resolved')
  const highAlertCount = openAlerts.filter((a) => a.severity === 'high').length
  const plannedWeekIds = new Set(sessions.filter((s) => s.week_id).map((s) => s.week_id))

  return {
    ...p,
    event: (eventRes.data as ProgramEventRow) ?? null,
    members,
    weeks,
    sessions,
    alerts,
    athleteCount: members.length,
    openAlertCount: openAlerts.length,
    highAlertCount,
    hasFinalReport: reports.some((r) => r.report_type === 'program_summary'),
    currentWeek: currentWeekOf(p.start_date, p.duration_weeks),
    weeksPlanned: plannedWeekIds.size,
    readiness: readinessFromAlerts(highAlertCount, openAlerts.length),
  }
}

/** Eventos del catálogo posteriores a hoy (publicados o propios del coach). */
export async function listUpcomingEvents(
  supabase: SupabaseClient,
): Promise<ProgramEventRow[]> {
  const { data, error } = await supabase
    .from('program_events')
    .select('*')
    .neq('status', 'archived')
    .gte('event_date', todayISO())
    .order('event_date', { ascending: true })

  if (error) {
    if (isMissingRelation(error)) throw new ProgramsSchemaMissingError()
    throw new Error(`listUpcomingEvents: ${error.message}`)
  }
  return (data ?? []) as ProgramEventRow[]
}

// ── Escritura ─────────────────────────────────────────────────────────────────

export type CreateProgramInput = {
  trainerId: string
  clubId?: string | null
  name: string
  vertical: ProgramVertical
  objective?: string | null
  durationWeeks: number
  startDate: string
  /** Evento objetivo (Camino A). Si viene, ancla target_date. */
  eventId?: string | null
  eventDate?: string | null
  athleteIds: string[]
  /** Genera semanas + sesiones desde el template de la vertical. */
  generateSkeleton: boolean
}

/**
 * Crea el programa completo: fila `programs`, `program_members` de la cohorte y,
 * si se pide, el esqueleto de `program_weeks` + `program_sessions` desde el
 * template de la vertical. Devuelve el id del programa nuevo.
 */
export async function createProgram(
  supabase: SupabaseClient,
  input: CreateProgramInput,
): Promise<string> {
  const targetDate = input.eventDate ?? addDaysISO(input.startDate, input.durationWeeks * 7)

  const { data: created, error } = await supabase
    .from('programs')
    .insert({
      trainer_id: input.trainerId,
      club_id: input.clubId ?? null,
      event_id: input.eventId ?? null,
      name: input.name.trim(),
      vertical: input.vertical,
      objective: input.objective?.trim() || null,
      duration_weeks: input.durationWeeks,
      start_date: input.startDate,
      target_date: targetDate,
      status: 'active',
    })
    .select('id')
    .single()

  if (error) {
    if (isMissingRelation(error)) throw new ProgramsSchemaMissingError()
    throw new Error(`createProgram: ${error.message}`)
  }
  const programId = (created as { id: string }).id

  if (input.athleteIds.length > 0) {
    const memberRows = input.athleteIds.map((clientId) => ({
      program_id: programId,
      client_id: clientId,
    }))
    const { error: memberErr } = await supabase.from('program_members').insert(memberRows)
    if (memberErr) throw new Error(`createProgram(members): ${memberErr.message}`)
  }

  if (input.generateSkeleton) {
    await generateSkeleton(supabase, {
      programId,
      vertical: input.vertical,
      durationWeeks: input.durationWeeks,
      startDate: input.startDate,
      hasEvent: Boolean(input.eventId),
    })
  }

  return programId
}

async function generateSkeleton(
  supabase: SupabaseClient,
  args: {
    programId: string
    vertical: ProgramVertical
    durationWeeks: number
    startDate: string
    hasEvent: boolean
  },
): Promise<void> {
  const plan = buildProgramPlan(args.vertical, args.durationWeeks, args.hasEvent)

  const weekRows = plan.map((w) => ({
    program_id: args.programId,
    week_index: w.week_index,
    starts_on: addDaysISO(args.startDate, (w.week_index - 1) * 7),
    focus: w.focus,
    metadata: { phase: w.phase },
  }))

  const { data: insertedWeeks, error: weekErr } = await supabase
    .from('program_weeks')
    .insert(weekRows)
    .select('id, week_index')
  if (weekErr) throw new Error(`generateSkeleton(weeks): ${weekErr.message}`)

  const weekIdByIndex = new Map(
    ((insertedWeeks ?? []) as { id: string; week_index: number }[]).map((w) => [w.week_index, w.id]),
  )

  const sessionRows = plan.flatMap((w) =>
    w.sessions.map((s) => ({
      program_id: args.programId,
      week_id: weekIdByIndex.get(w.week_index) ?? null,
      title: s.title,
      session_type: s.session_type,
      intensity: s.intensity,
      order_index: s.order_index,
      day_of_week: s.day_of_week,
    })),
  )
  await insertSessionRows(supabase, sessionRows, 'generateSkeleton(sessions)')
}

type SessionInsertRow = {
  program_id: string
  week_id: string | null
  title: string
  session_type: SessionType
  intensity: Intensity | null
  order_index: number
  day_of_week: number | null
  routine_id?: string | null
  notes?: string | null
}

/** Insert masivo de sesiones con fallback si day_of_week todavía no existe en la base. */
async function insertSessionRows(
  supabase: SupabaseClient,
  rows: SessionInsertRow[],
  label: string,
): Promise<void> {
  if (rows.length === 0) return
  let { error } = await supabase.from('program_sessions').insert(rows)
  if (error && isMissingDayColumn(error)) {
    const withoutDay = rows.map(({ day_of_week: _omit, ...rest }) => rest)
    ;({ error } = await supabase.from('program_sessions').insert(withoutDay))
  }
  if (error) throw new Error(`${label}: ${error.message}`)
}

// ── Creación desde el editor (plan armado en memoria) ─────────────────────────

export type PlanSessionInput = {
  title: string
  session_type: SessionType
  intensity?: Intensity | null
  order_index: number
  day_of_week?: number | null
  routine_id?: string | null
  notes?: string | null
}

export type PlanWeekInput = {
  week_index: number
  phase?: Phase | null
  focus?: string | null
  sessions: PlanSessionInput[]
}

/**
 * Crea el programa persistiendo el plan tal cual lo armó el coach en el editor
 * (a diferencia de createProgram + generateSkeleton, acá no se regenera nada).
 */
export async function createProgramWithPlan(
  supabase: SupabaseClient,
  input: Omit<CreateProgramInput, 'generateSkeleton'>,
  plan: PlanWeekInput[],
): Promise<string> {
  const programId = await createProgram(supabase, { ...input, generateSkeleton: false })

  if (plan.length === 0) return programId

  const weekRows = plan.map((w) => ({
    program_id: programId,
    week_index: w.week_index,
    starts_on: addDaysISO(input.startDate, (w.week_index - 1) * 7),
    focus: w.focus ?? null,
    metadata: w.phase ? { phase: w.phase } : {},
  }))

  const { data: insertedWeeks, error: weekErr } = await supabase
    .from('program_weeks')
    .insert(weekRows)
    .select('id, week_index')
  if (weekErr) throw new Error(`createProgramWithPlan(weeks): ${weekErr.message}`)

  const weekIdByIndex = new Map(
    ((insertedWeeks ?? []) as { id: string; week_index: number }[]).map((w) => [w.week_index, w.id]),
  )

  const sessionRows: SessionInsertRow[] = plan.flatMap((w) =>
    w.sessions.map((s) => ({
      program_id: programId,
      week_id: weekIdByIndex.get(w.week_index) ?? null,
      title: s.title,
      session_type: s.session_type,
      intensity: s.intensity ?? null,
      order_index: s.order_index,
      day_of_week: s.day_of_week ?? null,
      routine_id: s.routine_id ?? null,
      notes: s.notes ?? null,
    })),
  )
  await insertSessionRows(supabase, sessionRows, 'createProgramWithPlan(sessions)')

  return programId
}

export type CreateCoachEventInput = {
  trainerId: string
  name: string
  vertical: ProgramVertical
  eventDate: string
  city?: string | null
  modality?: string | null
}

/** Evento propio del coach (Camino A → "cargar uno propio"). */
export async function createCoachEvent(
  supabase: SupabaseClient,
  input: CreateCoachEventInput,
): Promise<ProgramEventRow> {
  const { data, error } = await supabase
    .from('program_events')
    .insert({
      name: input.name.trim(),
      vertical: input.vertical,
      event_date: input.eventDate,
      city: input.city?.trim() || null,
      modality: input.modality?.trim() || null,
      source: 'coach',
      status: 'published',
      created_by: input.trainerId,
    })
    .select('*')
    .single()

  if (error) throw new Error(`createCoachEvent: ${error.message}`)
  return data as ProgramEventRow
}

// ── Edición de la cohorte ──────────────────────────────────────────────────────

export async function addProgramMembers(
  supabase: SupabaseClient,
  programId: string,
  clientIds: string[],
): Promise<void> {
  if (clientIds.length === 0) return
  // upsert para reactivar a un atleta removido sin romper el unique (program, client).
  const rows = clientIds.map((clientId) => ({
    program_id: programId,
    client_id: clientId,
    status: 'active' as const,
  }))
  const { error } = await supabase
    .from('program_members')
    .upsert(rows, { onConflict: 'program_id,client_id' })
  if (error) throw new Error(`addProgramMembers: ${error.message}`)
}

export async function removeProgramMember(
  supabase: SupabaseClient,
  memberId: string,
): Promise<void> {
  const { error } = await supabase
    .from('program_members')
    .update({ status: 'removed', removed_at: new Date().toISOString() })
    .eq('id', memberId)
  if (error) throw new Error(`removeProgramMember: ${error.message}`)
}

// ── Edición del plan (semanas y sesiones) ──────────────────────────────────────

export async function addProgramWeek(
  supabase: SupabaseClient,
  programId: string,
  weekIndex: number,
  startsOn: string | null,
  focus?: string | null,
): Promise<ProgramWeekRow> {
  const { data, error } = await supabase
    .from('program_weeks')
    .insert({ program_id: programId, week_index: weekIndex, starts_on: startsOn, focus: focus ?? null })
    .select('*')
    .single()
  if (error) throw new Error(`addProgramWeek: ${error.message}`)
  return data as ProgramWeekRow
}

export async function updateProgramWeek(
  supabase: SupabaseClient,
  weekId: string,
  patch: { focus?: string | null; notes?: string | null },
): Promise<void> {
  const { error } = await supabase.from('program_weeks').update(patch).eq('id', weekId)
  if (error) throw new Error(`updateProgramWeek: ${error.message}`)
}

export async function deleteProgramWeek(supabase: SupabaseClient, weekId: string): Promise<void> {
  const { error } = await supabase.from('program_weeks').delete().eq('id', weekId)
  if (error) throw new Error(`deleteProgramWeek: ${error.message}`)
}

export type SessionPatch = {
  title?: string
  session_type?: SessionType
  intensity?: Intensity | null
  notes?: string | null
  order_index?: number
  day_of_week?: number | null
}

export async function addProgramSession(
  supabase: SupabaseClient,
  programId: string,
  weekId: string,
  session: {
    title: string
    session_type: SessionType
    intensity?: Intensity | null
    order_index: number
    day_of_week?: number | null
  },
): Promise<ProgramSessionRow> {
  const row = {
    program_id: programId,
    week_id: weekId,
    title: session.title,
    session_type: session.session_type,
    intensity: session.intensity ?? null,
    order_index: session.order_index,
    day_of_week: session.day_of_week ?? null,
  }
  let { data, error } = await supabase.from('program_sessions').insert(row).select('*').single()
  if (error && isMissingDayColumn(error)) {
    // Base sin la migración 20260719120000: creamos sin día (cae en "sin ubicar").
    const { day_of_week: _omit, ...withoutDay } = row
    ;({ data, error } = await supabase.from('program_sessions').insert(withoutDay).select('*').single())
  }
  if (error) throw new Error(`addProgramSession: ${error.message}`)
  const created = data as ProgramSessionRow
  if (created.day_of_week === undefined) created.day_of_week = null
  return created
}

export async function updateProgramSession(
  supabase: SupabaseClient,
  sessionId: string,
  patch: SessionPatch,
): Promise<void> {
  let { error } = await supabase.from('program_sessions').update(patch).eq('id', sessionId)
  if (error && isMissingDayColumn(error) && 'day_of_week' in patch) {
    const { day_of_week: _omit, ...rest } = patch
    if (Object.keys(rest).length === 0) return
    ;({ error } = await supabase.from('program_sessions').update(rest).eq('id', sessionId))
  }
  if (error) throw new Error(`updateProgramSession: ${error.message}`)
}

export async function deleteProgramSession(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<void> {
  const { error } = await supabase.from('program_sessions').delete().eq('id', sessionId)
  if (error) throw new Error(`deleteProgramSession: ${error.message}`)
}

/** Renombra un programa (y opcionalmente su objetivo). */
export async function updateProgramName(
  supabase: SupabaseClient,
  programId: string,
  patch: { name?: string; objective?: string | null },
): Promise<void> {
  const { error } = await supabase.from('programs').update(patch).eq('id', programId)
  if (error) throw new Error(`updateProgramName: ${error.message}`)
}

/** Elimina un programa completo (semanas, sesiones y miembros caen en cascada). */
export async function deleteProgram(supabase: SupabaseClient, programId: string): Promise<void> {
  const { error } = await supabase.from('programs').delete().eq('id', programId)
  if (error) throw new Error(`deleteProgram: ${error.message}`)
}

export async function updateProgramStatus(
  supabase: SupabaseClient,
  programId: string,
  status: ProgramStatus,
): Promise<void> {
  const { error } = await supabase.from('programs').update({ status }).eq('id', programId)
  if (error) throw new Error(`updateProgramStatus: ${error.message}`)
}

export async function resolveAlert(supabase: SupabaseClient, alertId: string): Promise<void> {
  const { error } = await supabase
    .from('program_alerts')
    .update({ status: 'resolved', resolved_at: new Date().toISOString() })
    .eq('id', alertId)
  if (error) throw new Error(`resolveAlert: ${error.message}`)
}

/** Crea el reporte de cierre (recap) del programa. */
export async function createProgramSummaryReport(
  supabase: SupabaseClient,
  programId: string,
  data: Record<string, unknown>,
  coachNotes?: string | null,
): Promise<void> {
  const { error } = await supabase.from('program_reports').insert({
    program_id: programId,
    report_type: 'program_summary',
    data,
    coach_notes: coachNotes ?? null,
  })
  if (error) throw new Error(`createProgramSummaryReport: ${error.message}`)
}

/** Vincula una rutina existente a una sesión del programa. */
export async function linkRoutineToSession(
  supabase: SupabaseClient,
  sessionId: string,
  routineId: string | null,
): Promise<void> {
  const { error } = await supabase
    .from('program_sessions')
    .update({ routine_id: routineId })
    .eq('id', sessionId)
  if (error) throw new Error(`linkRoutineToSession: ${error.message}`)
}
