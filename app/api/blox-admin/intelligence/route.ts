/**
 * GET /api/blox-admin/intelligence?club_id=...
 *
 * Laboratorio de inteligencia para superadmin. Lee datos operativos del club,
 * deriva señales determinísticas y devuelve recomendaciones explicables.
 * No persiste señales ni modifica planificaciones, estados o disponibilidad.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { buildDecisionCases } from '@/lib/intelligence/signal-rules'
import type {
  IntelligenceAvailability,
  IntelligenceCheckin,
  IntelligencePlayer,
} from '@/lib/intelligence/signal-rules'
import type { IntelligenceSnapshot } from '@/lib/intelligence/types'

export const runtime = 'nodejs'

const WINDOW_DAYS = 42
const RECENT_PULSE_DAYS = 7
const UPCOMING_DAYS = 7
const PAGE_SIZE = 1_000
const MAX_CHECKINS = 10_000

type ClubRow = { id: string; name: string; slug: string }
type PlayerRow = {
  id: string
  full_name: string
  player_status: string
  current_squad_id: string
  updated_at: string
}
type SquadRow = { id: string; name: string }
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
type EventRow = {
  id: string
  title: string
  type: string
  starts_at: string
}
type AvailabilityRow = {
  id: string
  event_id: string
  player_id: string
  availability_declared: string | null
  availability_declared_at: string | null
  availability_note: string | null
}

function getAdmin(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function verifySuperadmin(req: NextRequest, supabase: SupabaseClient) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null

  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', user.id)
    .maybeSingle()

  return trainer?.is_superadmin === true ? user : null
}

async function loadPlayers(supabase: SupabaseClient, clubId: string): Promise<PlayerRow[]> {
  const rows: PlayerRow[] = []

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('players')
      .select('id, full_name, player_status, current_squad_id, updated_at')
      .eq('club_id', clubId)
      .order('full_name', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error
    const page = (data ?? []) as PlayerRow[]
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

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const user = await verifySuperadmin(req, supabase)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')?.trim()
    if (!clubId) {
      return NextResponse.json({ error: 'Elegí un club para generar el Brief.' }, { status: 400 })
    }

    const { data: club, error: clubError } = await supabase
      .from('clubs')
      .select('id, name, slug')
      .eq('id', clubId)
      .maybeSingle()

    if (clubError) throw clubError
    if (!club) return NextResponse.json({ error: 'Club no encontrado.' }, { status: 404 })

    const now = new Date()
    const windowFrom = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1_000)
    const upcomingTo = new Date(now.getTime() + UPCOMING_DAYS * 24 * 60 * 60 * 1_000)

    const [playerRows, squadsRes, checkinsResult, eventsRes] = await Promise.all([
      loadPlayers(supabase, clubId),
      supabase
        .from('squads')
        .select('id, name')
        .eq('club_id', clubId),
      loadCheckins(supabase, clubId, windowFrom.toISOString()),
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
          eventStartsAt: event.starts_at,
          declared: row.availability_declared,
          note: row.availability_note,
          declaredAt: row.availability_declared_at,
        }
      })

    const cases = buildDecisionCases({ players, checkins, availability })

    // Veredictos que esta persona ya dejó, para no volver a preguntar lo mismo.
    // Si la migración todavía no se corrió, el Brief funciona igual sin ellos.
    const { data: feedbackRows, error: feedbackError } = await supabase
      .from('intelligence_case_feedback')
      .select('player_id, signature, verdict')
      .eq('club_id', clubId)
      .eq('author_id', user.id)

    if (feedbackError && feedbackError.code !== '42P01') throw feedbackError

    const verdicts = new Map(
      ((feedbackRows ?? []) as { player_id: string; signature: string; verdict: string }[])
        .map((row) => [`${row.player_id}:${row.signature}`, row.verdict as 'util' | 'ruido']),
    )

    for (const item of cases) {
      item.verdict = verdicts.get(`${item.athlete.id}:${item.signature}`) ?? null
    }

    const recentPulseFrom = now.getTime() - RECENT_PULSE_DAYS * 24 * 60 * 60 * 1_000
    const athletesWithRecentPulse = new Set(
      checkins
        .filter((row) => new Date(row.respondedAt).getTime() >= recentPulseFrom)
        .map((row) => row.playerId),
    ).size

    const snapshot: IntelligenceSnapshot = {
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
      limitations: [
        'Las reglas v0 observan estado del plantel, Pulse y disponibilidad de los próximos eventos.',
        'Las recomendaciones son apoyo para revisar contexto: no diagnostican ni predicen lesiones.',
        'Todavía no se incluyen wellness preentreno, datos clínicos ni wearables.',
      ],
      truncated: checkinsResult.truncated,
    }

    return NextResponse.json({ snapshot })
  } catch (error) {
    console.error('[blox-admin/intelligence GET]', error)
    return NextResponse.json({ error: 'No pudimos generar el Brief del club.' }, { status: 500 })
  }
}
