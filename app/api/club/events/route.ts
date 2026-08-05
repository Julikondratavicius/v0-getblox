/**
 * GET  /api/club/events?club_id=xxx[&from=ISO&to=ISO&squad_id=xxx&type=partido]
 *   Devuelve los eventos visibles para el usuario autenticado, filtrados por rango.
 *   Para staff: todos los eventos del club.
 *   Para jugadores (user_id en players): solo los visibles según get_visible_events.
 *
 * POST /api/club/events
 *   Crea un evento nuevo. Valida que el usuario tenga el permiso correspondiente
 *   (can_create_match_events, can_create_training_events, etc.) según el type.
 *
 * PATCH /api/club/events?event_id=xxx
 *   Actualiza un evento existente. Mismo check de permisos que POST.
 *
 * DELETE /api/club/events?event_id=xxx
 *   Elimina un evento. Solo staff con permiso de creación del tipo o superadmin.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resolveFeatures, type Plan } from '@/lib/config/features.config'
import { sendPushToUsers } from '@/lib/push/webpush'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function getAuthUser(req: NextRequest) {
  const supabase = getAdmin()
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return { user: null, supabase }
  const { data: { user } } = await supabase.auth.getUser(token)
  return { user, supabase }
}

async function syncMatchAvailability(
  supabase: ReturnType<typeof getAdmin>,
  eventId: string,
  markOpened = false,
) {
  const { error } = await supabase.rpc('sync_event_availability_callups', {
    p_event_id: eventId,
    p_mark_opened: markOpened,
  })

  if (error) {
    console.error('[club/events] sync availability error:', error)
  }

  return error
}

// Mapea tipo de evento al permiso requerido en squad_staff
const EVENT_TYPE_PERMISSION: Record<string, string> = {
  partido:        'can_create_match_events',
  entrenamiento:  'can_create_training_events',
  gimnasio:       'can_create_gym_events',
  viaje:          'can_create_travel_events',
  fisio:          'can_create_training_events', // kine usa el mismo flag por ahora
  institucional:  'can_create_institutional_events',
}

const EVENT_UPDATE_FIELDS = new Set([
  'squad_id',
  'type',
  'title',
  'description',
  'starts_at',
  'ends_at',
  'location',
  'meeting_point',
  'instructions',
  'share_message',
  'program_event_id',
  'program_id',
  'linked_routine_id',
  'recurrence_rule',
  'opponent',
  'is_home',
  'venue_address',
  'competition',
  'departure_time',
  'return_time',
  'transport_details',
  'availability_window_days',
  'availability_via_link',
  'time_tbd',
  'plan_items',
])

function normalizePlan(value: unknown): Plan {
  if (value === 'pro' || value === 'studio' || value === 'gym' || value === 'club' || value === 'free') {
    return value
  }
  if (value === 'club_gym') return 'club'
  return 'free'
}

async function canUseOperationalLinks(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  clubId: string,
) {
  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', userId)
    .maybeSingle()

  if (trainer?.is_superadmin) return true

  const { data: club } = await supabase
    .from('clubs')
    .select('plan')
    .eq('id', clubId)
    .maybeSingle()

  return resolveFeatures({
    plan: normalizePlan(club?.plan),
    isSuperadmin: false,
  }).programas
}

function supportsRoutineLink(type: string): boolean {
  return type === 'entrenamiento' || type === 'gimnasio'
}

type RoutineAudience = 'all' | 'forwards' | 'tres_cuartos' | 'position_group'
type RoutineAssignmentInput = {
  routine_id: string
  audience: RoutineAudience
  position_group_id: string | null
}

const ROUTINE_AUDIENCES = new Set<RoutineAudience>([
  'all',
  'forwards',
  'tres_cuartos',
  'position_group',
])

function normalizeRoutineAssignmentRows(value: unknown): RoutineAssignmentInput[] | null {
  if (!Array.isArray(value) || value.length > 20) return null

  const rows: RoutineAssignmentInput[] = []
  const targets = new Set<string>()
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const item = raw as Record<string, unknown>
    const routineId = normalizeUuid(item.routine_id)
    const audience = typeof item.audience === 'string' && ROUTINE_AUDIENCES.has(item.audience as RoutineAudience)
      ? item.audience as RoutineAudience
      : null
    const positionGroupId = normalizeUuid(item.position_group_id)

    if (!routineId || !audience) return null
    if (audience === 'position_group' ? !positionGroupId : Boolean(positionGroupId)) return null

    const target = audience === 'position_group' ? `${audience}:${positionGroupId}` : audience
    if (targets.has(target)) return null
    targets.add(target)
    rows.push({ routine_id: routineId, audience, position_group_id: positionGroupId })
  }

  return rows
}

async function validateRoutineAssignments(
  supabase: ReturnType<typeof getAdmin>,
  clubId: string,
  eventType: string,
  value: unknown,
): Promise<{ rows: RoutineAssignmentInput[]; error?: string }> {
  if (!supportsRoutineLink(eventType)) return { rows: [] }
  const rows = normalizeRoutineAssignmentRows(value)
  if (!rows) return { rows: [], error: 'Revisá las rutinas y los grupos elegidos.' }
  if (rows.length === 0) return { rows: [] }

  const routineIds = Array.from(new Set(rows.map((row) => row.routine_id)))
  const { data: routines } = await supabase
    .from('routines')
    .select('id')
    .in('id', routineIds)
    .eq('club_id', clubId)
    .eq('is_template', false)
    .neq('status', 'archived')
  if ((routines ?? []).length !== routineIds.length) {
    return { rows: [], error: 'Alguna rutina no pertenece a este club o ya no está disponible.' }
  }

  const positionGroupIds = rows
    .map((row) => row.position_group_id)
    .filter((id): id is string => Boolean(id))
  if (positionGroupIds.length > 0) {
    const { data: groups } = await supabase
      .from('position_groups')
      .select('id, squads!inner(club_id)')
      .in('id', positionGroupIds)
      .eq('squads.club_id', clubId)
    if ((groups ?? []).length !== positionGroupIds.length) {
      return { rows: [], error: 'Algún grupo no pertenece a este club.' }
    }
  }

  return { rows }
}

async function replaceEventRoutineAssignments(
  supabase: ReturnType<typeof getAdmin>,
  eventId: string,
  rows: RoutineAssignmentInput[],
) {
  return supabase.rpc('replace_club_event_routine_assignments', {
    p_event_id: eventId,
    p_assignments: rows,
  })
}

type RecurrenceRule = {
  frequency: 'none' | 'daily' | 'weekly' | 'monthly'
  interval: number
  weekdays: number[]
  until: string | null
  count: number | null
}

const EMPTY_RECURRENCE: RecurrenceRule = {
  frequency: 'none',
  interval: 1,
  weekdays: [],
  until: null,
  count: null,
}

function normalizeVideoUrl(value: unknown) {
  if (typeof value !== 'string') return ''
  const raw = value.trim()
  if (!raw) return ''
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function normalizePlanItems(value: unknown) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const row = item as Record<string, unknown>
      const activity = typeof row.activity === 'string' ? row.activity.trim() : ''
      if (!activity) return null
      return {
        id: typeof row.id === 'string' ? row.id : crypto.randomUUID(),
        duration: typeof row.duration === 'string' ? row.duration.trim() : '',
        activity,
        group: typeof row.group === 'string' ? row.group.trim() : '',
        notes: typeof row.notes === 'string' ? row.notes.trim() : '',
        video_url: normalizeVideoUrl(row.video_url),
      }
    })
    .filter(Boolean)
    .slice(0, 40)
}

function cleanText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function normalizeUuid(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function normalizeRecurrenceRule(value: unknown): RecurrenceRule {
  if (!value || typeof value !== 'object') return EMPTY_RECURRENCE
  const row = value as Record<string, unknown>
  const frequency = row.frequency === 'daily' || row.frequency === 'weekly' || row.frequency === 'monthly'
    ? row.frequency
    : 'none'
  const intervalRaw = typeof row.interval === 'number' ? row.interval : Number(row.interval ?? 1)
  const interval = Number.isFinite(intervalRaw) ? Math.min(12, Math.max(1, Math.floor(intervalRaw))) : 1
  const weekdays = Array.isArray(row.weekdays)
    ? row.weekdays
        .map((day) => Number(day))
        .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
        .slice(0, 7)
    : []
  const until = typeof row.until === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.until) ? row.until : null
  const countRaw = typeof row.count === 'number' ? row.count : Number(row.count ?? 0)
  const count = Number.isFinite(countRaw) && countRaw > 0
    ? Math.min(80, Math.max(1, Math.floor(countRaw)))
    : null

  return { frequency, interval, weekdays: Array.from(new Set(weekdays)), until, count }
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date)
  next.setUTCMonth(next.getUTCMonth() + months)
  return next
}

function endOfLocalDate(dateKey: string): Date {
  return new Date(`${dateKey}T23:59:59.999Z`)
}

function buildOccurrences(startsAt: string, endsAt: string | null, rule: RecurrenceRule) {
  const start = new Date(startsAt)
  const end = endsAt ? new Date(endsAt) : null
  const durationMs = end ? end.getTime() - start.getTime() : null
  if (rule.frequency === 'none') return [{ starts_at: startsAt, ends_at: endsAt }]

  const limitDate = rule.until ? endOfLocalDate(rule.until) : addDays(start, 180)
  const max = rule.count ?? 80
  const occurrences: { starts_at: string; ends_at: string | null }[] = []

  if (rule.frequency === 'weekly') {
    const selectedDays = rule.weekdays.length > 0 ? rule.weekdays : [start.getUTCDay()]
    for (let cursor = new Date(start); cursor <= limitDate && occurrences.length < max; cursor = addDays(cursor, 1)) {
      const daysSinceStart = Math.floor((cursor.getTime() - start.getTime()) / 86_400_000)
      const weekIndex = Math.floor(daysSinceStart / 7)
      if (daysSinceStart < 0 || weekIndex % rule.interval !== 0) continue
      if (!selectedDays.includes(cursor.getUTCDay())) continue
      const occurrenceStart = new Date(start)
      occurrenceStart.setUTCFullYear(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate())
      const occurrenceEnd = durationMs == null ? null : new Date(occurrenceStart.getTime() + durationMs).toISOString()
      occurrences.push({ starts_at: occurrenceStart.toISOString(), ends_at: occurrenceEnd })
    }
    return occurrences.length > 0 ? occurrences : [{ starts_at: startsAt, ends_at: endsAt }]
  }

  let cursor = new Date(start)
  while (cursor <= limitDate && occurrences.length < max) {
    const occurrenceEnd = durationMs == null ? null : new Date(cursor.getTime() + durationMs).toISOString()
    occurrences.push({ starts_at: cursor.toISOString(), ends_at: occurrenceEnd })
    cursor = rule.frequency === 'monthly'
      ? addMonths(cursor, rule.interval)
      : addDays(cursor, rule.interval)
  }

  return occurrences.length > 0 ? occurrences : [{ starts_at: startsAt, ends_at: endsAt }]
}

function hasExplicitTimeZone(value: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
}

function dateTimeLocalToUtcIso(value: string, offsetMinutes: unknown): string | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  const offset = typeof offsetMinutes === 'number' && Number.isFinite(offsetMinutes) ? offsetMinutes : null
  if (!match || offset == null) return null
  const [, y, mo, d, h, mi, s] = match
  const utcMs = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s ?? '0'),
  ) + offset * 60_000
  return new Date(utcMs).toISOString()
}

function normalizeDateTime(value: unknown, offsetMinutes?: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string') return null
  if (!hasExplicitTimeZone(value)) {
    return dateTimeLocalToUtcIso(value, offsetMinutes)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

/**
 * Categorías de un partido multi-categoría: el coach carga rival, cancha y fecha
 * una vez y define el horario de cada categoría. Devuelve null si el payload es
 * inválido — el caller decide el mensaje de error.
 */
type MatchCategory = {
  squad_id: string
  starts_at: string
  ends_at: string | null
  time_tbd: boolean
}

function normalizeMatchCategories(value: unknown): MatchCategory[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 8) return null

  const seen = new Set<string>()
  const categories: MatchCategory[] = []

  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const row = raw as Record<string, unknown>

    const squadId = normalizeUuid(row.squad_id)
    if (!squadId || seen.has(squadId)) return null
    seen.add(squadId)

    const startsAt = normalizeDateTime(row.starts_at, row.starts_at_offset_minutes)
    if (!startsAt) return null

    const endsAt = normalizeDateTime(row.ends_at, row.ends_at_offset_minutes)
    if (row.ends_at && !endsAt) return null
    if (endsAt && new Date(endsAt).getTime() < new Date(startsAt).getTime()) return null

    categories.push({
      squad_id: squadId,
      starts_at: startsAt,
      ends_at: endsAt,
      time_tbd: row.time_tbd === true,
    })
  }

  return categories
}

/**
 * Push de "abrimos la disponibilidad" a los jugadores con fila en event_call_ups.
 * Best-effort: cualquier fallo se loguea y no interrumpe la creación del evento.
 */
async function notifyEventAvailability(
  supabase: ReturnType<typeof getAdmin>,
  event: { id: string; opponent?: string | null },
  type: string,
) {
  try {
    const { data: callUps } = await supabase
      .from('event_call_ups')
      .select('players!inner(user_id, client_id)')
      .eq('event_id', event.id)

    const rows = (callUps ?? []) as unknown as {
      players: { user_id: string | null; client_id: string | null } | null
    }[]
    const directUserIds = rows.map((r) => r.players?.user_id).filter(Boolean) as string[]
    const clientIds = Array.from(new Set(rows
      .filter((r) => !r.players?.user_id && r.players?.client_id)
      .map((r) => r.players!.client_id!)))

    let linkedUserIds: string[] = []
    if (clientIds.length > 0) {
      const { data: clients } = await supabase
        .from('clients')
        .select('user_id')
        .in('id', clientIds)
      linkedUserIds = ((clients ?? []) as { user_id: string | null }[])
        .map((c) => c.user_id)
        .filter(Boolean) as string[]
    }

    const userIds = Array.from(new Set([...directUserIds, ...linkedUserIds]))
    if (userIds.length === 0) return

    const title = type === 'partido'
      ? `⚽ Nuevo partido${event.opponent ? ` vs ${event.opponent}` : ''}`
      : type === 'gimnasio'
        ? '🏋️ Nuevo entrenamiento de gimnasio'
        : '🏋️ Nuevo entrenamiento'
    const push = await sendPushToUsers(userIds, {
      title,
      body: '¿Vas a estar? Tocá para responder tu disponibilidad.',
      url:  `/e/${event.id}`,
      tag:  `event-${event.id}`,
    })
    if (push.sentUserIds.length > 0) {
      await supabase.from('event_notifications_sent').upsert(
        push.sentUserIds.map((uid) => ({
          event_id: event.id,
          user_id: uid,
          notification_type: 'disponibilidad_abierta',
        })),
        { onConflict: 'event_id,user_id,notification_type' },
      )
    }
  } catch (e) {
    console.error('[club/events POST] push notify:', e)
  }
}

async function checkStaffPermission(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  clubId: string,
  eventType: string,
) {
  // Superadmin bypasea todo
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', userId).maybeSingle()
  if (trainer?.is_superadmin) return true

  const permColumn = EVENT_TYPE_PERMISSION[eventType]
  if (!permColumn) return false

  const { data } = await supabase
    .from('squad_staff')
    .select(`id, ${permColumn}`)
    .eq('user_id', userId)
    .eq(permColumn, true)
    .limit(1)
    .maybeSingle()

  // Verificamos que pertenezca al mismo club
  if (!data) return false

  // Obtener squad del staff y verificar club_id
  const { data: ss } = await supabase
    .from('squad_staff')
    .select('squad_id, squads!inner(club_id)')
    .eq('user_id', userId)
    .eq(permColumn, true)
    .limit(1)
    .maybeSingle()

  const squadClubId = (ss as { squads: { club_id: string } } | null)?.squads?.club_id
  return squadClubId === clubId
}

// ── GET ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const sp = req.nextUrl.searchParams
    const eventId  = sp.get('event_id')
    const clubId   = sp.get('club_id')
    const from     = sp.get('from')   // ISO date string
    const to       = sp.get('to')     // ISO date string
    const squadId  = sp.get('squad_id')
    const typeFilter = sp.get('type')

    // Verificar membresía al club
    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
    const isSuperadmin = trainer?.is_superadmin === true

    if (eventId) {
      const { data: event, error } = await supabase
        .from('club_events')
        .select('*')
        .eq('id', eventId)
        .maybeSingle()

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

      if (!isSuperadmin) {
        const { data: membership } = await supabase
          .from('workspace_memberships')
          .select('id')
          .eq('user_id', user.id)
          .eq('workspace_type', 'club')
          .eq('workspace_id', event.club_id as string)
          .maybeSingle()
        if (!membership) return NextResponse.json({ error: 'Sin acceso a este evento' }, { status: 403 })
      }

      const { data: routineAssignments, error: routineAssignmentsError } = await supabase
        .from('club_event_routine_assignments')
        .select('id, event_id, routine_id, audience, position_group_id')
        .eq('event_id', eventId)
        .order('created_at', { ascending: true })

      if (routineAssignmentsError) {
        return NextResponse.json(
          { error: 'Falta aplicar la migración de rutinas por grupo del calendario.' },
          { status: 500 },
        )
      }

      return NextResponse.json({ event: { ...event, routine_assignments: routineAssignments ?? [] } })
    }

    if (!clubId) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 })

    if (!isSuperadmin) {
      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('id')
        .eq('user_id', user.id)
        .eq('workspace_type', 'club')
        .eq('workspace_id', clubId)
        .maybeSingle()
      if (!membership) return NextResponse.json({ error: 'Sin acceso a este club' }, { status: 403 })
    }

    // Filtrar en Postgres evita traer todo el historial del club por cada mes.
    const { data: events, error } = await supabase
      .rpc('get_visible_events_range', {
        p_user_id: user.id,
        p_club_id: clubId,
        p_from: from || null,
        p_to: to || null,
        p_squad_id: squadId || null,
        p_type: typeFilter || null,
      })

    if (error) {
      console.error('[club/events GET] rpc error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    let filtered = (events ?? []) as Record<string, unknown>[]

    // Filtros opcionales
    if (from) filtered = filtered.filter((e) => new Date(e.starts_at as string) >= new Date(from))
    if (to)   filtered = filtered.filter((e) => new Date(e.starts_at as string) <= new Date(to))
    if (squadId) filtered = filtered.filter((e) => e.squad_id === squadId || e.squad_id === null)
    if (typeFilter) filtered = filtered.filter((e) => e.type === typeFilter)

    // Ordenar cronológicamente
    filtered.sort((a, b) =>
      new Date(a.starts_at as string).getTime() - new Date(b.starts_at as string).getTime()
    )

    // Para cada evento tipo partido, traer resumen de call_ups
    const partidoIds = filtered
      .filter((e) => e.type === 'partido')
      .map((e) => e.id as string)

    let callUpSummary: Record<string, { convocados: number; confirmados: number; sin_responder: number }> = {}

    if (partidoIds.length > 0) {
      const { data: callUps } = await supabase
        .from('event_call_ups')
        .select('event_id, call_up_status, status')
        .in('event_id', partidoIds)

      for (const cu of (callUps ?? []) as { event_id: string; call_up_status: string; status: string | null }[]) {
        if (cu.call_up_status !== 'convocado') continue
        const s = callUpSummary[cu.event_id] ?? { convocados: 0, confirmados: 0, sin_responder: 0 }
        s.convocados++
        if (cu.status === 'confirmado') s.confirmados++
        else s.sin_responder++
        callUpSummary[cu.event_id] = s
      }
    }

    // Resumen de check-ins (Pulse) para eventos deportivos.
    // Los check-ins se guardan keyed por el evento de cierre del bloque.
    const sportingIds = filtered
      .filter((e) => e.type === 'entrenamiento' || e.type === 'partido')
      .map((e) => e.id as string)

    type CheckinEntry = { player: string; rpe: number | null; feeling: number | null; note: string | null }
    type CheckinSummary = { responded: number; avg_rpe: number | null; avg_feeling: number | null; entries: CheckinEntry[] }
    const checkinSummary: Record<string, CheckinSummary> = {}

    if (sportingIds.length > 0) {
      const { data: checkins } = await supabase
        .from('event_checkins')
        .select('last_event_id, rpe, feeling, note, players(full_name)')
        .in('last_event_id', sportingIds)
        .eq('status', 'responded')

      type Row = { last_event_id: string; rpe: number | null; feeling: number | null; note: string | null; players: { full_name: string } | null }
      for (const c of (checkins ?? []) as unknown as Row[]) {
        const s = checkinSummary[c.last_event_id] ?? { responded: 0, avg_rpe: null, avg_feeling: null, entries: [] }
        s.entries.push({ player: c.players?.full_name ?? 'Jugador', rpe: c.rpe, feeling: c.feeling, note: c.note })
        s.responded++
        checkinSummary[c.last_event_id] = s
      }
      // Promedios
      for (const id of Object.keys(checkinSummary)) {
        const s = checkinSummary[id]!
        const rpes = s.entries.map((e) => e.rpe).filter((v): v is number => v != null)
        const fes  = s.entries.map((e) => e.feeling).filter((v): v is number => v != null)
        s.avg_rpe     = rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10 : null
        s.avg_feeling = fes.length  ? Math.round((fes.reduce((a, b) => a + b, 0) / fes.length) * 10) / 10  : null
      }
    }

    const result = filtered.map((e) => ({
      ...e,
      call_up_summary: callUpSummary[e.id as string] ?? null,
      checkin_summary: checkinSummary[e.id as string] ?? null,
    }))

    return NextResponse.json({ events: result })
  } catch (err) {
    console.error('[club/events GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── POST ────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      club_id:    string
      squad_id?:  string | null
      type:       string
      title:      string
      description?: string | null
      starts_at:  string
      ends_at?:   string | null
      starts_at_offset_minutes?: number | null
      ends_at_offset_minutes?: number | null
      time_zone?: string | null
      location?:  string | null
      meeting_point?: string | null
      instructions?: string | null
      share_message?: string | null
      program_event_id?: string | null
      program_id?: string | null
      linked_routine_id?: string | null
      routine_assignments?: unknown
      recurrence_rule?: unknown
      // partido
      opponent?:       string | null
      is_home?:        boolean | null
      venue_address?:  string | null
      competition?:    string | null
      // viaje
      departure_time?:    string | null
      return_time?:       string | null
      transport_details?: string | null
      plan_items?: unknown
      // disponibilidad
      availability_window_days?: number
      availability_via_link?: boolean
      time_tbd?: boolean
      // partido multi-categoría (un formulario → N eventos con el mismo match_group_id)
      match_categories?: unknown
    }

    const { club_id, type, title, starts_at } = body
    if (!club_id || !type || !title?.trim() || !starts_at) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 })
    }

    const normalizedStartsAt = normalizeDateTime(starts_at, body.starts_at_offset_minutes)
    const normalizedEndsAt = normalizeDateTime(body.ends_at, body.ends_at_offset_minutes)
    if (!normalizedStartsAt) {
      return NextResponse.json({ error: 'Fecha de inicio inválida' }, { status: 400 })
    }
    if (body.ends_at && !normalizedEndsAt) {
      return NextResponse.json({ error: 'Fecha de fin inválida' }, { status: 400 })
    }
    if (normalizedEndsAt && new Date(normalizedEndsAt).getTime() < new Date(normalizedStartsAt).getTime()) {
      return NextResponse.json({ error: 'La fecha de fin no puede ser anterior al inicio' }, { status: 400 })
    }

    const hasPermission = await checkStaffPermission(supabase, user.id, club_id, type)
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para crear este tipo de evento' }, { status: 403 })
    }

    // ── Partido multi-categoría ──────────────────────────────────────────────
    // Gateado a superadmin mientras se testea el flujo nuevo.
    let matchCategories: MatchCategory[] | null = null
    if (body.match_categories != null) {
      if (type !== 'partido') {
        return NextResponse.json(
          { error: 'Solo los partidos pueden tener varias categorías' },
          { status: 400 },
        )
      }
      // El permiso ya se validó arriba con checkStaffPermission('partido'): quien
      // puede crear partidos puede crearlos con varias categorías.
      matchCategories = normalizeMatchCategories(body.match_categories)
      if (!matchCategories) {
        return NextResponse.json(
          { error: 'Revisá las categorías y los horarios del partido.' },
          { status: 400 },
        )
      }

      const { data: ownedSquads } = await supabase
        .from('squads')
        .select('id')
        .eq('club_id', club_id)
        .in('id', matchCategories.map((category) => category.squad_id))

      if ((ownedSquads ?? []).length !== matchCategories.length) {
        return NextResponse.json(
          { error: 'Alguna categoría no pertenece a este club.' },
          { status: 400 },
        )
      }
    }

    const supportsOperationalLinks = await canUseOperationalLinks(supabase, user.id, club_id)
    const routineAssignmentPayload = body.routine_assignments ?? (
      body.linked_routine_id
        ? [{ routine_id: body.linked_routine_id, audience: 'all', position_group_id: null }]
        : []
    )
    const routineAssignments = await validateRoutineAssignments(
      supabase,
      club_id,
      type,
      routineAssignmentPayload,
    )
    if (routineAssignments.error) {
      return NextResponse.json({ error: routineAssignments.error }, { status: 400 })
    }
    // Un partido multi-categoría no se repite: cada fecha se carga aparte.
    const recurrenceRule = matchCategories ? EMPTY_RECURRENCE : normalizeRecurrenceRule(body.recurrence_rule)
    const occurrences = buildOccurrences(normalizedStartsAt, normalizedEndsAt, recurrenceRule)
    const recurrenceSeriesId = recurrenceRule.frequency === 'none' ? null : crypto.randomUUID()
    const baseInsert = {
      club_id,
      squad_id: body.squad_id ?? null,
      type,
      title: title.trim(),
      description: body.description?.trim() || null,
      location: cleanText(body.location),
      meeting_point: cleanText(body.meeting_point),
      instructions: cleanText(body.instructions),
      share_message: cleanText(body.share_message),
      program_event_id: supportsOperationalLinks ? normalizeUuid(body.program_event_id) : null,
      program_id: supportsOperationalLinks ? normalizeUuid(body.program_id) : null,
      // Compatibilidad con clientes anteriores: el vínculo singular representa
      // únicamente el fallback "Todo el plantel".
      linked_routine_id: routineAssignments.rows.find((row) => row.audience === 'all')?.routine_id ?? null,
      recurrence_series_id: recurrenceSeriesId,
      recurrence_rule: recurrenceRule.frequency === 'none' ? {} : recurrenceRule,
      opponent: cleanText(body.opponent),
      is_home: body.is_home ?? null,
      venue_address: cleanText(body.venue_address),
      competition: cleanText(body.competition),
      departure_time: body.departure_time ?? null,
      return_time: body.return_time ?? null,
      transport_details: body.transport_details ?? null,
      availability_window_days: body.availability_window_days ?? 2,
      availability_via_link: type === 'partido' ? body.availability_via_link !== false : false,
      time_tbd: body.time_tbd === true,
      plan_items: normalizePlanItems(body.plan_items),
      created_by: user.id,
    }

    // Multi-categoría: una fila por categoría, todas con el mismo match_group_id.
    // Si no, el comportamiento de siempre (una fila por ocurrencia de la recurrencia).
    const matchGroupId = type === 'partido' ? crypto.randomUUID() : null
    const rowsToInsert = matchCategories
      ? matchCategories.map((category) => ({
          ...baseInsert,
          squad_id: category.squad_id,
          starts_at: category.starts_at,
          ends_at: category.ends_at,
          time_tbd: category.time_tbd,
          match_group_id: matchGroupId,
        }))
      : occurrences.map((occurrence) => ({
          ...baseInsert,
          starts_at: occurrence.starts_at,
          ends_at: occurrence.ends_at,
          match_group_id: matchGroupId,
        }))

    const { data: insertedEvents, error } = await supabase
      .from('club_events')
      .insert(rowsToInsert)
      .select()
      .order('starts_at', { ascending: true })

    if (error) {
      console.error('[club/events POST]', error)
      // Error típico de base sin migrar: el mensaje crudo de Postgres no le dice
      // nada al coach, así que se traduce a la acción concreta que falta.
      if (/match_group_id|availability_via_link|time_tbd/.test(error.message)) {
        return NextResponse.json(
          { error: 'Falta aplicar la migración nueva de convocatoria por link en Supabase.' },
          { status: 500 },
        )
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Entrenamiento/gimnasio mantienen la pregunta automática. En partido el
    // coach comparte el link manualmente después de guardar.
    const events = (insertedEvents ?? []) as Array<{ id: string; type: string; opponent?: string | null }>
    const event = events[0]
    if (!event) return NextResponse.json({ error: 'No se pudo crear el evento' }, { status: 500 })

    for (const createdEvent of events) {
      const { error: assignmentsError } = await replaceEventRoutineAssignments(
        supabase,
        createdEvent.id,
        routineAssignments.rows,
      )
      if (assignmentsError) {
        // La creación es una única acción para el usuario: si no se pudieron
        // guardar sus destinatarios, tampoco dejamos eventos incompletos.
        await supabase.from('club_events').delete().in('id', events.map((item) => item.id))
        console.error('[club/events POST] routine assignments:', assignmentsError)
        return NextResponse.json(
          { error: 'No pudimos guardar las rutinas por grupo. Aplicá la migración nueva de calendario.' },
          { status: 500 },
        )
      }
    }

    for (const createdEvent of events) {
      const syncError = await syncMatchAvailability(
        supabase,
        createdEvent.id,
        type === 'entrenamiento' || type === 'gimnasio',
      )
      if (syncError) return NextResponse.json({ error: syncError.message }, { status: 500 })
    }

    // Aviso push al plantel (best-effort — no bloquea la creación del evento).
    // En multi-categoría avisa a cada categoría por separado: cada jugador recibe
    // el push de SU partido, con su horario.
    if (type === 'entrenamiento' || type === 'gimnasio') {
      const toNotify = [event]
      for (const target of toNotify) {
        await notifyEventAvailability(supabase, target, type)
      }
    }

    return NextResponse.json({ ok: true, event, events })
  } catch (err) {
    console.error('[club/events POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── PATCH ───────────────────────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: existing } = await supabase
      .from('club_events').select('club_id, type, starts_at, ends_at, match_group_id').eq('id', eventId).maybeSingle()
    if (!existing) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const hasPermission = await checkStaffPermission(
      supabase, user.id, existing.club_id as string, existing.type as string
    )
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para editar este evento' }, { status: 403 })
    }

    const body = await req.json() as Record<string, unknown>
    const nextType = typeof body.type === 'string' ? body.type : existing.type as string
    if (nextType !== existing.type) {
      const canUseNextType = await checkStaffPermission(
        supabase, user.id, existing.club_id as string, nextType
      )
      if (!canUseNextType) {
        return NextResponse.json({ error: 'Sin permiso para cambiar a este tipo de evento' }, { status: 403 })
      }
    }

    const update: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(body)) {
      if (!EVENT_UPDATE_FIELDS.has(key)) continue
      if (key === 'plan_items') update[key] = normalizePlanItems(value)
      else if (key === 'recurrence_rule') update[key] = normalizeRecurrenceRule(value)
      else update[key] = value
    }

    if ('starts_at' in update) {
      const normalizedStartsAt = normalizeDateTime(update.starts_at, body.starts_at_offset_minutes)
      if (!normalizedStartsAt) return NextResponse.json({ error: 'Fecha de inicio inválida' }, { status: 400 })
      update.starts_at = normalizedStartsAt
    }
    if ('ends_at' in update) {
      const normalizedEndsAt = normalizeDateTime(update.ends_at, body.ends_at_offset_minutes)
      if (update.ends_at && !normalizedEndsAt) return NextResponse.json({ error: 'Fecha de fin inválida' }, { status: 400 })
      update.ends_at = normalizedEndsAt
    }
    const compareStartsAt = typeof update.starts_at === 'string' ? update.starts_at : existing.starts_at as string
    const compareEndsAt = typeof update.ends_at === 'string' ? update.ends_at : existing.ends_at as string | null
    if (compareEndsAt) {
      if (new Date(compareEndsAt).getTime() < new Date(compareStartsAt).getTime()) {
        return NextResponse.json({ error: 'La fecha de fin no puede ser anterior al inicio' }, { status: 400 })
      }
    }

    if (typeof update.title === 'string') update.title = update.title.trim()
    if (existing.type === 'partido' && update.availability_via_link === true && !existing.match_group_id) {
      update.match_group_id = crypto.randomUUID()
    }
    if ('description' in update) update.description = cleanText(update.description)
    if ('location' in update) update.location = cleanText(update.location)
    if ('meeting_point' in update) update.meeting_point = cleanText(update.meeting_point)
    if ('instructions' in update) update.instructions = cleanText(update.instructions)
    if ('share_message' in update) update.share_message = cleanText(update.share_message)
    if ('opponent' in update) update.opponent = cleanText(update.opponent)
    if ('competition' in update) update.competition = cleanText(update.competition)
    if ('venue_address' in update) update.venue_address = cleanText(update.venue_address)
    const supportsOperationalLinks = await canUseOperationalLinks(supabase, user.id, existing.club_id as string)
    if (supportsOperationalLinks) {
      if ('program_event_id' in update) update.program_event_id = normalizeUuid(update.program_event_id)
      if ('program_id' in update) update.program_id = normalizeUuid(update.program_id)
    } else {
      delete update.program_event_id
      delete update.program_id
    }

    let routineAssignments: RoutineAssignmentInput[] | null = null
    if ('routine_assignments' in body || 'linked_routine_id' in body || !supportsRoutineLink(nextType)) {
      const routineAssignmentPayload = body.routine_assignments ?? (
        body.linked_routine_id
          ? [{ routine_id: body.linked_routine_id, audience: 'all', position_group_id: null }]
          : []
      )
      const validated = await validateRoutineAssignments(
        supabase,
        existing.club_id as string,
        nextType,
        routineAssignmentPayload,
      )
      if (validated.error) {
        return NextResponse.json({ error: validated.error }, { status: 400 })
      }
      routineAssignments = validated.rows
      update.linked_routine_id = validated.rows.find((row) => row.audience === 'all')?.routine_id ?? null
    }

    const { data: event, error } = await supabase
      .from('club_events').update(update).eq('id', eventId).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    if (routineAssignments) {
      const { error: assignmentsError } = await replaceEventRoutineAssignments(
        supabase,
        eventId,
        routineAssignments,
      )
      if (assignmentsError) {
        console.error('[club/events PATCH] routine assignments:', assignmentsError)
        return NextResponse.json(
          { error: 'No pudimos actualizar las rutinas por grupo.' },
          { status: 500 },
        )
      }
    }

    const syncError = await syncMatchAvailability(supabase, eventId)
    if (syncError) return NextResponse.json({ error: syncError.message }, { status: 500 })

    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[club/events PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── DELETE ───────────────────────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: existing } = await supabase
      .from('club_events').select('club_id, type').eq('id', eventId).maybeSingle()
    if (!existing) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const hasPermission = await checkStaffPermission(
      supabase, user.id, existing.club_id as string, existing.type as string
    )
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para eliminar este evento' }, { status: 403 })
    }

    const { error } = await supabase.from('club_events').delete().eq('id', eventId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[club/events DELETE]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
