/**
 * GET /api/club/comentarios?club_id=xxx
 *
 * Feed de comentarios que dejaron los atletas del plantel, para el dashboard
 * del cuerpo técnico. Unifica las dos fuentes donde el atleta escribe texto:
 *
 *   1. session_logs.comments → al cerrar una sesión de rutina.
 *   2. event_checkins.note   → el Pulse después de un evento del calendario
 *                              (trae además `feeling`, el bienestar declarado).
 *
 * Hasta ahora esto solo se veía entrando al perfil de cada jugador. Devuelve
 * también player_id, player_status y whatsapp para que el coach pueda accionar
 * sobre el comentario sin salir del dashboard.
 *
 * Gate: miembro del club (staff) o superadmin. Usa service_role porque los
 * session_logs pertenecen por RLS al coach dueño, no al club — mismo criterio
 * que /api/club/activity y /api/club/player-profile.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  COMMENTS_MAX_ITEMS,
  COMMENTS_WINDOW_DAYS,
  normalizeComment,
  sortByRecent,
  type AthleteComment,
} from '@/lib/feedback/athlete-comments'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

type PlayerRow = {
  id: string
  client_id: string | null
  full_name: string | null
  player_status: string | null
  whatsapp: string | null
}

type ClientRow = {
  id: string
  avatar_url: string | null
  whatsapp: string | null
}

type ClubEventRef = { title: string | null }

function eventTitle(value: ClubEventRef | ClubEventRef[] | null): string | null {
  if (Array.isArray(value)) return value[0]?.title ?? null
  return value?.title ?? null
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { data: { user } } = await supabase.auth.getUser(token)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')
    if (!clubId) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 })

    // ── Gate: superadmin o miembro del club ──────────────────────────────────
    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

    if (trainer?.is_superadmin !== true) {
      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('id')
        .eq('user_id', user.id)
        .eq('workspace_type', 'club')
        .eq('workspace_id', clubId)
        .maybeSingle()
      if (!membership) return NextResponse.json({ error: 'Sin acceso a este club' }, { status: 403 })
    }

    const sinceIso = new Date(Date.now() - COMMENTS_WINDOW_DAYS * 86_400_000).toISOString()

    // ── Plantel: necesitamos el mapeo player ↔ client en ambas direcciones ────
    const { data: playersData } = await supabase
      .from('players')
      .select('id, client_id, full_name, player_status, whatsapp')
      .eq('club_id', clubId)

    const players = (playersData ?? []) as PlayerRow[]
    if (players.length === 0) return NextResponse.json({ items: [] })

    const byClientId = new Map<string, PlayerRow>()
    const byPlayerId = new Map<string, PlayerRow>()
    for (const p of players) {
      byPlayerId.set(p.id, p)
      if (p.client_id) byClientId.set(p.client_id, p)
    }

    // La foto vive en clients.avatar_url; el jugador la hereda vía client_id.
    const clientIds = Array.from(byClientId.keys())
    const clientById = new Map<string, ClientRow>()
    if (clientIds.length > 0) {
      const { data: clientsData } = await supabase
        .from('clients')
        .select('id, avatar_url, whatsapp')
        .in('id', clientIds)
      for (const c of (clientsData ?? []) as ClientRow[]) clientById.set(c.id, c)
    }

    const items: AthleteComment[] = []

    // ── 1. Comentarios de sesiones de rutina ─────────────────────────────────
    if (clientIds.length > 0) {
      const { data: logs, error } = await supabase
        .from('session_logs')
        .select('id, client_id, logged_at, rpe, duration_minutes, comments')
        .in('client_id', clientIds)
        .not('comments', 'is', null)
        .gte('logged_at', sinceIso)
        .order('logged_at', { ascending: false })
        .limit(40)

      if (error) console.error('[club/comentarios] session_logs error:', error.message)

      type LogRow = {
        id: string
        client_id: string
        logged_at: string
        rpe: number | null
        duration_minutes: number | null
        comments: string | null
      }

      for (const l of (logs ?? []) as LogRow[]) {
        const comment = normalizeComment(l.comments)
        if (!comment) continue
        const player = byClientId.get(l.client_id)
        const client = clientById.get(l.client_id)
        items.push({
          id: `sl-${l.id}`,
          client_id: l.client_id,
          athlete_name: player?.full_name?.trim() || 'Atleta',
          avatar_url: client?.avatar_url ?? null,
          at: l.logged_at,
          comment,
          rpe: l.rpe,
          duration_minutes: l.duration_minutes,
          feeling: null,
          source: 'routine',
          event_title: null,
          player_id: player?.id ?? null,
          player_status: player?.player_status ?? null,
          whatsapp: client?.whatsapp ?? player?.whatsapp ?? null,
        })
      }
    }

    // ── 2. Notas del Pulse tras un evento del calendario ─────────────────────
    {
      const { data: checkins, error } = await supabase
        .from('event_checkins')
        .select('id, player_id, rpe, feeling, note, status, responded_at, club_events(title)')
        .eq('club_id', clubId)
        .eq('status', 'responded')
        .not('note', 'is', null)
        .gte('responded_at', sinceIso)
        .order('responded_at', { ascending: false })
        .limit(40)

      if (error) console.error('[club/comentarios] event_checkins error:', error.message)

      type CheckinRow = {
        id: string
        player_id: string
        rpe: number | null
        feeling: number | null
        note: string | null
        responded_at: string
        club_events: ClubEventRef | ClubEventRef[] | null
      }

      for (const c of (checkins ?? []) as unknown as CheckinRow[]) {
        const comment = normalizeComment(c.note)
        if (!comment) continue
        const player = byPlayerId.get(c.player_id)
        const client = player?.client_id ? clientById.get(player.client_id) : undefined
        items.push({
          id: `ec-${c.id}`,
          client_id: player?.client_id ?? '',
          athlete_name: player?.full_name?.trim() || 'Atleta',
          avatar_url: client?.avatar_url ?? null,
          at: c.responded_at,
          comment,
          rpe: c.rpe,
          duration_minutes: null,
          feeling: c.feeling,
          source: 'calendar',
          event_title: eventTitle(c.club_events),
          player_id: c.player_id,
          player_status: player?.player_status ?? null,
          whatsapp: client?.whatsapp ?? player?.whatsapp ?? null,
        })
      }
    }

    return NextResponse.json({ items: sortByRecent(items).slice(0, COMMENTS_MAX_ITEMS) })
  } catch (err) {
    console.error('[club/comentarios GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
