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

const CONDITIONS = ['pleno', 'molestia', 'volviendo']
const REASONS    = ['trabajo', 'viaje', 'lesion', 'familiar', 'otro']

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

/** Guarda la respuesta del atleta. Única escritura del endpoint. */
async function saveAvailability(
  supabase: ReturnType<typeof getAdmin>,
  eventId: string,
  playerId: string,
  answer: {
    declared: AvailabilityValue
    note: string | null
    condition: string | null
    reason: string | null
  },
) {
  const { data: callUp, error } = await supabase
    .from('event_call_ups')
    .upsert(
      {
        event_id: eventId,
        player_id: playerId,
        availability_declared: answer.declared,
        availability_declared_at: new Date().toISOString(),
        availability_note: answer.note,
        availability_condition: answer.condition,
        availability_reason: answer.reason,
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
}

function eventEndTime(event: { starts_at: string; ends_at: string | null }) {
  return new Date(event.ends_at ?? event.starts_at).getTime()
}

function eventDayKey(event: { starts_at: string }) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(event.starts_at))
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
      availability_condition?: string | null
      availability_reason?: string | null
      client_token?: string
      access_source?: 'shared_link'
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

    // Segunda dimensión de la respuesta: cómo llega el que viene, por qué falta el
    // que no viene. Opcionales — el atleta puede contestar solo la primera pregunta.
    const condition = body.availability_condition ?? null
    if (condition !== null && !CONDITIONS.includes(condition)) {
      return NextResponse.json({ error: 'availability_condition invalido' }, { status: 400 })
    }
    const reason = body.availability_reason ?? null
    if (reason !== null && !REASONS.includes(reason)) {
      return NextResponse.json({ error: 'availability_reason invalido' }, { status: 400 })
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
      .select('id, club_id, squad_id, type, starts_at, ends_at, availability_opens_at, availability_window_opened, availability_via_link, match_group_id')
      .eq('id', eventId)
      .maybeSingle()

    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })
    if (event.type !== 'partido' && event.type !== 'entrenamiento' && event.type !== 'gimnasio') {
      return NextResponse.json({ error: 'La disponibilidad solo aplica a partidos y entrenamientos' }, { status: 400 })
    }
    if (event.club_id !== player.club_id) {
      return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }
    if (eventEndTime(event as { starts_at: string; ends_at: string | null }) < Date.now()) {
      return NextResponse.json({ error: 'La disponibilidad de este evento ya cerro' }, { status: 403 })
    }

    const opensAt = event.availability_opens_at
      ? new Date(event.availability_opens_at as string).getTime()
      : null
    const openedBySharedLink = body.access_source === 'shared_link' && event.type === 'partido'
    if (!openedBySharedLink && !event.availability_window_opened && (opensAt == null || opensAt > Date.now())) {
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

    // Candado legacy: solo se podía responder el evento del día del próximo evento
    // accionable. Con un partido cuya ventana abre 2 días antes, cualquier
    // entrenamiento en el medio dejaba la pregunta del partido invisible.
    // En el flujo nuevo (match_group_id) se puede responder cualquier evento con la
    // ventana abierta que no haya pasado. Los eventos viejos conservan el candado.
    // Los entrenamientos se responden individualmente desde la semana de la
    // Home. No compiten entre sí por ser "el próximo" evento accionable.
    if (openedBySharedLink || event.match_group_id || event.type === 'entrenamiento' || event.type === 'gimnasio') {
      return await saveAvailability(supabase, eventId, playerId, {
        declared: body.availability_declared,
        note: body.availability_note ?? null,
        condition,
        reason,
      })
    }

    const lookback = new Date(Date.now() - 36 * 60 * 60 * 1000)
    const { data: candidateEvents } = await supabase
      .from('club_events')
      .select('id, squad_id, type, starts_at, ends_at, availability_opens_at, availability_window_opened')
      .eq('club_id', player.club_id as string)
      .in('type', ['partido', 'entrenamiento', 'gimnasio'])
      .gte('starts_at', lookback.toISOString())
      .order('starts_at', { ascending: true })
      .limit(80)

    const { data: currentSquad } = await supabase
      .from('squads')
      .select('parent_squad_id')
      .eq('id', player.current_squad_id as string)
      .maybeSingle()

    const isVisibleCandidate = (candidate: { squad_id: string | null }) => (
      candidate.squad_id == null
      || candidate.squad_id === player.current_squad_id
      || candidate.squad_id === currentSquad?.parent_squad_id
    )
    const isOpenCandidate = (candidate: { availability_opens_at: string | null; availability_window_opened: boolean | null }) => {
      const candidateOpensAt = candidate.availability_opens_at
        ? new Date(candidate.availability_opens_at).getTime()
        : null
      return candidate.availability_window_opened === true
        || (candidateOpensAt != null && candidateOpensAt <= Date.now())
    }
    const nextActionableEvent = ((candidateEvents ?? []) as Array<{
      id: string
      squad_id: string | null
      type: string
      starts_at: string
      ends_at: string | null
      availability_opens_at: string | null
      availability_window_opened: boolean | null
    }>).find((candidate) => (
      eventEndTime(candidate) >= Date.now()
      && isVisibleCandidate(candidate)
      && isOpenCandidate(candidate)
    ))

    if (!nextActionableEvent || eventDayKey(event as { starts_at: string }) !== eventDayKey(nextActionableEvent)) {
      return NextResponse.json({ error: 'La disponibilidad todavia no esta habilitada para este evento' }, { status: 403 })
    }

    return await saveAvailability(supabase, eventId, playerId, {
      declared: body.availability_declared,
      note: body.availability_note ?? null,
      condition,
      reason,
    })
  } catch (err) {
    console.error('[club/availability PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
