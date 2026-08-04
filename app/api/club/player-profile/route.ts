/**
 * GET /api/club/player-profile?player_id=xxx
 *
 * Devuelve el perfil completo de un jugador: datos del player + datos del
 * client vinculado (sesiones, rutina actual, stats).
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ensurePlayerClientLink } from '@/lib/club/player-client-link'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function ensureTrainerProfile(
  supabase: ReturnType<typeof getAdmin>,
  user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> },
) {
  const displayName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name :
    typeof user.user_metadata?.name === 'string' ? user.user_metadata.name :
    user.email?.split('@')[0] ||
    'Coach'

  const { error } = await supabase
    .from('trainers')
    .upsert({
      id: user.id,
      name: displayName,
      email: user.email ?? '',
      role: 'coach_solo',
      plan: 'free',
    }, { onConflict: 'id', ignoreDuplicates: true })

  return error
}

// Columnas de players que pueden no existir en la DB si una migración aún no
// se corrió a mano. Se descartan adaptivamente para no romper el update.
const PLAYER_STRIPPABLE = new Set([
  'email', 'whatsapp', 'training_days_per_week', 'notes', 'goal',
  'document_type', 'document_number', 'identification_number',
  'jersey_number', 'playing_position',
  'federation_status', 'federation_id', 'federation_expiry',
])

function missingColumnName(err: { message?: string } | null): string | null {
  if (!err?.message) return null
  const match = err.message.match(/Could not find the '(\w+)' column/i)
  return match?.[1] ?? null
}

/** UPDATE de players que descarta columnas inexistentes y reintenta. */
async function updatePlayerAdaptive(
  supabase: ReturnType<typeof getAdmin>,
  playerId: string,
  patch: Record<string, unknown>,
) {
  let current = { ...patch }
  for (let i = 0; i < 10; i++) {
    const { error } = await supabase.from('players').update(current).eq('id', playerId)
    if (!error) return { error: null }

    const col = missingColumnName(error)
    if (col && PLAYER_STRIPPABLE.has(col) && col in current) {
      const next = { ...current }
      delete next[col]
      current = next
      continue
    }
    return { error }
  }
  return { error: { message: 'update_player: demasiados reintentos por columnas faltantes' } }
}

function cleanText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function cleanEmail(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim().toLowerCase() : null
}

function cleanSmallInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const num = Number(value)
  if (!Number.isFinite(num)) return null
  return Math.trunc(num)
}

type TrainingLoadEntry = {
  id: string
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
  comments: string | null
  source?: 'routine' | 'calendar'
  event_type?: string | null
  event_title?: string | null
  feeling?: number | null
}

type ClubEventRef = { title: string | null; type: string | null }

type EventCheckinRow = {
  id: string
  event_type: string
  rpe: number | null
  feeling: number | null
  note: string | null
  status: string
  responded_at: string
  club_events: ClubEventRef | ClubEventRef[] | null
}

function clubEventRef(value: EventCheckinRow['club_events']): ClubEventRef | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value
}

function mergeTrainingLoadEntries(
  sessions: TrainingLoadEntry[],
  checkins: EventCheckinRow[],
): TrainingLoadEntry[] {
  const routineEntries = sessions.map((session) => ({ ...session, source: 'routine' as const }))
  const calendarEntries = checkins
    .filter((checkin) => checkin.status === 'responded')
    .map((checkin) => {
      const event = clubEventRef(checkin.club_events)
      return {
        id: `event-checkin:${checkin.id}`,
        logged_at: checkin.responded_at,
        rpe: checkin.rpe,
        duration_minutes: null,
        comments: checkin.note,
        source: 'calendar' as const,
        event_type: event?.type ?? checkin.event_type,
        event_title: event?.title ?? null,
        feeling: checkin.feeling,
      }
    })

  return [...routineEntries, ...calendarEntries]
    .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime())
}

const ROLES_WITH_EDIT_ROSTER = ['head_coach', 'club_admin']

async function getAccess(
  supabase: ReturnType<typeof getAdmin>,
  userId: string,
  clubId: string,
): Promise<{ canAccess: boolean; canEditRoster: boolean }> {
  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', userId)
    .maybeSingle()

  if (trainer?.is_superadmin) {
    return { canAccess: true, canEditRoster: true }
  }

  // Se consultan membresía y squad_staff en paralelo. El acceso lo da cualquiera
  // de los dos; el permiso de edición lo da el rol admin O el flag can_edit_roster
  // del squad. Antes esta función cortaba en la membresía e ignoraba squad_staff,
  // así que un strength_coach con can_edit_roster:true podía AGREGAR jugadores
  // (endpoint /players sí miraba squad_staff) pero no EDITARLOS. Ahora coinciden.
  const [{ data: membership }, { data: staff }] = await Promise.all([
    supabase
      .from('workspace_memberships')
      .select('role')
      .eq('user_id', userId)
      .eq('workspace_type', 'club')
      .eq('workspace_id', clubId)
      .maybeSingle(),
    supabase
      .from('squad_staff')
      .select('can_edit_roster, squads!inner(club_id)')
      .eq('user_id', userId)
      .eq('squads.club_id', clubId)
      .limit(1)
      .maybeSingle(),
  ])

  if (!membership && !staff) {
    return { canAccess: false, canEditRoster: false }
  }

  const canEditRoster =
    ROLES_WITH_EDIT_ROSTER.includes(membership?.role ?? '') || !!staff?.can_edit_roster

  return { canAccess: true, canEditRoster }
}

const PLAYER_SELECT = [
  'id',
  'user_id',
  'club_id',
  'full_name',
  'email',
  'whatsapp',
  'training_days_per_week',
  'notes',
  'goal',
  'jersey_number',
  'playing_position',
  'player_status',
  'federation_status',
  'federation_id',
  'federation_expiry',
  'current_squad_id',
  'client_id',
  'document_type',
  'document_number',
  'identification_number',
].join(', ')

type PlayerProfileRow = {
  id: string
  user_id: string | null
  club_id: string
  full_name: string
  email: string | null
  whatsapp: string | null
  training_days_per_week: number | null
  notes: string | null
  goal: string | null
  jersey_number: number | null
  playing_position: string | null
  player_status: string
  federation_status: string | null
  federation_id: string | null
  federation_expiry: string | null
  current_squad_id: string
  client_id: string | null
  document_type: string | null
  document_number: string | null
  identification_number: string | null
}

// Columnas del cliente que pueden no existir según la instancia (ej:
// training_days_per_week — error 42703 documentado). Nunca descartar 'id'.
const CLIENT_COLS = [
  'id', 'name', 'email', 'whatsapp', 'training_days_per_week',
  'created_at', 'current_routine_name', 'notes',
]

function missingClientColumn(err: { message?: string } | null): string | null {
  if (!err?.message) return null
  // Postgres 42703 (SELECT): 'column "x" does not exist' | 'column clients.x does not exist'
  const m1 = err.message.match(/column\s+(?:\w+\.)?"?(\w+)"?\s+does not exist/i)
  if (m1) return m1[1]!
  // PostgREST schema cache (INSERT/UPDATE): "Could not find the 'x' column"
  const m2 = err.message.match(/Could not find the '(\w+)' column/i)
  return m2?.[1] ?? null
}

/** SELECT de un cliente que descarta columnas inexistentes y reintenta. */
async function selectClientAdaptive(
  supabase: ReturnType<typeof getAdmin>,
  clientId: string,
): Promise<Record<string, unknown> | null> {
  let cols = [...CLIENT_COLS]
  for (let i = 0; i < 8; i++) {
    const { data, error } = await supabase
      .from('clients')
      .select(cols.join(', '))
      .eq('id', clientId)
      .maybeSingle()

    if (!error) return data as Record<string, unknown> | null

    const col = missingClientColumn(error)
    if (col && col !== 'id' && cols.includes(col)) {
      cols = cols.filter((c) => c !== col)
      continue
    }
    console.error('[club/player-profile] select client error (fallback a columnas seguras):', error)
    break
  }

  // Fallback garantizado: sin la columna riesgosa (training_days_per_week, 42703
  // documentado). Trae todo lo demás, incluido current_routine_name (la rutina).
  const safeCols = CLIENT_COLS.filter((c) => c !== 'training_days_per_week')
  const { data } = await supabase
    .from('clients')
    .select(safeCols.join(', '))
    .eq('id', clientId)
    .maybeSingle()
  return (data as Record<string, unknown> | null) ?? null
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const playerId = req.nextUrl.searchParams.get('player_id')

    if (!playerId) {
      return NextResponse.json({ error: 'player_id requerido' }, { status: 400 })
    }

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: playerData, error: playerErr } = await supabase
      .from('players')
      .select(PLAYER_SELECT)
      .eq('id', playerId)
      .maybeSingle()

    if (playerErr || !playerData) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })
    }
    const player = playerData as unknown as PlayerProfileRow

    const access = await getAccess(supabase, user.id, player.club_id)
    if (!access.canAccess) {
      return NextResponse.json({ error: 'Sin acceso a este jugador' }, { status: 403 })
    }

    let clientId = typeof player.client_id === 'string' ? player.client_id : null

    if (!clientId) {
      const trainerProfileErr = await ensureTrainerProfile(supabase, user)
      if (trainerProfileErr) {
        console.error('[club/player-profile] ensure trainer profile:', trainerProfileErr)
        return NextResponse.json({ error: trainerProfileErr.message }, { status: 500 })
      }

      const { data: clientLink, error: clientErr } = await ensurePlayerClientLink(supabase, {
        trainerId:           user.id,
        fullName:            player.full_name,
        email:               player.email ?? null,
        whatsapp:            player.whatsapp ?? null,
        trainingDaysPerWeek: player.training_days_per_week ?? null,
        notes:               player.notes ?? null,
      })

      if (clientErr || !clientLink) {
        console.error('[club/player-profile] create linked client:', clientErr)
        return NextResponse.json({ player, client: null, sessions: [], assignment: null, totalSessions: 0 })
      }

      clientId = clientLink.clientId
      await supabase
        .from('players')
        .update({ client_id: clientId, user_id: clientLink.userId })
        .eq('id', player.id)
    }

    let client = await selectClientAdaptive(supabase, clientId)

    // Self-heal: client_id apunta a un cliente inexistente (duplicado limpiado o
    // borrado). Re-vincular al cliente real por email/usuario — con ilike encuentra
    // emails guardados con mayúsculas. Sin esto, queda "Sin perfil vinculado"
    // aunque el dato real exista en otro cliente.
    if (!client) {
      const relinkErr = await ensureTrainerProfile(supabase, user)
      if (!relinkErr) {
        const { data: relink } = await ensurePlayerClientLink(supabase, {
          trainerId:           user.id,
          fullName:            player.full_name,
          email:               player.email ?? null,
          whatsapp:            player.whatsapp ?? null,
          trainingDaysPerWeek: player.training_days_per_week ?? null,
          notes:               player.notes ?? null,
        })
        if (relink) {
          clientId = relink.clientId
          await supabase
            .from('players')
            .update({ client_id: clientId, user_id: relink.userId })
            .eq('id', player.id)
          client = await selectClientAdaptive(supabase, clientId)
        }
      }
    }

    if (!client) {
      return NextResponse.json({ player, client: null, sessions: [], assignment: null, totalSessions: 0 })
    }

    const { count: totalRoutineSessions } = await supabase
      .from('session_logs')
      .select('*', { count: 'exact', head: true })
      .eq('client_id', clientId)

    const { data: sessions } = await supabase
      .from('session_logs')
      .select('id, logged_at, rpe, duration_minutes, comments')
      .eq('client_id', clientId)
      .order('logged_at', { ascending: false })
      .limit(84)

    const { count: totalCalendarCheckins } = await supabase
      .from('event_checkins')
      .select('*', { count: 'exact', head: true })
      .eq('player_id', player.id)
      .eq('status', 'responded')

    const { data: checkins } = await supabase
      .from('event_checkins')
      .select('id, event_type, rpe, feeling, note, status, responded_at, club_events(title, type)')
      .eq('player_id', player.id)
      .eq('status', 'responded')
      .order('responded_at', { ascending: false })
      .limit(84)

    const trainingLoadEntries = mergeTrainingLoadEntries(
      (sessions ?? []) as TrainingLoadEntry[],
      (checkins ?? []) as unknown as EventCheckinRow[],
    ).slice(0, 84)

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

    if (!assignment && client.current_routine_name) {
      assignment = {
        routine_id: '',
        assigned_at: String(client.created_at ?? ''),
        routine_name: String(client.current_routine_name),
      }
    }

    return NextResponse.json({
      player,
      client,
      sessions: trainingLoadEntries,
      assignment,
      totalSessions: (totalRoutineSessions ?? 0) + (totalCalendarCheckins ?? 0),
    })
  } catch (err) {
    console.error('[club/player-profile]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const playerId = req.nextUrl.searchParams.get('player_id')

    if (!playerId) {
      return NextResponse.json({ error: 'player_id requerido' }, { status: 400 })
    }

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      notes?: string | null
      /**
       * Cambio de estado suelto (semáforo), sin tocar el resto del jugador.
       * Lo usa el feed de comentarios del dashboard: llega desde "me tiró el
       * isquio" y solo quiere marcarlo en recuperación. Mandar un `profile`
       * parcial no sirve — abajo el patch reescribe notas, ficha y camiseta
       * con los valores que vengan, y los ausentes quedarían en null.
       */
      player_status?: string
      profile?: {
        full_name?: string
        email?: string | null
        whatsapp?: string | null
        training_days_per_week?: number | null
        notes?: string | null
        goal?: string | null
        document_type?: string | null
        document_number?: string | null
        jersey_number?: number | null
        playing_position?: string | null
        player_status?: string | null
        current_squad_id?: string | null
        federation_status?: string | null
        federation_id?: string | null
        federation_expiry?: string | null
      }
    }
    const wantsProfileUpdate = !!body?.profile
    const wantsStatusUpdate = !wantsProfileUpdate && typeof body?.player_status === 'string'
    const wantsNotesUpdate = !wantsProfileUpdate && !wantsStatusUpdate
      && Object.prototype.hasOwnProperty.call(body ?? {}, 'notes')

    if (!wantsProfileUpdate && !wantsNotesUpdate && !wantsStatusUpdate) {
      return NextResponse.json({ error: 'No hay cambios para guardar.' }, { status: 400 })
    }

    const { data: playerData, error: playerErr } = await supabase
      .from('players')
      .select(PLAYER_SELECT)
      .eq('id', playerId)
      .maybeSingle()

    if (playerErr || !playerData) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })
    }
    const player = playerData as unknown as PlayerProfileRow

    const access = await getAccess(supabase, user.id, player.club_id)
    if (!access.canAccess) {
      return NextResponse.json({ error: 'Sin acceso a este jugador' }, { status: 403 })
    }
    if (wantsProfileUpdate && !access.canEditRoster) {
      return NextResponse.json({ error: 'Sin permiso para editar datos del jugador.' }, { status: 403 })
    }
    if (wantsNotesUpdate && !access.canEditRoster) {
      return NextResponse.json({ error: 'Sin permiso para editar las notas.' }, { status: 403 })
    }
    if (wantsStatusUpdate && !access.canEditRoster) {
      return NextResponse.json({ error: 'Sin permiso para cambiar el estado del jugador.' }, { status: 403 })
    }

    let clientId = typeof player.client_id === 'string' ? player.client_id : null

    if (!clientId) {
      const trainerProfileErr = await ensureTrainerProfile(supabase, user)
      if (trainerProfileErr) {
        return NextResponse.json({ error: trainerProfileErr.message }, { status: 500 })
      }

      const { data: clientLink, error: clientErr } = await ensurePlayerClientLink(supabase, {
        trainerId:           user.id,
        fullName:            player.full_name,
        email:               player.email ?? null,
        whatsapp:            player.whatsapp ?? null,
        trainingDaysPerWeek: player.training_days_per_week ?? null,
        notes:               player.notes ?? null,
      })

      if (clientErr || !clientLink) {
        return NextResponse.json({ error: clientErr?.message ?? 'No se pudo crear el perfil del alumno.' }, { status: 500 })
      }

      clientId = clientLink.clientId
      await supabase
        .from('players')
        .update({ client_id: clientId, user_id: clientLink.userId })
        .eq('id', player.id)
    }

    if (wantsProfileUpdate) {
      const profile = body.profile ?? {}
      // Los datos personales (nombre, email, whatsapp, documento) son solo
      // vista para el staff del club: una vez cargados, únicamente el atleta
      // los edita desde su app. Ignoramos lo que llegue en esos campos.
      // training_days_per_week ya no se toca desde el club: los días de
      // entrenamiento los fija el calendario, no un número por jugador.
      const jerseyNumber = cleanSmallInt(profile.jersey_number)
      const playingPosition = cleanText(profile.playing_position)
      const notes = cleanText(profile.notes)
      const goal = cleanText(profile.goal)

      // Ficha / fichaje federativo
      const FED_STATUSES = new Set(['vigente', 'vencida', 'tramite', 'sin_ficha'])
      const federationStatus = FED_STATUSES.has(profile.federation_status ?? '')
        ? profile.federation_status!
        : 'sin_ficha'
      const federationId = cleanText(profile.federation_id)
      const federationExpiry = cleanText(profile.federation_expiry) // 'YYYY-MM-DD' | null

      const currentSquadId = cleanText(profile.current_squad_id)

      // Estado operativo del jugador (semáforo). Si llega un valor inválido o
      // ausente, no tocamos la columna para no pisar el estado actual.
      const PLAYER_STATUSES = new Set([
        'disponible', 'disponible_restriccion', 'lesionado',
        'recuperacion', 'suspendido', 'ausente', 'no_seleccionado',
      ])
      const playerStatus = PLAYER_STATUSES.has(profile.player_status ?? '')
        ? profile.player_status!
        : null

      const playerPatch: Record<string, unknown> = {
        notes,
        goal,
        jersey_number:          jerseyNumber,
        playing_position:       playingPosition,
        federation_status:      federationStatus,
        federation_id:          federationId,
        federation_expiry:      federationExpiry,
      }
      if (playerStatus) playerPatch.player_status = playerStatus

      if (currentSquadId) {
        // Verificar que el squad pertenezca al mismo club
        const { data: squadCheck } = await supabase
          .from('squads')
          .select('id')
          .eq('id', currentSquadId)
          .eq('club_id', player.club_id)
          .maybeSingle()
        if (squadCheck) playerPatch.current_squad_id = currentSquadId
      }

      const { error: playerUpdateErr } = await updatePlayerAdaptive(supabase, player.id, playerPatch)

      if (playerUpdateErr) {
        return NextResponse.json({ error: playerUpdateErr.message }, { status: 500 })
      }

      const { error: clientUpdateErr } = await supabase
        .from('clients')
        .update({ notes })
        .eq('id', clientId)

      if (clientUpdateErr) {
        return NextResponse.json({ error: clientUpdateErr.message }, { status: 500 })
      }
    }

    // Cambio de estado-solo (no pisa el resto de los campos del jugador).
    if (wantsStatusUpdate) {
      const PLAYER_STATUSES = new Set([
        'disponible', 'disponible_restriccion', 'lesionado',
        'recuperacion', 'suspendido', 'ausente',
      ])
      const nextStatus = body.player_status ?? ''
      if (!PLAYER_STATUSES.has(nextStatus)) {
        return NextResponse.json({ error: 'Estado inválido.' }, { status: 400 })
      }
      const { error: statusErr } = await updatePlayerAdaptive(
        supabase, player.id, { player_status: nextStatus },
      )
      if (statusErr) return NextResponse.json({ error: statusErr.message }, { status: 500 })
    }

    // Guardado de notas-solo (no pisa el resto de los campos del jugador).
    if (wantsNotesUpdate) {
      const notes = cleanText(body.notes)
      const { error: pErr } = await updatePlayerAdaptive(supabase, player.id, { notes })
      if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 })
      await supabase.from('clients').update({ notes }).eq('id', clientId)
    }

    const [{ data: updatedPlayer }, client] = await Promise.all([
      supabase
        .from('players')
        .select(PLAYER_SELECT)
        .eq('id', player.id)
        .maybeSingle(),
      selectClientAdaptive(supabase, clientId),
    ])

    return NextResponse.json({ ok: true, player: updatedPlayer, client })
  } catch (err) {
    console.error('[club/player-profile PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
