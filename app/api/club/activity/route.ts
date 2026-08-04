/**
 * GET /api/club/activity?club_id=xxx
 *
 * Feed de actividad reciente del club para la campana de notificaciones del
 * panel de cuerpo técnico. Combina dos fuentes reales (read-only):
 *
 *   1. Respuestas a convocatorias  → event_call_ups con disponibilidad
 *      declarada o confirmación/rechazo del jugador.
 *   2. Actividad de entrenamiento  → session_logs recientes del plantel.
 *
 * No persiste notificaciones ni "leído/no leído": el cliente maneja el badge
 * con un "última vez visto" en localStorage. Así no hace falta migración.
 *
 * Gate: solo miembros del club (staff) o superadmin. Usa service_role para
 * leer los session_logs del plantel (que por RLS pertenecen al coach dueño),
 * igual que /api/club/player-profile.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const WINDOW_DAYS = 14
const MAX_ITEMS = 20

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

export type ClubActivityItem = {
  id: string
  kind: 'callup_response' | 'training'
  at: string
  player_name: string
  // callup_response
  event_title?: string
  event_type?: string
  response?: 'disponible' | 'no_disponible' | 'duda' | 'confirmado' | 'rechazado'
  availability_note?: string | null
  // training
  rpe?: number | null
  /**
   * Lo que el atleta escribió al cerrar la sesión o en el Pulse del evento.
   * Antes no se consultaba, así que la campana solo podía decir "registró un
   * entrenamiento" sin poder mostrar nunca lo que había escrito.
   */
  comment?: string | null
  /** Bienestar declarado (1–5). Solo lo trae el Pulse del calendario. */
  feeling?: number | null
  event_source?: 'routine' | 'calendar'
}

export async function GET(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')
    if (!clubId) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 })

    // ── Gate: superadmin o miembro del club ──────────────────────────────────
    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
    const isSuperadmin = trainer?.is_superadmin === true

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

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000)
    const sinceIso = since.toISOString()

    const items: ClubActivityItem[] = []

    // ── 1. Respuestas a convocatorias ────────────────────────────────────────
    // event_call_ups con disponibilidad declarada o confirmación/rechazo,
    // acotado al club vía el join !inner con club_events.
    {
      const { data: callUps, error } = await supabase
        .from('event_call_ups')
        .select(`
          id,
          availability_declared,
          availability_declared_at,
          availability_note,
          status,
          responded_at,
          players!inner ( full_name, club_id ),
          club_events!inner ( title, type, starts_at, club_id )
        `)
        .eq('club_events.club_id', clubId)
        .or(`availability_declared_at.gte.${sinceIso},responded_at.gte.${sinceIso}`)
        .limit(60)

      if (error) console.error('[club/activity] callups error:', error.message)

      type Row = {
        id: string
        availability_declared: 'disponible' | 'no_disponible' | 'duda' | null
        availability_declared_at: string | null
        availability_note: string | null
        status: 'confirmado' | 'rechazado' | null
        responded_at: string | null
        players: { full_name: string | null } | null
        club_events: { title: string | null; type: string | null; starts_at: string | null } | null
      }

      for (const r of (callUps ?? []) as unknown as Row[]) {
        const playerName = r.players?.full_name?.trim() || 'Atleta'
        const eventTitle = r.club_events?.title?.trim() || 'Evento'
        const eventType = r.club_events?.type ?? undefined

        // Confirmación/rechazo formal (fase 3) tiene prioridad sobre la
        // declaración de disponibilidad (fase 1). Cada una es un ítem propio si
        // ocurrió dentro de la ventana.
        if (r.responded_at && r.responded_at >= sinceIso && r.status) {
          items.push({
            id: `cu-resp-${r.id}`,
            kind: 'callup_response',
            at: r.responded_at,
            player_name: playerName,
            event_title: eventTitle,
            event_type: eventType,
            response: r.status,
          })
        }
        if (r.availability_declared_at && r.availability_declared_at >= sinceIso && r.availability_declared) {
          items.push({
            id: `cu-avail-${r.id}`,
            kind: 'callup_response',
            at: r.availability_declared_at,
            player_name: playerName,
            event_title: eventTitle,
            event_type: eventType,
            response: r.availability_declared,
            availability_note: r.availability_note,
          })
        }
      }
    }

    // ── 2. Actividad de entrenamiento (session_logs del plantel) ──────────────
    {
      const { data: players } = await supabase
        .from('players')
        .select('full_name, client_id')
        .eq('club_id', clubId)
        .not('client_id', 'is', null)

      const nameByClient = new Map<string, string>()
      for (const p of (players ?? []) as { full_name: string | null; client_id: string | null }[]) {
        if (p.client_id) nameByClient.set(p.client_id, p.full_name?.trim() || 'Atleta')
      }

      const clientIds = Array.from(nameByClient.keys())
      if (clientIds.length > 0) {
        const { data: logs, error } = await supabase
          .from('session_logs')
          .select('id, client_id, logged_at, rpe, comments')
          .in('client_id', clientIds)
          .gte('logged_at', sinceIso)
          .order('logged_at', { ascending: false })
          .limit(40)

        if (error) console.error('[club/activity] session_logs error:', error.message)

        type LogRow = { id: string; client_id: string; logged_at: string; rpe: number | null; comments: string | null }
        for (const l of (logs ?? []) as LogRow[]) {
          items.push({
            id: `sl-${l.id}`,
            kind: 'training',
            at: l.logged_at,
            player_name: nameByClient.get(l.client_id) ?? 'Atleta',
            rpe: l.rpe,
            comment: l.comments?.trim() || null,
            event_source: 'routine',
          })
        }
      }
    }

    // ── 3. Pulse del calendario (event_checkins) ─────────────────────────────
    // Otra superficie donde el atleta escribe y que la campana no miraba.
    {
      const { data: checkins, error } = await supabase
        .from('event_checkins')
        .select('id, player_id, rpe, feeling, note, responded_at, players!inner(full_name), club_events(title)')
        .eq('club_id', clubId)
        .eq('status', 'responded')
        .gte('responded_at', sinceIso)
        .order('responded_at', { ascending: false })
        .limit(40)

      if (error) console.error('[club/activity] event_checkins error:', error.message)

      type EventRef = { title: string | null }
      type CheckinRow = {
        id: string
        rpe: number | null
        feeling: number | null
        note: string | null
        responded_at: string
        players: { full_name: string | null } | { full_name: string | null }[] | null
        club_events: EventRef | EventRef[] | null
      }

      for (const c of (checkins ?? []) as unknown as CheckinRow[]) {
        const player = Array.isArray(c.players) ? c.players[0] : c.players
        const event = Array.isArray(c.club_events) ? c.club_events[0] : c.club_events
        items.push({
          id: `ec-${c.id}`,
          kind: 'training',
          at: c.responded_at,
          player_name: player?.full_name?.trim() || 'Atleta',
          event_title: event?.title ?? undefined,
          rpe: c.rpe,
          feeling: c.feeling,
          comment: c.note?.trim() || null,
          event_source: 'calendar',
        })
      }
    }

    // ── Merge + orden cronológico descendente ────────────────────────────────
    items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())

    return NextResponse.json({ items: items.slice(0, MAX_ITEMS) })
  } catch (err) {
    console.error('[club/activity GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
