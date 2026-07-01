/**
 * GET  /api/club/events?club_id=xxx[&from=ISO&to=ISO&squad_id=xxx&type=partido]
 *   Devuelve los eventos visibles para el usuario autenticado, filtrados por rango.
 *   Para staff: todos los eventos del club.
 *   Para jugadores (user_id en players): solo los visibles según get_visible_events.
 *
 * POST /api/club/events
 *   Crea un evento nuevo. Valida que el usuario tenga el permiso correspondiente
 *   (can_create_match_events, can_create_training_events, etc.) según el type.
 *
 * PATCH /api/club/events?event_id=xxx
 *   Actualiza un evento existente. Mismo check de permisos que POST.
 *
 * DELETE /api/club/events?event_id=xxx
 *   Elimina un evento. Solo staff con permiso de creación del tipo o superadmin.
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

async function getAuthUser(req: NextRequest) {
  const supabase = getAdmin()
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return { user: null, supabase }
  const { data: { user } } = await supabase.auth.getUser(token)
  return { user, supabase }
}

async function syncMatchAvailability(
  supabase: ReturnType<typeof getAdmin>,
  eventId: string,
  markOpened = false,
) {
  const { error } = await supabase.rpc('sync_event_availability_callups', {
    p_event_id: eventId,
    p_mark_opened: markOpened,
  })

  if (error) {
    console.error('[club/events] sync availability error:', error)
  }

  return error
}

// Mapea tipo de evento al permiso requerido en squad_staff
const EVENT_TYPE_PERMISSION: Record<string, string> = {
  partido:        'can_create_match_events',
  entrenamiento:  'can_create_training_events',
  gimnasio:       'can_create_gym_events',
  viaje:          'can_create_travel_events',
  fisio:          'can_create_training_events', // kine usa el mismo flag por ahora
  institucional:  'can_create_institutional_events',
}

const EVENT_UPDATE_FIELDS = new Set([
  'squad_id',
  'type',
  'title',
  'description',
  'starts_at',
  'ends_at',
  'location',
  'opponent',
  'is_home',
  'venue_address',
  'competition',
  'departure_time',
  'return_time',
  'transport_details',
  'availability_window_days',
  'plan_items',
])

function normalizeVideoUrl(value: unknown) {
  if (typeof value !== 'string') return ''
  const raw = value.trim()
  if (!raw) return ''
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function normalizePlanItems(value: unknown) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const row = item as Record<string, unknown>
      const activity = typeof row.activity === 'string' ? row.activity.trim() : ''
      if (!activity) return null
      return {
        id: typeof row.id === 'string' ? row.id : crypto.randomUUID(),
        duration: typeof row.duration === 'string' ? row.duration.trim() : '',
        activity,
        group: typeof row.group === 'string' ? row.group.trim() : '',
        notes: typeof row.notes === 'string' ? row.notes.trim() : '',
        video_url: normalizeVideoUrl(row.video_url),
      }
    })
    .filter(Boolean)
    .slice(0, 40)
}

function hasExplicitTimeZone(value: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
}

function dateTimeLocalToUtcIso(value: string, offsetMinutes: unknown): string | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/)
  const offset = typeof offsetMinutes === 'number' && Number.isFinite(offsetMinutes) ? offsetMinutes : null
  if (!match || offset == null) return null
  const [, y, mo, d, h, mi, s] = match
  const utcMs = Date.UTC(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(s ?? '0'),
  ) + offset * 60_000
  return new Date(utcMs).toISOString()
}

function normalizeDateTime(value: unknown, offsetMinutes?: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value !== 'string') return null
  if (!hasExplicitTimeZone(value)) {
    return dateTimeLocalToUtcIso(value, offsetMinutes)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

async function checkStaffPermission(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  clubId: string,
  eventType: string,
) {
  // Superadmin bypasea todo
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', userId).maybeSingle()
  if (trainer?.is_superadmin) return true

  const permColumn = EVENT_TYPE_PERMISSION[eventType]
  if (!permColumn) return false

  const { data } = await supabase
    .from('squad_staff')
    .select(`id, ${permColumn}`)
    .eq('user_id', userId)
    .eq(permColumn, true)
    .limit(1)
    .maybeSingle()

  // Verificamos que pertenezca al mismo club
  if (!data) return false

  // Obtener squad del staff y verificar club_id
  const { data: ss } = await supabase
    .from('squad_staff')
    .select('squad_id, squads!inner(club_id)')
    .eq('user_id', userId)
    .eq(permColumn, true)
    .limit(1)
    .maybeSingle()

  const squadClubId = (ss as { squads: { club_id: string } } | null)?.squads?.club_id
  return squadClubId === clubId
}

// ── GET ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const sp = req.nextUrl.searchParams
    const clubId   = sp.get('club_id')
    const from     = sp.get('from')   // ISO date string
    const to       = sp.get('to')     // ISO date string
    const squadId  = sp.get('squad_id')
    const typeFilter = sp.get('type')

    if (!clubId) return NextResponse.json({ error: 'club_id requerido' }, { status: 400 })

    // Verificar membresía al club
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

    // Filtrar en Postgres evita traer todo el historial del club por cada mes.
    const { data: events, error } = await supabase
      .rpc('get_visible_events_range', {
        p_user_id: user.id,
        p_club_id: clubId,
        p_from: from || null,
        p_to: to || null,
        p_squad_id: squadId || null,
        p_type: typeFilter || null,
      })

    if (error) {
      console.error('[club/events GET] rpc error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    let filtered = (events ?? []) as Record<string, unknown>[]

    // Filtros opcionales
    if (from) filtered = filtered.filter((e) => new Date(e.starts_at as string) >= new Date(from))
    if (to)   filtered = filtered.filter((e) => new Date(e.starts_at as string) <= new Date(to))
    if (squadId) filtered = filtered.filter((e) => e.squad_id === squadId || e.squad_id === null)
    if (typeFilter) filtered = filtered.filter((e) => e.type === typeFilter)

    // Ordenar cronológicamente
    filtered.sort((a, b) =>
      new Date(a.starts_at as string).getTime() - new Date(b.starts_at as string).getTime()
    )

    // Para cada evento tipo partido, traer resumen de call_ups
    const partidoIds = filtered
      .filter((e) => e.type === 'partido')
      .map((e) => e.id as string)

    let callUpSummary: Record<string, { convocados: number; confirmados: number; sin_responder: number }> = {}

    if (partidoIds.length > 0) {
      const { data: callUps } = await supabase
        .from('event_call_ups')
        .select('event_id, call_up_status, status')
        .in('event_id', partidoIds)

      for (const cu of (callUps ?? []) as { event_id: string; call_up_status: string; status: string | null }[]) {
        if (cu.call_up_status !== 'convocado') continue
        const s = callUpSummary[cu.event_id] ?? { convocados: 0, confirmados: 0, sin_responder: 0 }
        s.convocados++
        if (cu.status === 'confirmado') s.confirmados++
        else s.sin_responder++
        callUpSummary[cu.event_id] = s
      }
    }

    // Resumen de check-ins (Pulse) para eventos deportivos.
    // Los check-ins se guardan keyed por el evento de cierre del bloque.
    const sportingIds = filtered
      .filter((e) => e.type === 'entrenamiento' || e.type === 'partido')
      .map((e) => e.id as string)

    type CheckinEntry = { player: string; rpe: number | null; feeling: number | null; note: string | null }
    type CheckinSummary = { responded: number; avg_rpe: number | null; avg_feeling: number | null; entries: CheckinEntry[] }
    const checkinSummary: Record<string, CheckinSummary> = {}

    if (sportingIds.length > 0) {
      const { data: checkins } = await supabase
        .from('event_checkins')
        .select('last_event_id, rpe, feeling, note, players(full_name)')
        .in('last_event_id', sportingIds)
        .eq('status', 'responded')

      type Row = { last_event_id: string; rpe: number | null; feeling: number | null; note: string | null; players: { full_name: string } | null }
      for (const c of (checkins ?? []) as unknown as Row[]) {
        const s = checkinSummary[c.last_event_id] ?? { responded: 0, avg_rpe: null, avg_feeling: null, entries: [] }
        s.entries.push({ player: c.players?.full_name ?? 'Jugador', rpe: c.rpe, feeling: c.feeling, note: c.note })
        s.responded++
        checkinSummary[c.last_event_id] = s
      }
      // Promedios
      for (const id of Object.keys(checkinSummary)) {
        const s = checkinSummary[id]!
        const rpes = s.entries.map((e) => e.rpe).filter((v): v is number => v != null)
        const fes  = s.entries.map((e) => e.feeling).filter((v): v is number => v != null)
        s.avg_rpe     = rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 10) / 10 : null
        s.avg_feeling = fes.length  ? Math.round((fes.reduce((a, b) => a + b, 0) / fes.length) * 10) / 10  : null
      }
    }

    const result = filtered.map((e) => ({
      ...e,
      call_up_summary: callUpSummary[e.id as string] ?? null,
      checkin_summary: checkinSummary[e.id as string] ?? null,
    }))

    return NextResponse.json({ events: result })
  } catch (err) {
    console.error('[club/events GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── POST ────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      club_id:    string
      squad_id?:  string | null
      type:       string
      title:      string
      description?: string | null
      starts_at:  string
      ends_at?:   string | null
      starts_at_offset_minutes?: number | null
      ends_at_offset_minutes?: number | null
      time_zone?: string | null
      location?:  string | null
      // partido
      opponent?:       string | null
      is_home?:        boolean | null
      venue_address?:  string | null
      competition?:    string | null
      // viaje
      departure_time?:    string | null
      return_time?:       string | null
      transport_details?: string | null
      plan_items?: unknown
      // disponibilidad
      availability_window_days?: number
    }

    const { club_id, type, title, starts_at } = body
    if (!club_id || !type || !title?.trim() || !starts_at) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 })
    }

    const normalizedStartsAt = normalizeDateTime(starts_at, body.starts_at_offset_minutes)
    const normalizedEndsAt = normalizeDateTime(body.ends_at, body.ends_at_offset_minutes)
    if (!normalizedStartsAt) {
      return NextResponse.json({ error: 'Fecha de inicio inválida' }, { status: 400 })
    }
    if (body.ends_at && !normalizedEndsAt) {
      return NextResponse.json({ error: 'Fecha de fin inválida' }, { status: 400 })
    }
    if (normalizedEndsAt && new Date(normalizedEndsAt).getTime() < new Date(normalizedStartsAt).getTime()) {
      return NextResponse.json({ error: 'La fecha de fin no puede ser anterior al inicio' }, { status: 400 })
    }

    const hasPermission = await checkStaffPermission(supabase, user.id, club_id, type)
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para crear este tipo de evento' }, { status: 403 })
    }

    const { data: event, error } = await supabase
      .from('club_events')
      .insert({
        club_id,
        squad_id:   body.squad_id   ?? null,
        type,
        title:      title.trim(),
        description: body.description?.trim() || null,
        starts_at:  normalizedStartsAt,
        ends_at:    normalizedEndsAt,
        location:   body.location   ?? null,
        opponent:   body.opponent   ?? null,
        is_home:    body.is_home    ?? null,
        venue_address:  body.venue_address  ?? null,
        competition:    body.competition    ?? null,
        departure_time:    body.departure_time    ?? null,
        return_time:       body.return_time       ?? null,
        transport_details: body.transport_details ?? null,
        availability_window_days: body.availability_window_days ?? 2,
        plan_items: normalizePlanItems(body.plan_items),
        created_by: user.id,
      })
      .select()
      .single()

    if (error) {
      console.error('[club/events POST]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // En entrenamiento la disponibilidad abre apenas se crea (mark_opened=true);
    // en partido abre N días antes según availability_opens_at.
    const syncError = await syncMatchAvailability(supabase, event.id as string, type === 'entrenamiento')
    if (syncError) return NextResponse.json({ error: syncError.message }, { status: 500 })

    // Aviso push al plantel (best-effort — no bloquea la creación del evento).
    if (type === 'partido' || type === 'entrenamiento') {
      try {
        const { data: callUps } = await supabase
          .from('event_call_ups')
          .select('players!inner(user_id, client_id)')
          .eq('event_id', event.id)

        const rows = (callUps ?? []) as unknown as {
          players: { user_id: string | null; client_id: string | null } | null
        }[]
        const directUserIds = rows.map((r) => r.players?.user_id).filter(Boolean) as string[]
        const clientIds = Array.from(new Set(rows
          .filter((r) => !r.players?.user_id && r.players?.client_id)
          .map((r) => r.players!.client_id!)))

        let linkedUserIds: string[] = []
        if (clientIds.length > 0) {
          const { data: clients } = await supabase
            .from('clients')
            .select('user_id')
            .in('id', clientIds)
          linkedUserIds = ((clients ?? []) as { user_id: string | null }[])
            .map((c) => c.user_id)
            .filter(Boolean) as string[]
        }

        const userIds = Array.from(new Set([...directUserIds, ...linkedUserIds]))

        if (userIds.length > 0) {
          const title = type === 'partido'
            ? `⚽ Nuevo partido${event.opponent ? ` vs ${event.opponent}` : ''}`
            : '🏋️ Nuevo entrenamiento'
          const push = await sendPushToUsers(userIds, {
            title,
            body: '¿Vas a estar? Tocá para responder tu disponibilidad.',
            url:  `/e/${event.id}`,
            tag:  `event-${event.id}`,
          })
          if (push.sentUserIds.length > 0) {
            await supabase.from('event_notifications_sent').upsert(
              push.sentUserIds.map((uid) => ({
                event_id: event.id,
                user_id: uid,
                notification_type: 'disponibilidad_abierta',
              })),
              { onConflict: 'event_id,user_id,notification_type' },
            )
          }
        }
      } catch (e) {
        console.error('[club/events POST] push notify:', e)
      }
    }

    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[club/events POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── PATCH ───────────────────────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: existing } = await supabase
      .from('club_events').select('club_id, type, starts_at, ends_at').eq('id', eventId).maybeSingle()
    if (!existing) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const hasPermission = await checkStaffPermission(
      supabase, user.id, existing.club_id as string, existing.type as string
    )
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para editar este evento' }, { status: 403 })
    }

    const body = await req.json() as Record<string, unknown>
    const nextType = typeof body.type === 'string' ? body.type : existing.type as string
    if (nextType !== existing.type) {
      const canUseNextType = await checkStaffPermission(
        supabase, user.id, existing.club_id as string, nextType
      )
      if (!canUseNextType) {
        return NextResponse.json({ error: 'Sin permiso para cambiar a este tipo de evento' }, { status: 403 })
      }
    }

    const update: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(body)) {
      if (!EVENT_UPDATE_FIELDS.has(key)) continue
      update[key] = key === 'plan_items' ? normalizePlanItems(value) : value
    }

    if ('starts_at' in update) {
      const normalizedStartsAt = normalizeDateTime(update.starts_at, body.starts_at_offset_minutes)
      if (!normalizedStartsAt) return NextResponse.json({ error: 'Fecha de inicio inválida' }, { status: 400 })
      update.starts_at = normalizedStartsAt
    }
    if ('ends_at' in update) {
      const normalizedEndsAt = normalizeDateTime(update.ends_at, body.ends_at_offset_minutes)
      if (update.ends_at && !normalizedEndsAt) return NextResponse.json({ error: 'Fecha de fin inválida' }, { status: 400 })
      update.ends_at = normalizedEndsAt
    }
    const compareStartsAt = typeof update.starts_at === 'string' ? update.starts_at : existing.starts_at as string
    const compareEndsAt = typeof update.ends_at === 'string' ? update.ends_at : existing.ends_at as string | null
    if (compareEndsAt) {
      if (new Date(compareEndsAt).getTime() < new Date(compareStartsAt).getTime()) {
        return NextResponse.json({ error: 'La fecha de fin no puede ser anterior al inicio' }, { status: 400 })
      }
    }

    if (typeof update.title === 'string') update.title = update.title.trim()
    if (typeof update.description === 'string') update.description = update.description.trim() || null
    if (typeof update.location === 'string') update.location = update.location.trim() || null
    if (typeof update.opponent === 'string') update.opponent = update.opponent.trim() || null
    if (typeof update.competition === 'string') update.competition = update.competition.trim() || null

    const { data: event, error } = await supabase
      .from('club_events').update(update).eq('id', eventId).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const syncError = await syncMatchAvailability(supabase, eventId)
    if (syncError) return NextResponse.json({ error: syncError.message }, { status: 500 })

    return NextResponse.json({ ok: true, event })
  } catch (err) {
    console.error('[club/events PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── DELETE ───────────────────────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  try {
    const { user, supabase } = await getAuthUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: existing } = await supabase
      .from('club_events').select('club_id, type').eq('id', eventId).maybeSingle()
    if (!existing) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const hasPermission = await checkStaffPermission(
      supabase, user.id, existing.club_id as string, existing.type as string
    )
    if (!hasPermission) {
      return NextResponse.json({ error: 'Sin permiso para eliminar este evento' }, { status: 403 })
    }

    const { error } = await supabase.from('club_events').delete().eq('id', eventId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[club/events DELETE]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
