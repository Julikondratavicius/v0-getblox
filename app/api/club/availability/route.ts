/**
 * PATCH /api/club/availability?event_id=xxx&player_id=xxx
 *
 * El jugador declara su disponibilidad para un partido.
 * Acepta sesion autenticada o client_token del link /c/[token].
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type AvailabilityValue =
  | 'disponible'
  | 'disponible_restriccion'
  | 'lesionado'
  | 'recuperacion'
  | 'suspendido'
  | 'ausente'
  // legacy values
  | 'no_disponible'
  | 'duda'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function PATCH(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    const eventId = req.nextUrl.searchParams.get('event_id')
    const playerId = req.nextUrl.searchParams.get('player_id')

    if (!eventId || !playerId) {
      return NextResponse.json({ error: 'event_id y player_id requeridos' }, { status: 400 })
    }

    const body = await req.json() as {
      availability_declared: AvailabilityValue
      availability_note?: string
      client_token?: string
    }

    const valid: AvailabilityValue[] = [
      'disponible', 'disponible_restriccion',
      'lesionado', 'recuperacion',
      'suspendido', 'ausente',
      'no_disponible', 'duda',
    ]
    if (!valid.includes(body.availability_declared)) {
      return NextResponse.json({ error: 'availability_declared invalido' }, { status: 400 })
    }

    const { data: player } = await supabase
      .from('players')
      .select('id, user_id, club_id, current_squad_id, client_id')
      .eq('id', playerId)
      .maybeSingle()

    if (!player) return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })

    let hasAccess = false

    if (token) {
      const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
      if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

      const { data: trainer } = await supabase
        .from('trainers')
        .select('is_superadmin')
        .eq('id', user.id)
        .maybeSingle()

      hasAccess = trainer?.is_superadmin === true || player.user_id === user.id
    } else if (body.client_token) {
      const { data: client } = await supabase
        .from('clients')
        .select('id, user_id')
        .eq('client_token', body.client_token)
        .maybeSingle()

      hasAccess = !!client && (
        player.client_id === client.id
        || (client.user_id != null && player.user_id === client.user_id)
      )
    } else {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    if (!hasAccess) {
      return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const { data: event } = await supabase
      .from('club_events')
      .select('id, club_id, squad_id, type, availability_opens_at, availability_window_opened')
      .eq('id', eventId)
      .maybeSingle()

    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })
    if (event.type !== 'partido' && event.type !== 'entrenamiento') {
      return NextResponse.json({ error: 'La disponibilidad solo aplica a partidos y entrenamientos' }, { status: 400 })
    }
    if (event.club_id !== player.club_id) {
      return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const opensAt = event.availability_opens_at
      ? new Date(event.availability_opens_at as string).getTime()
      : null
    if (!event.availability_window_opened && (opensAt == null || opensAt > Date.now())) {
      return NextResponse.json({ error: 'La disponibilidad todavia no esta abierta' }, { status: 403 })
    }

    let visibleBySquad = event.squad_id == null || event.squad_id === player.current_squad_id
    if (!visibleBySquad && event.squad_id) {
      const { data: squad } = await supabase
        .from('squads')
        .select('parent_squad_id')
        .eq('id', player.current_squad_id as string)
        .maybeSingle()

      visibleBySquad = squad?.parent_squad_id === event.squad_id
    }

    if (!visibleBySquad) {
      const { data: existingCallUp } = await supabase
        .from('event_call_ups')
        .select('id')
        .eq('event_id', eventId)
        .eq('player_id', playerId)
        .maybeSingle()

      if (!existingCallUp) {
        return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
      }
    }

    const { data: callUp, error } = await supabase
      .from('event_call_ups')
      .upsert(
        {
          event_id: eventId,
          player_id: playerId,
          availability_declared: body.availability_declared,
          availability_declared_at: new Date().toISOString(),
          availability_note: body.availability_note ?? null,
        },
        { onConflict: 'event_id,player_id', ignoreDuplicates: false },
      )
      .select()
      .single()

    if (error) {
      console.error('[club/availability PATCH]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, call_up: callUp })
  } catch (err) {
    console.error('[club/availability PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
