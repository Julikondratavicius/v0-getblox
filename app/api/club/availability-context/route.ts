/**
 * Resuelve el partido de un link compartido para un atleta identificado por su
 * token personal. La agenda sigue filtrada por categoría; este endpoint existe
 * para que un link de WhatsApp funcione para cualquier atleta del mismo plantel.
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

const EVENT_FIELDS = [
  'id', 'club_id', 'squad_id', 'type', 'title', 'description', 'starts_at', 'ends_at',
  'location', 'meeting_point', 'opponent', 'is_home', 'competition', 'plan_items',
  'match_group_id', 'availability_window_days', 'availability_opens_at',
  'availability_window_opened', 'availability_via_link', 'time_tbd',
].join(',')

type EventRow = {
  id: string
  club_id: string
  squad_id: string | null
  type: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string | null
  location: string | null
  meeting_point: string | null
  opponent: string | null
  is_home: boolean | null
  competition: string | null
  plan_items: unknown
  match_group_id: string | null
  availability_window_days: number | null
  availability_opens_at: string | null
  availability_window_opened: boolean | null
  availability_via_link: boolean | null
  time_tbd: boolean | null
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { event_id?: string; client_token?: string }
    if (!body.event_id || !body.client_token) {
      return NextResponse.json({ error: 'Falta el acceso al partido.' }, { status: 400 })
    }

    const supabase = getAdmin()
    const { data: seedData } = await supabase
      .from('club_events')
      .select(EVENT_FIELDS)
      .eq('id', body.event_id)
      .maybeSingle()
    const seed = seedData as unknown as EventRow | null

    if (!seed || seed.type !== 'partido') {
      return NextResponse.json({ error: 'No encontramos este partido.' }, { status: 404 })
    }

    const { data: client } = await supabase
      .from('clients')
      .select('id, user_id')
      .eq('client_token', body.client_token)
      .maybeSingle()

    if (!client) {
      return NextResponse.json({ error: 'No encontramos tu acceso al plantel.' }, { status: 403 })
    }

    let { data: player } = await supabase
      .from('players')
      .select('id, current_squad_id')
      .eq('club_id', seed.club_id)
      .eq('client_id', client.id as string)
      .maybeSingle()

    if (!player && client.user_id) {
      const byUser = await supabase
        .from('players')
        .select('id, current_squad_id')
        .eq('club_id', seed.club_id)
        .eq('user_id', client.user_id as string)
        .maybeSingle()
      player = byUser.data
    }

    if (!player) {
      return NextResponse.json({ error: 'Este link es para atletas de este plantel.' }, { status: 403 })
    }

    let parentSquadId: string | null = null
    if (player.current_squad_id) {
      const { data: squad } = await supabase
        .from('squads')
        .select('parent_squad_id')
        .eq('id', player.current_squad_id as string)
        .maybeSingle()
      parentSquadId = (squad?.parent_squad_id as string | null | undefined) ?? null
    }

    let candidates = [seed]
    if (seed.match_group_id) {
      const { data: groupEvents } = await supabase
        .from('club_events')
        .select(EVENT_FIELDS)
        .eq('club_id', seed.club_id)
        .eq('match_group_id', seed.match_group_id)
        .order('starts_at', { ascending: true })
      if (groupEvents?.length) candidates = groupEvents as unknown as EventRow[]
    }

    const target = candidates.find((event) => (
      event.squad_id == null
      || event.squad_id === player.current_squad_id
      || event.squad_id === parentSquadId
    )) ?? candidates[0]!

    // La fila habilita la respuesta del link sin hacer visibles en la agenda
    // todos los partidos de otras categorías.
    await supabase.from('event_call_ups').upsert(
      { event_id: target.id, player_id: player.id, call_up_status: 'pendiente' },
      { onConflict: 'event_id,player_id', ignoreDuplicates: true },
    )

    const [{ data: callUp }, { data: club }, { data: squad }] = await Promise.all([
      supabase.from('event_call_ups').select('*').eq('event_id', target.id).eq('player_id', player.id).maybeSingle(),
      supabase.from('clubs').select('name').eq('id', target.club_id).maybeSingle(),
      target.squad_id
        ? supabase.from('squads').select('name').eq('id', target.squad_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ])

    return NextResponse.json({
      event: {
        ...target,
        club_name: club?.name ?? null,
        squad_name: squad?.name ?? null,
        player_id: player.id,
        call_up_id: callUp?.id ?? null,
        availability_declared: callUp?.availability_declared ?? null,
        availability_declared_at: callUp?.availability_declared_at ?? null,
        availability_note: callUp?.availability_note ?? null,
        availability_condition: callUp?.availability_condition ?? null,
        availability_reason: callUp?.availability_reason ?? null,
        call_up_status: callUp?.call_up_status ?? 'pendiente',
        call_up_decided_at: callUp?.call_up_decided_at ?? null,
        role: callUp?.role ?? null,
        status: callUp?.status ?? null,
        responded_at: callUp?.responded_at ?? null,
        linked_routine_id: null,
        linked_routine_name: null,
      },
    })
  } catch (error) {
    console.error('[club/availability-context POST]', error)
    return NextResponse.json({ error: 'No pudimos abrir esta convocatoria.' }, { status: 500 })
  }
}
