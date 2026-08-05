import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function getAuth(req: NextRequest) {
  const supabase = getAdmin()
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return { supabase, userId: null }
  const { data: { user } } = await supabase.auth.getUser(token)
  return { supabase, userId: user?.id ?? null }
}

export async function GET(req: NextRequest) {
  try {
    const { supabase, userId } = await getAuth(req)
    if (!userId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')
    const slug = req.nextUrl.searchParams.get('slug')

    let resolvedClubId = clubId
    if (!resolvedClubId && slug) {
      const { data: club } = await supabase
        .from('clubs')
        .select('id')
        .eq('slug', slug)
        .maybeSingle()
      resolvedClubId = (club as { id?: string } | null)?.id ?? null
    }

    if (!resolvedClubId) {
      return NextResponse.json({ error: 'Falta club_id o slug' }, { status: 400 })
    }

    const { data: trainer } = await supabase
      .from('trainers')
      .select('is_superadmin')
      .eq('id', userId)
      .maybeSingle()

    let canAccess = !!trainer?.is_superadmin
    if (!canAccess) {
      const { data: staff } = await supabase
        .from('squad_staff')
        .select('id, squads!inner(club_id)')
        .eq('user_id', userId)
        .eq('squads.club_id', resolvedClubId)
        .limit(1)
        .maybeSingle()
      canAccess = !!staff
    }

    if (!canAccess) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })

    const { data, error } = await supabase
      .from('club_invitations')
      .select(`
        id,
        first_name,
        last_name,
        email,
        role,
        status,
        created_at,
        accepted_at,
        can_view_tactical,
        can_edit_roster,
        can_invite_staff,
        can_create_match_events,
        can_create_training_events,
        can_create_gym_events,
        can_create_travel_events,
        can_create_institutional_events
      `)
      .eq('club_id', resolvedClubId)
      .neq('status', 'revoked')
      .order('created_at', { ascending: false })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ users: data ?? [] })
  } catch (err) {
    console.error('[club/users GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
