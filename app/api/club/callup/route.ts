/**
 * GET  /api/club/callup?event_id=xxx
 *   Devuelve todas las call-ups del evento con datos del jugador.
 *   Solo para staff con acceso al club.
 *
 * POST /api/club/callup
 *   Crea filas vacías en event_call_ups para todos los jugadores del squad del evento.
 *   Equivale a "abrir la ventana de disponibilidad manualmente".
 *   Body: { event_id: string }
 *
 * PATCH /api/club/callup?call_up_id=xxx
 *   Head Coach decide la convocatoria formal (Fase 2).
 *   Body: { call_up_status: 'convocado' | 'no_convocado' | 'pendiente' }
 *
 * PATCH /api/club/callup/confirm?call_up_id=xxx
 *   Jugador confirma o rechaza post-convocatoria (Fase 3).
 *   Body: { status: 'confirmado' | 'rechazado' }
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

async function isStaffForClub(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  clubId: string,
) {
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', userId).maybeSingle()
  if (trainer?.is_superadmin) return true

  const { data } = await supabase
    .from('squad_staff')
    .select('id, squads!inner(club_id)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  return (data as { squads: { club_id: string } } | null)?.squads?.club_id === clubId
}

// ── GET ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: event } = await supabase
      .from('club_events').select('club_id').eq('id', eventId).maybeSingle()
    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const isStaff = await isStaffForClub(supabase, user.id, event.club_id as string)
    if (!isStaff) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })

    const { data: callUps, error } = await supabase
      .from('event_call_ups')
      .select(`
        id, event_id, player_id,
        availability_declared, availability_declared_at, availability_note,
        call_up_status, call_up_decided_at,
        status, responded_at,
        players (
          id, full_name, jersey_number, playing_position, player_status,
          current_squad_id
        )
      `)
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ call_ups: callUps ?? [] })
  } catch (err) {
    console.error('[club/callup GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── POST: abrir ventana de disponibilidad ────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as { event_id: string }
    if (!body.event_id) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: event } = await supabase
      .from('club_events').select('id, club_id, squad_id').eq('id', body.event_id).maybeSingle()
    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const isStaff = await isStaffForClub(supabase, user.id, event.club_id as string)
    if (!isStaff) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })

    // Traer todos los jugadores activos del squad del evento
    const { data: players } = await supabase
      .from('players')
      .select('id')
      .eq('current_squad_id', event.squad_id as string)
      .eq('player_status', 'disponible')

    if (!players?.length) {
      return NextResponse.json({ ok: true, created: 0, message: 'No hay jugadores disponibles en el squad' })
    }

    // Upsert para no duplicar si ya existen algunas filas
    const rows = players.map((p) => ({
      event_id:       body.event_id,
      player_id:      p.id,
      call_up_status: 'pendiente',
    }))

    const { error, count } = await supabase
      .from('event_call_ups')
      .upsert(rows, { onConflict: 'event_id,player_id', ignoreDuplicates: true })
      .select('id')

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Marcar ventana abierta
    await supabase
      .from('club_events')
      .update({ availability_window_opened: true })
      .eq('id', body.event_id)

    return NextResponse.json({ ok: true, created: count ?? rows.length })
  } catch (err) {
    console.error('[club/callup POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── PATCH: Head Coach decide convocatoria (Fase 2) ───────────────────────────
export async function PATCH(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const callUpId = req.nextUrl.searchParams.get('call_up_id')
    if (!callUpId) return NextResponse.json({ error: 'call_up_id requerido' }, { status: 400 })

    const body = await req.json() as {
      call_up_status?: 'convocado' | 'no_convocado' | 'pendiente'
      status?: 'confirmado' | 'rechazado'
    }

    // Traer call-up y su evento para verificar acceso
    const { data: callUp } = await supabase
      .from('event_call_ups')
      .select('id, event_id, player_id, players(user_id), club_events(club_id)')
      .eq('id', callUpId)
      .maybeSingle()

    if (!callUp) return NextResponse.json({ error: 'Call-up no encontrada' }, { status: 404 })

    const clubId = (callUp as unknown as { club_events: { club_id: string } }).club_events?.club_id

    // Caso A: staff actualizando call_up_status (convocatoria)
    if (body.call_up_status !== undefined) {
      const isStaff = await isStaffForClub(supabase, user.id, clubId)
      if (!isStaff) return NextResponse.json({ error: 'Sin permiso para convocar' }, { status: 403 })

      const valid = ['convocado', 'no_convocado', 'pendiente']
      if (!valid.includes(body.call_up_status)) {
        return NextResponse.json({ error: 'call_up_status inválido' }, { status: 400 })
      }

      const { data, error } = await supabase
        .from('event_call_ups')
        .update({
          call_up_status:    body.call_up_status,
          call_up_decided_at: new Date().toISOString(),
          call_up_decided_by: user.id,
        })
        .eq('id', callUpId)
        .select()
        .single()

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ ok: true, call_up: data })
    }

    // Caso B: jugador confirmando post-convocatoria (status)
    if (body.status !== undefined) {
      const playerUserId = (callUp as unknown as { players: { user_id: string | null } }).players?.user_id
      const { data: trainer } = await supabase
        .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

      if (!trainer?.is_superadmin && playerUserId !== user.id) {
        return NextResponse.json({ error: 'Sin permiso para confirmar' }, { status: 403 })
      }

      const valid = ['confirmado', 'rechazado']
      if (!valid.includes(body.status)) {
        return NextResponse.json({ error: 'status inválido' }, { status: 400 })
      }

      const { data, error } = await supabase
        .from('event_call_ups')
        .update({ status: body.status, responded_at: new Date().toISOString() })
        .eq('id', callUpId)
        .select()
        .single()

      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ ok: true, call_up: data })
    }

    return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 })
  } catch (err) {
    console.error('[club/callup PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
