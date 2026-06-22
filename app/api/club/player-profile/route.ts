/**
 * GET /api/club/player-profile?player_id=xxx
 *
 * Devuelve el perfil completo de un jugador: datos del player + datos del
 * client vinculado (sesiones, rutina actual, stats).
 * Usa service_role, por eso valida pertenencia al club antes de leer datos
 * del client vinculado.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function GET(req: NextRequest) {
  try {
    const supabase   = getAdmin()
    const playerId   = req.nextUrl.searchParams.get('player_id')

    if (!playerId) {
      return NextResponse.json({ error: 'player_id requerido' }, { status: 400 })
    }

    // Auth
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    // Traer player con club_id para verificar acceso
    const { data: player, error: playerErr } = await supabase
      .from('players')
      .select('id, club_id, full_name, jersey_number, playing_position, player_status, federation_status, current_squad_id, client_id')
      .eq('id', playerId)
      .maybeSingle()

    if (playerErr || !player) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })
    }

    const { data: trainer } = await supabase
      .from('trainers')
      .select('is_superadmin')
      .eq('id', user.id)
      .maybeSingle()

    if (!trainer?.is_superadmin) {
      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('id')
        .eq('user_id', user.id)
        .eq('workspace_type', 'club')
        .eq('workspace_id', player.club_id)
        .maybeSingle()

      if (!membership) {
        return NextResponse.json({ error: 'Sin acceso a este jugador' }, { status: 403 })
      }
    }

    if (!player.client_id) {
      return NextResponse.json({ player, client: null, sessions: [], assignment: null, totalSessions: 0 })
    }

    const clientId = player.client_id

    // Client
    const { data: client } = await supabase
      .from('clients')
      .select('id, name, email, whatsapp, training_days_per_week, created_at, current_routine_name, notes, health_data')
      .eq('id', clientId)
      .maybeSingle()

    if (!client) {
      return NextResponse.json({ player, client: null, sessions: [], assignment: null, totalSessions: 0 })
    }

    // Total sesiones (count)
    const { count: totalSessions } = await supabase
      .from('session_logs')
      .select('*', { count: 'exact', head: true })
      .eq('client_id', clientId)

    // Últimas 84 sesiones (12 semanas para el heatmap)
    const { data: sessions } = await supabase
      .from('session_logs')
      .select('id, logged_at, rpe, duration_minutes, comments')
      .eq('client_id', clientId)
      .order('logged_at', { ascending: false })
      .limit(84)

    // Rutina asignada activa
    const { data: assignments } = await supabase
      .from('routine_assignments')
      .select('routine_id, assigned_at')
      .eq('client_id', clientId)
      .is('unassigned_at', null)
      .order('assigned_at', { ascending: false })
      .limit(1)

    let assignment: { routine_id: string; assigned_at: string; routine_name: string } | null = null

    if (assignments && assignments.length > 0) {
      const row = assignments[0] as { routine_id: string; assigned_at: string }
      const { data: routine } = await supabase
        .from('routines')
        .select('name')
        .eq('id', row.routine_id)
        .maybeSingle()
      if (routine) {
        assignment = { routine_id: row.routine_id, assigned_at: row.assigned_at, routine_name: (routine as { name: string }).name }
      }
    }

    // Fallback a current_routine_name si no hay assignment activo
    if (!assignment && client.current_routine_name) {
      assignment = {
        routine_id: '',
        assigned_at: client.created_at,
        routine_name: client.current_routine_name,
      }
    }

    return NextResponse.json({
      player,
      client,
      sessions:      sessions ?? [],
      assignment,
      totalSessions: totalSessions ?? 0,
    })
  } catch (err) {
    console.error('[club/player-profile]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
