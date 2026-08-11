/**
 * Carga de señales de un club → `IntelligenceSnapshot`.
 *
 * Vive acá y no dentro de un route handler porque hay tres consumidores de las
 * MISMAS queries: el laboratorio de superadmin (`/api/blox-admin/intelligence`),
 * el panel del club (`/api/club/intelligence`) y —cuando exista— el cron que
 * manda el brief. Duplicar la paginación en cada uno garantiza que se
 * desincronicen: alcanza con que uno sume una columna y los otros no.
 *
 * No persiste nada ni modifica planificaciones, estados o disponibilidad.
 * Lo único que escribe en el resultado además de las reglas es el veredicto ya
 * emitido por quien está mirando.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { buildDecisionCases } from '@/lib/intelligence/signal-rules'
import type {
  IntelligenceAvailability,
  IntelligenceCheckin,
  IntelligencePlayer,
} from '@/lib/intelligence/signal-rules'
import { TREND_WINDOW_DAYS, buildTrends } from '@/lib/intelligence/trends'
import type { IntelligenceSnapshot, IntelligenceVerdict } from '@/lib/intelligence/types'

/** Ventana hacia atrás de check-ins que se considera. */
export const WINDOW_DAYS = 42
/** Cuántos días cuentan para decir que un atleta "respondió hace poco". */
export const RECENT_PULSE_DAYS = 7
/** Cuántos días hacia adelante se miran para la disponibilidad declarada. */
export const UPCOMING_DAYS = 7

const PAGE_SIZE = 1_000
const MAX_CHECKINS = 10_000

type ClubRow = { id: string; name: string; slug: string }
type SquadRow = { id: string; name: string }

type PlayerRow = {
  id: string
  full_name: string
  player_status: string
  current_squad_id: string
  updated_at: string
  /** Vínculo con `clients`, que es de donde cuelgan las sesiones de rutina. */
  client_id: string | null
  federation_expiry?: string | null
  player_status_since?: string | null
}

type SessionLogRow = {
  client_id: string
  rpe: number | null
  duration_minutes: number | null
  logged_at: string
}

type CheckinRow = {
  id: string
  player_id: string
  last_event_id: string
  event_type: string
  rpe: number | null
  feeling: number | null
  note: string | null
  responded_at: string
}

type EventRow = { id: string; title: string; type: string; starts_at: string }

type AvailabilityRow = {
  id: string
  event_id: string
  player_id: string
  availability_declared: string | null
  availability_declared_at: string | null
  availability_note: string | null
}

/** Columna que todavía no existe en el esquema desplegado (mismo criterio que
 *  `lib/club/notas-server.ts`): la feature degrada en vez de romper. */
function isMissingColumn(error: { code?: string } | null): boolean {
  return error?.code === '42703'
}

const PLAYER_COLUMNS_BASE = 'id, full_name, player_status, current_squad_id, updated_at, client_id'
// `player_status_since` no existe todavía; se pide igual y se cae al base si el
// esquema no la tiene. Sin ella, la regla de baja prolongada degrada sola.
const PLAYER_COLUMNS_FULL = `${PLAYER_COLUMNS_BASE}, federation_expiry, player_status_since`

async function loadPlayers(supabase: SupabaseClient, clubId: string): Promise<PlayerRow[]> {
  const fetchPage = (columns: string, from: number) =>
    supabase
      .from('players')
      .select(columns)
      .eq('club_id', clubId)
      .order('full_name', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

  // Una sonda a la primera página decide el set de columnas para todas.
  let columns = PLAYER_COLUMNS_FULL
  const probe = await fetchPage(columns, 0)
  if (probe.error && isMissingColumn(probe.error)) {
    columns = PLAYER_COLUMNS_BASE
  } else if (probe.error) {
    throw probe.error
  }

  const rows: PlayerRow[] = []
  const first = columns === PLAYER_COLUMNS_FULL ? (probe.data ?? []) as unknown as PlayerRow[] : null

  if (first) {
    rows.push(...first)
    if (first.length < PAGE_SIZE) return rows
  }

  for (let from = first ? PAGE_SIZE : 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(columns, from)
    if (error) throw error
    const page = (data ?? []) as unknown as PlayerRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

async function loadCheckins(
  supabase: SupabaseClient,
  clubId: string,
  fromIso: string,
): Promise<{ rows: CheckinRow[]; truncated: boolean }> {
  const rows: CheckinRow[] = []

  for (let from = 0; from < MAX_CHECKINS; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('event_checkins')
      .select('id, player_id, last_event_id, event_type, rpe, feeling, note, responded_at')
      .eq('club_id', clubId)
      .eq('status', 'responded')
      .gte('responded_at', fromIso)
      .order('responded_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error
    const page = (data ?? []) as CheckinRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return { rows, truncated: false }
  }

  return { rows, truncated: true }
}

async function loadAvailability(
  supabase: SupabaseClient,
  eventIds: string[],
): Promise<AvailabilityRow[]> {
  if (eventIds.length === 0) return []

  const rows: AvailabilityRow[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('event_call_ups')
      .select('id, event_id, player_id, availability_declared, availability_declared_at, availability_note')
      .in('event_id', eventIds)
      .not('availability_declared', 'is', null)
      .order('availability_declared_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error
    const page = (data ?? []) as AvailabilityRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

/**
 * Sesiones de rutina del plantel, para la carga semanal (sRPE).
 *
 * Van por `clients` y no por `players`: la rutina se registra en la app del
 * atleta, que es donde vive la DURACIÓN real. El calendario dice cuánto se
 * planificó; la sesión dice cuánto entrenó de verdad, y la carga se calcula
 * sobre lo segundo.
 */
async function loadSessionLogs(
  supabase: SupabaseClient,
  clientIds: string[],
  fromIso: string,
): Promise<SessionLogRow[]> {
  if (clientIds.length === 0) return []

  const rows: SessionLogRow[] = []
  for (let from = 0; from < MAX_CHECKINS; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('session_logs')
      .select('client_id, rpe, duration_minutes, logged_at')
      .in('client_id', clientIds)
      .gte('logged_at', fromIso)
      .not('rpe', 'is', null)
      .order('logged_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)

    // La carga es un extra de la franja de tendencia: si falla, el resto del
    // snapshot tiene que salir igual.
    if (error) return rows

    const page = (data ?? []) as SessionLogRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }

  return rows
}

export class ClubNotFoundError extends Error {
  constructor() {
    super('Club no encontrado.')
    this.name = 'ClubNotFoundError'
  }
}

/**
 * Arma el snapshot completo de un club.
 *
 * @param authorId Si viene, se hidratan los veredictos que ESA persona dejó.
 *                 Sin él, todos los casos salen sin veredicto.
 */
export async function loadClubSignals(
  supabase: SupabaseClient,
  clubId: string,
  options: { authorId?: string | null } = {},
): Promise<IntelligenceSnapshot> {
  const { data: club, error: clubError } = await supabase
    .from('clubs')
    .select('id, name, slug')
    .eq('id', clubId)
    .maybeSingle()

  if (clubError) throw clubError
  if (!club) throw new ClubNotFoundError()

  const now = new Date()
  const windowFrom = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1_000)
  // La franja de tendencia llega hasta un año atrás para poder ofrecer la
  // vista anual; las SEÑALES siguen mirando solo la ventana corta, porque un
  // caso de hace ocho meses no requiere atención hoy.
  const trendFrom = new Date(now.getTime() - TREND_WINDOW_DAYS * 24 * 60 * 60 * 1_000)
  const upcomingTo = new Date(now.getTime() + UPCOMING_DAYS * 24 * 60 * 60 * 1_000)

  const [playerRows, squadsRes, checkinsResult, eventsRes] = await Promise.all([
    loadPlayers(supabase, clubId),
    supabase.from('squads').select('id, name').eq('club_id', clubId),
    loadCheckins(supabase, clubId, trendFrom.toISOString()),
    supabase
      .from('club_events')
      .select('id, title, type, starts_at')
      .eq('club_id', clubId)
      .gte('starts_at', windowFrom.toISOString())
      .lte('starts_at', upcomingTo.toISOString())
      .order('starts_at', { ascending: false })
      .limit(1_000),
  ])

  if (squadsRes.error) throw squadsRes.error
  if (eventsRes.error) throw eventsRes.error

  const squadRows = (squadsRes.data ?? []) as SquadRow[]
  const eventRows = (eventsRes.data ?? []) as EventRow[]
  const squadNames = new Map(squadRows.map((row) => [row.id, row.name]))
  const events = new Map(eventRows.map((row) => [row.id, row]))
  const upcomingEvents = eventRows.filter((row) => new Date(row.starts_at).getTime() >= now.getTime())
  const availabilityRows = await loadAvailability(supabase, upcomingEvents.map((row) => row.id))

  const players: IntelligencePlayer[] = playerRows.map((row) => ({
    id: row.id,
    fullName: row.full_name?.trim() || 'Atleta',
    playerStatus: row.player_status,
    squadName: squadNames.get(row.current_squad_id) ?? null,
    updatedAt: row.updated_at,
    federationExpiry: row.federation_expiry ?? null,
    statusSince: row.player_status_since ?? null,
  }))

  const checkins: IntelligenceCheckin[] = checkinsResult.rows.map((row) => ({
    id: row.id,
    playerId: row.player_id,
    eventId: row.last_event_id,
    eventTitle: events.get(row.last_event_id)?.title ?? null,
    eventType: row.event_type,
    rpe: row.rpe,
    feeling: row.feeling,
    note: row.note,
    respondedAt: row.responded_at,
  }))

  const availability: IntelligenceAvailability[] = availabilityRows
    .filter((row): row is AvailabilityRow & { availability_declared: string; availability_declared_at: string } => (
      !!row.availability_declared && !!row.availability_declared_at && events.has(row.event_id)
    ))
    .map((row) => {
      const event = events.get(row.event_id)!
      return {
        id: row.id,
        playerId: row.player_id,
        eventId: row.event_id,
        eventTitle: event.title,
        eventType: event.type,
        eventStartsAt: event.starts_at,
        declared: row.availability_declared,
        note: row.availability_note,
        declaredAt: row.availability_declared_at,
      }
    })

  // Las señales solo miran la ventana corta: un caso de hace ocho meses no
  // requiere atención hoy.
  const cases = buildDecisionCases({
    players,
    checkins: checkins.filter((row) =>
      new Date(row.respondedAt).getTime() >= windowFrom.getTime()),
    availability,
    now: now.getTime(),
  })

  // Carga: sale de las sesiones de rutina, no del Pulse (el Pulse no captura
  // duración). Se mapea de client_id a player_id para que la serie hable del
  // mismo plantel.
  const clientIds = playerRows.map((r) => r.client_id).filter((v): v is string => !!v)
  const playerOfClient = new Map(
    playerRows.filter((r) => r.client_id).map((r) => [r.client_id!, r.id]),
  )
  const sessionRows = await loadSessionLogs(supabase, clientIds, trendFrom.toISOString())

  if (options.authorId) {
    await hydrateVerdicts(supabase, clubId, options.authorId, cases)
  }

  const recentPulseFrom = now.getTime() - RECENT_PULSE_DAYS * 24 * 60 * 60 * 1_000
  const athletesWithRecentPulse = new Set(
    checkins
      .filter((row) => new Date(row.respondedAt).getTime() >= recentPulseFrom)
      .map((row) => row.playerId),
  ).size

  return {
    club: club as ClubRow,
    generatedAt: now.toISOString(),
    windowDays: WINDOW_DAYS,
    metrics: {
      totalAthletes: players.length,
      athletesWithRecentPulse,
      pulseCoveragePercent: players.length > 0
        ? Math.round((athletesWithRecentPulse / players.length) * 100)
        : 0,
      athletesRequiringAttention: cases.length,
      highPriorityCases: cases.filter((item) => item.priority === 'alta').length,
      signalsDetected: cases.reduce((total, item) => total + item.signals.length, 0),
    },
    cases,
    trends: buildTrends({
      checkins: [
        ...checkins.map((row) => ({
          playerId: row.playerId,
          rpe: row.rpe,
          feeling: row.feeling,
          units: null,
          respondedAt: row.respondedAt,
        })),
        // Las sesiones de rutina solo aportan carga: su RPE ya se cuenta en el
        // Pulse cuando el evento existe, y mezclarlos duplicaría el esfuerzo.
        ...sessionRows
          .filter((row) => row.rpe != null && (row.duration_minutes ?? 0) > 0)
          .map((row) => ({
            playerId: playerOfClient.get(row.client_id) ?? row.client_id,
            rpe: null,
            feeling: null,
            units: row.rpe! * row.duration_minutes!,
            respondedAt: row.logged_at,
          })),
      ],
      totalAthletes: players.length,
    }),
    limitations: [
      'Las reglas observan estado del plantel, Pulse, disponibilidad de los próximos eventos y ficha federativa.',
      'Las recomendaciones son apoyo para revisar contexto: no diagnostican ni predicen lesiones.',
      ...(players.some((p) => p.statusSince) ? [] : [
        'Todavía no se registra desde cuándo rige cada estado del plantel, así que no se puede avisar cuando una baja se extiende.',
      ]),
      'Todavía no se incluyen wellness preentreno, datos clínicos ni wearables.',
    ],
    truncated: checkinsResult.truncated,
  }
}

/**
 * Pega los veredictos que esta persona ya dejó, para no volver a preguntarle lo
 * mismo. Si la migración todavía no se corrió, el snapshot sale igual sin ellos.
 *
 * Se prueba primero la firma exacta y después la de compatibilidad: agregar
 * reglas mueve la firma y, sin este fallback, cada release borraría en silencio
 * el aprendizaje acumulado.
 */
async function hydrateVerdicts(
  supabase: SupabaseClient,
  clubId: string,
  authorId: string,
  cases: IntelligenceSnapshot['cases'],
): Promise<void> {
  const { data, error } = await supabase
    .from('intelligence_case_feedback')
    .select('player_id, signature, verdict')
    .eq('club_id', clubId)
    .eq('author_id', authorId)

  if (error && error.code !== '42P01') throw error

  const verdicts = new Map(
    ((data ?? []) as { player_id: string; signature: string; verdict: string }[])
      .map((row) => [`${row.player_id}:${row.signature}`, row.verdict as IntelligenceVerdict]),
  )

  for (const item of cases) {
    const exact = verdicts.get(`${item.athlete.id}:${item.signature}`)
    if (exact) {
      item.verdict = exact
      item.verdictStale = false
      continue
    }

    const legacy = item.legacySignature
      ? verdicts.get(`${item.athlete.id}:${item.legacySignature}`)
      : undefined

    item.verdict = legacy ?? null
    item.verdictStale = !!legacy
  }
}
