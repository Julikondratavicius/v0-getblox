/**
 * GET  /api/club/callup?event_id=xxx
 *   Devuelve todas las call-ups del evento con datos del jugador.
 *   Solo para staff con acceso al club.
 *
 * POST /api/club/callup
 *   Crea filas vacías en event_call_ups para todos los jugadores del squad del evento.
 *   Equivale a "abrir la ventana de disponibilidad manualmente".
 *   Body: { event_id: string }
 *   — o, si se pasa player_id, suma UN jugador de otra categoría a la convocatoria
 *     (caso "subir un jugador de Reserva a Primera").
 *   Body: { event_id: string, player_id: string }
 *
 * GET  /api/club/callup?group_of=xxx
 *   La jornada completa: los N eventos del mismo match_group_id con sus call-ups,
 *   para armar la convocatoria de todas las categorías de una.
 *
 * PUT /api/club/callup
 *   Guarda en bloque la convocatoria armada por el Head Coach (Fase 2).
 *   Body: { event_id: string, decisions: { player_id: string, call_up_status: 'convocado' | 'no_convocado' | 'pendiente' }[] }
 *   — o, para una jornada completa, decisiones que cruzan varios eventos:
 *   Body: { assignments: { event_id, player_id, call_up_status, role }[] }
 *   Avisa por push a los que pasan a convocado en este guardado.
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
import { sendPushToUsers } from '@/lib/push/webpush'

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

/** Forma completa de una call-up con los datos del jugador. */
const CALL_UP_SELECT = `
  id, event_id, player_id,
  availability_declared, availability_declared_at, availability_note,
  availability_condition, availability_reason,
  call_up_status, call_up_decided_at, role,
  status, responded_at,
  players (
    id, full_name, jersey_number, playing_position, player_status,
    current_squad_id,
    client:clients ( avatar_url )
  )
`

// ── GET ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    // Jornada completa: todas las categorías que juegan el mismo partido. Se pide
    // por cualquier evento del grupo y devuelve los N eventos con sus call-ups.
    const groupOf = req.nextUrl.searchParams.get('group_of')

    if (groupOf) {
      const { data: seed } = await supabase
        .from('club_events')
        .select('id, club_id, match_group_id')
        .eq('id', groupOf)
        .maybeSingle()
      if (!seed) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

      const isStaffOfGroup = await isStaffForClub(supabase, user.id, seed.club_id as string)
      if (!isStaffOfGroup) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })

      const groupQuery = supabase
        .from('club_events')
        .select('id, squad_id, title, starts_at, ends_at, time_tbd, location, meeting_point, opponent, is_home, match_group_id, availability_window_opened, availability_opens_at')
        .eq('club_id', seed.club_id as string)
        .order('starts_at', { ascending: true })

      const { data: events } = seed.match_group_id
        ? await groupQuery.eq('match_group_id', seed.match_group_id as string)
        : await groupQuery.eq('id', seed.id as string)

      const eventIds = (events ?? []).map((e) => e.id as string)
      if (eventIds.length === 0) {
        return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })
      }

      const { data: rows, error: rowsError } = await supabase
        .from('event_call_ups')
        .select(CALL_UP_SELECT)
        .in('event_id', eventIds)
        .order('created_at', { ascending: true })

      if (rowsError) return NextResponse.json({ error: rowsError.message }, { status: 500 })

      const { data: squads } = await supabase
        .from('squads')
        .select('id, name')
        .eq('club_id', seed.club_id as string)

      return NextResponse.json({
        club_id:  seed.club_id,
        events:   events ?? [],
        squads:   squads ?? [],
        call_ups: rows ?? [],
      })
    }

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
        availability_condition, availability_reason,
        call_up_status, call_up_decided_at, role,
        status, responded_at,
        players (
          id, full_name, jersey_number, playing_position, player_status,
          current_squad_id,
          client:clients ( avatar_url )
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

    const body = await req.json() as { event_id: string; player_id?: string }
    if (!body.event_id) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: event } = await supabase
      .from('club_events').select('id, club_id').eq('id', body.event_id).maybeSingle()
    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const isStaff = await isStaffForClub(supabase, user.id, event.club_id as string)
    if (!isStaff) return NextResponse.json({ error: 'Sin acceso' }, { status: 403 })

    // Sumar UN jugador de otra categoría a la convocatoria (subir de Reserva a Primera).
    if (body.player_id) {
      // Validar que el jugador pertenezca al mismo club que el evento.
      const { data: player } = await supabase
        .from('players').select('id, club_id').eq('id', body.player_id).maybeSingle()
      if (!player || player.club_id !== event.club_id) {
        return NextResponse.json({ error: 'El jugador no pertenece a este club.' }, { status: 400 })
      }

      // Insertar sin pisar una fila existente (puede ya haber declarado disponibilidad).
      const { error: upErr } = await supabase
        .from('event_call_ups')
        .upsert(
          {
            event_id:           body.event_id,
            player_id:          body.player_id,
            call_up_status:     'convocado',
            call_up_decided_at: new Date().toISOString(),
            call_up_decided_by: user.id,
          },
          { onConflict: 'event_id,player_id', ignoreDuplicates: true },
        )
      if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })

      const { data: row } = await supabase
        .from('event_call_ups')
        .select('id, event_id, player_id, call_up_status')
        .eq('event_id', body.event_id)
        .eq('player_id', body.player_id)
        .maybeSingle()

      return NextResponse.json({ ok: true, call_up: row })
    }

    const { data: created, error } = await supabase.rpc('sync_event_availability_callups', {
      p_event_id: body.event_id,
      p_mark_opened: true,
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ ok: true, created: created ?? 0 })
  } catch (err) {
    console.error('[club/callup POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

/**
 * Guarda las decisiones de una jornada completa. Valida que todos los eventos
 * sean del mismo club y que ningún jugador quede convocado en dos categorías del
 * mismo partido, que es el error que arruina una convocatoria.
 */
async function saveAssignments(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  assignments: {
    event_id: string
    player_id: string
    call_up_status: 'convocado' | 'no_convocado' | 'pendiente'
    role?: string | null
    sort_order?: number | null
  }[],
) {
  const valid = ['convocado', 'no_convocado', 'pendiente']
  const clean = assignments.filter((a) =>
    a.event_id && a.player_id && valid.includes(a.call_up_status))

  if (clean.length === 0) {
    return NextResponse.json({ error: 'Nada que guardar' }, { status: 400 })
  }

  const eventIds = Array.from(new Set(clean.map((a) => a.event_id)))
  const { data: events } = await supabase
    .from('club_events')
    .select('id, club_id')
    .in('id', eventIds)

  if ((events ?? []).length !== eventIds.length) {
    return NextResponse.json({ error: 'Algún evento no existe' }, { status: 404 })
  }

  const clubIds = new Set((events ?? []).map((e) => e.club_id as string))
  if (clubIds.size !== 1) {
    return NextResponse.json({ error: 'Los eventos no son del mismo club' }, { status: 400 })
  }

  const clubId = Array.from(clubIds)[0]!
  const isStaff = await isStaffForClub(supabase, userId, clubId)
  if (!isStaff) return NextResponse.json({ error: 'Sin permiso para convocar' }, { status: 403 })

  const convocadosByPlayer = new Map<string, number>()
  for (const a of clean) {
    if (a.call_up_status !== 'convocado') continue
    convocadosByPlayer.set(a.player_id, (convocadosByPlayer.get(a.player_id) ?? 0) + 1)
  }
  const duplicated = Array.from(convocadosByPlayer.entries()).filter(([, count]) => count > 1)
  if (duplicated.length > 0) {
    return NextResponse.json(
      { error: 'Hay jugadores convocados en dos categorías del mismo partido.' },
      { status: 400 },
    )
  }

  // Estado previo: solo se avisa a los que pasan a convocado ahora, para no
  // volver a notificar al plantel cada vez que el coach retoca la lista.
  const { data: before } = await supabase
    .from('event_call_ups')
    .select('event_id, player_id, call_up_status')
    .in('event_id', eventIds)

  const wasConvocado = new Set(
    ((before ?? []) as { event_id: string; player_id: string; call_up_status: string }[])
      .filter((r) => r.call_up_status === 'convocado')
      .map((r) => `${r.event_id}:${r.player_id}`),
  )

  const now = new Date().toISOString()
  const { error } = await supabase
    .from('event_call_ups')
    .upsert(
      clean.map((a) => ({
        event_id:           a.event_id,
        player_id:          a.player_id,
        call_up_status:     a.call_up_status,
        role:               a.call_up_status === 'convocado' ? (a.role ?? 'titular') : null,
        // Orden en la lista de convocados, no número de camiseta.
        sort_order:         a.call_up_status === 'convocado' ? (a.sort_order ?? null) : null,
        call_up_decided_at: now,
        call_up_decided_by: userId,
      })),
      { onConflict: 'event_id,player_id' },
    )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const newlyCalled = clean.filter((a) =>
    a.call_up_status === 'convocado' && !wasConvocado.has(`${a.event_id}:${a.player_id}`))

  const notified = await notifyCallUpPublished(supabase, newlyCalled)

  return NextResponse.json({
    ok: true,
    saved: clean.length,
    convocados: convocadosByPlayer.size,
    notified,
  })
}

/**
 * Push a los recién convocados. Best-effort: si falla, la convocatoria ya quedó
 * guardada igual. El dedup por (evento, usuario, tipo) evita el doble aviso.
 */
async function notifyCallUpPublished(
  supabase: ReturnType<typeof getAdmin>,
  newlyCalled: { event_id: string; player_id: string }[],
) {
  if (newlyCalled.length === 0) return 0

  try {
    const { data: players } = await supabase
      .from('players')
      .select('id, user_id, client_id')
      .in('id', Array.from(new Set(newlyCalled.map((a) => a.player_id))))

    const rows = (players ?? []) as { id: string; user_id: string | null; client_id: string | null }[]

    const clientIds = rows.filter((p) => !p.user_id && p.client_id).map((p) => p.client_id!)
    const clientUserId = new Map<string, string>()
    if (clientIds.length > 0) {
      const { data: clients } = await supabase
        .from('clients')
        .select('id, user_id')
        .in('id', Array.from(new Set(clientIds)))
      for (const c of (clients ?? []) as { id: string; user_id: string | null }[]) {
        if (c.user_id) clientUserId.set(c.id, c.user_id)
      }
    }

    const userIdOfPlayer = new Map<string, string>()
    for (const p of rows) {
      const uid = p.user_id ?? (p.client_id ? clientUserId.get(p.client_id) : null)
      if (uid) userIdOfPlayer.set(p.id, uid)
    }

    // Un push por evento: cada jugador recibe el de SU categoría, con su link.
    const byEvent = new Map<string, string[]>()
    for (const a of newlyCalled) {
      const uid = userIdOfPlayer.get(a.player_id)
      if (!uid) continue
      const list = byEvent.get(a.event_id)
      if (list) list.push(uid)
      else byEvent.set(a.event_id, [uid])
    }

    let total = 0
    for (const [eventId, userIds] of byEvent) {
      const { data: event } = await supabase
        .from('club_events')
        .select('opponent, starts_at')
        .eq('id', eventId)
        .maybeSingle()

      const push = await sendPushToUsers(Array.from(new Set(userIds)), {
        title: `📋 Estás convocado${event?.opponent ? ` vs ${event.opponent}` : ''}`,
        body:  'Mirá los detalles y confirmá tu asistencia.',
        url:   `/e/${eventId}`,
        tag:   `callup-${eventId}`,
      })

      if (push.sentUserIds.length > 0) {
        total += push.sentUserIds.length
        await supabase.from('event_notifications_sent').upsert(
          push.sentUserIds.map((uid) => ({
            event_id: eventId,
            user_id: uid,
            notification_type: 'convocatoria_publicada',
          })),
          { onConflict: 'event_id,user_id,notification_type' },
        )
      }
    }

    return total
  } catch (e) {
    console.error('[club/callup] push convocatoria:', e)
    return 0
  }
}

// ── PUT: guardado en bloque de la convocatoria (Fase 2) ──────────────────────
export async function PUT(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      event_id?: string
      decisions?: { player_id: string; call_up_status: 'convocado' | 'no_convocado' | 'pendiente'; role?: string | null }[]
      // Jornada completa: un jugador puede moverse de categoría, así que las
      // decisiones cruzan varios eventos y se guardan de una.
      assignments?: {
        event_id: string
        player_id: string
        call_up_status: 'convocado' | 'no_convocado' | 'pendiente'
        role?: string | null
        sort_order?: number | null
      }[]
    }

    if (Array.isArray(body.assignments)) {
      return await saveAssignments(supabase, user.id, body.assignments)
    }

    if (!body.event_id || !Array.isArray(body.decisions)) {
      return NextResponse.json({ error: 'event_id y decisions requeridos' }, { status: 400 })
    }

    const { data: event } = await supabase
      .from('club_events').select('id, club_id').eq('id', body.event_id).maybeSingle()
    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const isStaff = await isStaffForClub(supabase, user.id, event.club_id as string)
    if (!isStaff) return NextResponse.json({ error: 'Sin permiso para convocar' }, { status: 403 })

    const valid = ['convocado', 'no_convocado', 'pendiente']
    const now = new Date().toISOString()
    const rows = body.decisions
      .filter((d) => d.player_id && valid.includes(d.call_up_status))
      .map((d) => ({
        event_id:           body.event_id,
        player_id:          d.player_id,
        call_up_status:     d.call_up_status,
        call_up_decided_at: now,
        call_up_decided_by: user.id,
      }))

    if (rows.length === 0) return NextResponse.json({ error: 'Nada que guardar' }, { status: 400 })

    // Upsert: actualiza call_up_status sin tocar la disponibilidad ya declarada.
    const { error } = await supabase
      .from('event_call_ups')
      .upsert(rows, { onConflict: 'event_id,player_id' })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const convocados = rows.filter((r) => r.call_up_status === 'convocado').length
    return NextResponse.json({ ok: true, saved: rows.length, convocados })
  } catch (err) {
    console.error('[club/callup PUT]', err)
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
