/**
 * GET /api/club/roster-load?club_id=xxx
 *
 * Devuelve, por jugador del club, el último RPE y las sesiones recientes para
 * que la tabla del plantel pueda mostrar RPE + carga semanal (UA).
 *
 * Por qué existe: `session_logs` tiene RLS scopeada al coach dueño del cliente,
 * así que el browser de un usuario de club recibe CERO filas y la columna
 * quedaba en "—" para TODO el plantel. El perfil del jugador ya resolvía esto
 * server-side con service_role (/api/club/player-profile); la tabla no. Este
 * endpoint hace lo mismo pero para el roster entero, de una.
 *
 * Devuelve las sesiones crudas (no la UA ya sumada) a propósito: la ventana de
 * 7 días se calcula en el browser con `localDateKey`, igual que en el perfil,
 * para que ambos den exactamente el mismo número sin depender del huso del
 * servidor.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getClubAdmin, canReadClub, selectAllPaged } from '@/lib/club/access'

/** Ventana de datos que se manda al browser. Cubre la semana + contexto. */
const WINDOW_DAYS = 30

export type RosterLoadEntry = {
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
}

export type RosterLoadPlayer = {
  last_rpe: number | null
  last_logged_at: string | null
  entries: RosterLoadEntry[]
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getClubAdmin()
    const clubId = req.nextUrl.searchParams.get('club_id')
    if (!clubId) {
      return NextResponse.json({ error: 'club_id requerido' }, { status: 400 })
    }

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    if (!(await canReadClub(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'Sin acceso a este club' }, { status: 403 })
    }

    const { data: playersData, error: playersErr } = await supabase
      .from('players')
      .select('id, client_id')
      .eq('club_id', clubId)

    if (playersErr) {
      console.error('[club/roster-load] players:', playersErr.message)
      return NextResponse.json({ error: 'Error interno' }, { status: 500 })
    }

    const players = (playersData ?? []) as { id: string; client_id: string | null }[]
    if (players.length === 0) return NextResponse.json({ load: {} })

    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString()

    // client_id → player_id (las sesiones de rutina cuelgan del cliente).
    const playerByClient = new Map<string, string>()
    for (const p of players) {
      if (p.client_id) playerByClient.set(p.client_id, p.id)
    }
    const clientIds = [...playerByClient.keys()]
    const playerIds = players.map((p) => p.id)

    // Sesiones de rutina (con duración → sí generan UA) + check-ins de
    // calendario/Pulse (solo RPE, sin duración → UA 0, igual que en el perfil).
    const [sessions, checkins] = await Promise.all([
      clientIds.length === 0 ? Promise.resolve([]) : selectAllPaged<{
        client_id: string
        logged_at: string
        rpe: number | null
        duration_minutes: number | null
      }>((from, to) =>
        supabase
          .from('session_logs')
          .select('client_id, logged_at, rpe, duration_minutes')
          .in('client_id', clientIds)
          .gte('logged_at', since)
          .order('logged_at', { ascending: false })
          .range(from, to),
      ),
      selectAllPaged<{
        player_id: string
        responded_at: string
        rpe: number | null
      }>((from, to) =>
        supabase
          .from('event_checkins')
          .select('player_id, responded_at, rpe')
          .in('player_id', playerIds)
          .eq('status', 'responded')
          .gte('responded_at', since)
          .order('responded_at', { ascending: false })
          .range(from, to),
      ).catch(() => []),
    ])

    const load: Record<string, RosterLoadPlayer> = {}
    const push = (playerId: string, entry: RosterLoadEntry) => {
      const bucket = load[playerId] ?? (load[playerId] = {
        last_rpe: null,
        last_logged_at: null,
        entries: [],
      })
      bucket.entries.push(entry)
    }

    for (const s of sessions) {
      const playerId = playerByClient.get(s.client_id)
      if (!playerId) continue
      push(playerId, {
        logged_at: s.logged_at,
        rpe: s.rpe,
        duration_minutes: s.duration_minutes,
      })
    }

    for (const c of checkins) {
      push(c.player_id, {
        logged_at: c.responded_at,
        rpe: c.rpe,
        duration_minutes: null, // el Pulse no captura duración → no aporta UA
      })
    }

    // El RPE que se muestra es el del entrenamiento más reciente que tenga uno.
    for (const bucket of Object.values(load)) {
      bucket.entries.sort(
        (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime(),
      )
      bucket.last_logged_at = bucket.entries[0]?.logged_at ?? null
      bucket.last_rpe = bucket.entries.find((e) => e.rpe != null)?.rpe ?? null
    }

    return NextResponse.json({ load })
  } catch (err) {
    console.error('[club/roster-load]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
