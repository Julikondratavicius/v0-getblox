/**
 * POST /api/club/players — Alta individual de jugador en el plantel.
 *
 * Requiere que el usuario tenga can_edit_roster:true en workspace_memberships
 * para el club indicado, o que sea superadmin.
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

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()

    // Auth
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      club_id:          string
      full_name:        string
      jersey_number?:   number | null
      playing_position?: string | null
      current_squad_id: string
      player_status?:   string
      federation_status?: string
    }

    const { club_id, full_name, current_squad_id } = body
    if (!club_id || !full_name?.trim() || !current_squad_id) {
      return NextResponse.json({ error: 'Faltan campos obligatorios.' }, { status: 400 })
    }

    // Verificar permiso: superadmin, o rol con can_edit_roster en este club
    const ROLES_WITH_EDIT = ['head_coach', 'club_admin']

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

    if (!trainer?.is_superadmin) {
      // workspace_memberships usa workspace_id (no club_id) y no tiene can_edit_roster;
      // el permiso se infiere del rol (igual que el UI)
      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('role')
        .eq('user_id', user.id)
        .eq('workspace_id', club_id)
        .eq('workspace_type', 'club')
        .maybeSingle()

      const roleOk = ROLES_WITH_EDIT.includes(membership?.role ?? '')

      if (!roleOk) {
        // Fallback: chequear squad_staff directamente (si el SQL seed ya se corrió)
        const { data: staff } = await supabase
          .from('squad_staff')
          .select('can_edit_roster')
          .eq('user_id', user.id)
          .eq('can_edit_roster', true)
          .limit(1)
          .maybeSingle()

        if (!staff) {
          return NextResponse.json({ error: 'Sin permiso para editar el plantel.' }, { status: 403 })
        }
      }
    }

    const { data: player, error: insertErr } = await supabase
      .from('players')
      .insert({
        club_id,
        full_name:        full_name.trim(),
        jersey_number:    body.jersey_number ?? null,
        playing_position: body.playing_position?.trim() || null,
        current_squad_id,
        player_status:    body.player_status    ?? 'disponible',
        federation_status: body.federation_status ?? 'sin_ficha',
      })
      .select()
      .single()

    if (insertErr) return NextResponse.json({ error: insertErr.message }, { status: 500 })

    return NextResponse.json({ ok: true, player })
  } catch (err) {
    console.error('[club/players POST]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
