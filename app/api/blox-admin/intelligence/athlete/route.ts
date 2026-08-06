/**
 * GET /api/blox-admin/intelligence/athlete?player_id=...&cursor=<iso>
 *
 * Todo el contexto de una persona, paginado por cursor. Solo superadmin.
 *
 * Nunca devuelve el historial completo: trae una página por vez y deja un
 * cursor. Con 1.000 registros, bajar todo junto rompe la pantalla y el
 * teléfono del coach.
 *
 * Lectura pura. No modifica estados, planificaciones ni disponibilidad.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type {
  AthleteTimelinePayload,
  DecisionEntry,
  TimelineEntry,
} from '@/lib/intelligence/athlete-timeline'

export const runtime = 'nodejs'

const PAGE_SIZE   = 40
const WEEK_DAYS   = 7
const STATUS_LABELS: Record<string, string> = {
  disponible:             'Disponible',
  disponible_restriccion: 'Disponible con restricción',
  lesionado:              'Lesionado',
  recuperacion:           'En recuperación',
  suspendido:             'Suspendido',
  ausente:                'Ausente',
  no_seleccionado:        'No seleccionado',
}
const AVAILABILITY_LABELS: Record<string, string> = {
  disponible:             'Voy',
  disponible_restriccion: 'Voy, con una restricción',
  lesionado:              'Lesionado',
  recuperacion:           'En recuperación',
  suspendido:             'Suspendido',
  ausente:                'Ausente',
  no_disponible:          'No voy',
  duda:                   'Duda',
}
const NEGATIVE_AVAILABILITY = new Set(['lesionado', 'no_disponible'])
const CAUTION_AVAILABILITY  = new Set(['duda', 'recuperacion', 'suspendido', 'ausente', 'disponible_restriccion'])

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

/** Filtro de cursor: solo lo anterior a la página que ya se mostró. */
function before<T>(query: T, column: string, cursor: string | null): T {
  if (!cursor) return query
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (query as any).lt(column, cursor) as T
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const user = await verifySuperadmin(req, supabase)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const playerId = req.nextUrl.searchParams.get('player_id')?.trim()
    const cursor   = req.nextUrl.searchParams.get('cursor')?.trim() || null
    if (!playerId) return NextResponse.json({ error: 'Falta el atleta.' }, { status: 400 })

    const { data: player, error: playerError } = await supabase
      .from('players')
      .select('id, full_name, player_status, club_id, current_squad_id, client_id, updated_at')
      .eq('id', playerId)
      .maybeSingle()

    if (playerError) throw playerError
    if (!player) return NextResponse.json({ error: 'Atleta no encontrado.' }, { status: 404 })

    const now = new Date()

    // ── Fuentes del historial ─────────────────────────────────────────────
    // Se pide una página de cada una y se mezclan: el orden real sale del
    // merge, no de una sola tabla.
    const [checkinsRes, callUpsRes, sessionsRes, squadRes, feedbackRes] = await Promise.all([
      before(
        supabase
          .from('event_checkins')
          .select('id, last_event_id, rpe, feeling, note, responded_at')
          .eq('player_id', playerId)
          .eq('status', 'responded')
          .order('responded_at', { ascending: false })
          .limit(PAGE_SIZE + 1),
        'responded_at', cursor,
      ),
      before(
        supabase
          .from('event_call_ups')
          .select('id, event_id, availability_declared, availability_declared_at, availability_note, call_up_status, status, responded_at')
          .eq('player_id', playerId)
          .not('availability_declared_at', 'is', null)
          .order('availability_declared_at', { ascending: false })
          .limit(PAGE_SIZE + 1),
        'availability_declared_at', cursor,
      ),
      player.client_id
        ? before(
            supabase
              .from('session_logs')
              .select('id, logged_at, rpe, duration_minutes, comments')
              .eq('client_id', player.client_id)
              .order('logged_at', { ascending: false })
              .limit(PAGE_SIZE + 1),
            'logged_at', cursor,
          )
        : Promise.resolve({ data: [], error: null }),
      supabase.from('squads').select('name').eq('id', player.current_squad_id).maybeSingle(),
      supabase
        .from('intelligence_case_feedback')
        .select('id, verdict, headline, created_at, author_id')
        .eq('player_id', playerId)
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    if (checkinsRes.error) throw checkinsRes.error
    if (callUpsRes.error) throw callUpsRes.error
    if (sessionsRes.error) throw sessionsRes.error

    const checkins = (checkinsRes.data ?? []) as { id: string; last_event_id: string; rpe: number | null; feeling: number | null; note: string | null; responded_at: string }[]
    const callUps  = (callUpsRes.data ?? []) as { id: string; event_id: string; availability_declared: string | null; availability_declared_at: string; availability_note: string | null; call_up_status: string | null; status: string | null; responded_at: string | null }[]
    const sessions = (sessionsRes.data ?? []) as { id: string; logged_at: string; rpe: number | null; duration_minutes: number | null; comments: string | null }[]

    // Títulos de los eventos citados + el próximo evento del plantel.
    const eventIds = [...new Set([...checkins.map((r) => r.last_event_id), ...callUps.map((r) => r.event_id)])]
    const [eventsRes, nextEventRes] = await Promise.all([
      eventIds.length > 0
        ? supabase.from('club_events').select('id, title, type, starts_at').in('id', eventIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from('club_events')
        .select('id, title, type, starts_at')
        .eq('club_id', player.club_id)
        .eq('squad_id', player.current_squad_id)
        .gte('starts_at', now.toISOString())
        .order('starts_at', { ascending: true })
        .limit(1),
    ])

    const events = new Map(
      ((eventsRes.data ?? []) as { id: string; title: string; type: string; starts_at: string }[])
        .map((row) => [row.id, row]),
    )

    // ── Merge ─────────────────────────────────────────────────────────────
    const entries: TimelineEntry[] = []

    for (const row of checkins) {
      const metrics = [
        row.rpe != null ? `RPE ${row.rpe}/10` : null,
        row.feeling != null ? `sensación ${row.feeling}/5` : null,
      ].filter(Boolean).join(' · ')

      entries.push({
        id: `pulse:${row.id}`,
        kind: 'pulse',
        title: events.get(row.last_event_id)?.title ?? 'Pulse post-evento',
        detail: [metrics || null, row.note?.trim() || null].filter(Boolean).join(' — ') || null,
        observedAt: row.responded_at,
        tone: (row.feeling ?? 5) <= 2 || (row.rpe ?? 0) >= 9 ? 'atencion' : 'neutral',
        rpe: row.rpe,
        feeling: row.feeling,
        durationMinutes: null,
      })
    }

    for (const row of callUps) {
      const declared = row.availability_declared ?? ''
      entries.push({
        id: `availability:${row.id}`,
        kind: 'disponibilidad',
        title: `${events.get(row.event_id)?.title ?? 'Evento'}: ${AVAILABILITY_LABELS[declared] ?? declared}`,
        detail: row.availability_note,
        observedAt: row.availability_declared_at,
        tone: NEGATIVE_AVAILABILITY.has(declared) ? 'alerta'
          : CAUTION_AVAILABILITY.has(declared) ? 'atencion'
          : 'positivo',
        rpe: null,
        feeling: null,
        durationMinutes: null,
      })

      if (row.status && row.responded_at) {
        entries.push({
          id: `callup:${row.id}`,
          kind: 'convocatoria',
          title: `${events.get(row.event_id)?.title ?? 'Evento'}: ${row.status === 'confirmado' ? 'confirmó la convocatoria' : 'rechazó la convocatoria'}`,
          detail: null,
          observedAt: row.responded_at,
          tone: row.status === 'confirmado' ? 'positivo' : 'atencion',
          rpe: null,
          feeling: null,
          durationMinutes: null,
        })
      }
    }

    for (const row of sessions) {
      const metrics = [
        row.rpe != null ? `RPE ${row.rpe}/10` : null,
        row.duration_minutes != null ? `${row.duration_minutes} min` : null,
      ].filter(Boolean).join(' · ')

      entries.push({
        id: `sesion:${row.id}`,
        kind: 'sesion',
        title: 'Cerró una sesión de rutina',
        detail: [metrics || null, row.comments?.trim() || null].filter(Boolean).join(' — ') || null,
        observedAt: row.logged_at,
        tone: (row.rpe ?? 0) >= 9 ? 'atencion' : 'neutral',
        rpe: row.rpe,
        feeling: null,
        durationMinutes: row.duration_minutes,
      })
    }

    entries.sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime())
    const page = entries.slice(0, PAGE_SIZE)
    // Solo hay más si alguna fuente llenó su página: si no, llegamos al fondo.
    const hasMore = entries.length > PAGE_SIZE
    const nextCursor = hasMore ? page[page.length - 1]?.observedAt ?? null : null

    // ── Decisiones ────────────────────────────────────────────────────────
    // Hoy la única decisión persistida es el veredicto del staff sobre un
    // caso. Los otros eslabones (acción, resultado) se suman cuando existan.
    const decisions: DecisionEntry[] = feedbackRes.error
      ? []
      : ((feedbackRes.data ?? []) as { id: string; verdict: string; headline: string; created_at: string }[])
          .map((row) => ({
            id: `verdict:${row.id}`,
            at: row.created_at,
            signal: row.headline,
            decision: row.verdict === 'util' ? 'El staff lo marcó como útil' : 'El staff lo marcó como ruido',
            author: null,
            tone: row.verdict === 'util' ? 'positivo' : 'neutral',
          }))

    // ── Resumen ───────────────────────────────────────────────────────────
    const weekFrom = now.getTime() - WEEK_DAYS * 24 * 60 * 60 * 1_000
    const weekEntries = page.filter((e) =>
      new Date(e.observedAt).getTime() >= weekFrom && (e.kind === 'sesion' || e.kind === 'pulse'),
    )
    const weekRpes = weekEntries.map((e) => e.rpe).filter((v): v is number => v != null)
    const weekUnits = weekEntries.reduce(
      (total, e) => total + (e.rpe != null && e.durationMinutes != null ? e.rpe * e.durationMinutes : 0),
      0,
    )
    const lastPulseRow = checkins[0]

    const payload: AthleteTimelinePayload = {
      athlete: {
        id: player.id,
        name: player.full_name?.trim() || 'Atleta',
        squadName: (squadRes.data as { name: string } | null)?.name ?? null,
        status: player.player_status,
      },
      summary: {
        status: player.player_status,
        statusLabel: STATUS_LABELS[player.player_status] ?? player.player_status,
        lastPulse: lastPulseRow
          ? {
              rpe: lastPulseRow.rpe,
              feeling: lastPulseRow.feeling,
              at: lastPulseRow.responded_at,
              eventTitle: events.get(lastPulseRow.last_event_id)?.title ?? null,
            }
          : null,
        week: {
          sessions: weekEntries.length,
          avgRpe: weekRpes.length > 0
            ? Math.round((weekRpes.reduce((a, b) => a + b, 0) / weekRpes.length) * 10) / 10
            : null,
          units: weekUnits > 0 ? Math.round(weekUnits) : null,
        },
        nextEvent: (nextEventRes.data ?? [])[0]
          ? {
              title: (nextEventRes.data as { title: string }[])[0]!.title,
              startsAt: (nextEventRes.data as { starts_at: string }[])[0]!.starts_at,
              type: (nextEventRes.data as { type: string }[])[0]!.type,
            }
          : null,
        openSignals: page.filter((e) => e.tone === 'alerta' || e.tone === 'atencion').length,
      },
      decisions,
      entries: page,
      nextCursor,
    }

    return NextResponse.json({ payload })
  } catch (error) {
    console.error('[blox-admin/intelligence/athlete GET]', error)
    return NextResponse.json({ error: 'No pudimos cargar la ficha del atleta.' }, { status: 500 })
  }
}
