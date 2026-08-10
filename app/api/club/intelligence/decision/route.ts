/**
 * POST /api/club/intelligence/decision
 *
 * Cierra el ciclo: la persona decide sobre un caso de atención, Blox ejecuta la
 * acción aprobada y guarda la cadena completa —señal, decisión, acción y
 * resultado real— en `intelligence_decisions`.
 *
 * Tres reglas que gobiernan este endpoint:
 *
 *  1. **La policy se resuelve acá, siempre.** El cliente decide qué botones
 *     pinta, no qué puede ejecutar. Un POST directo tiene que chocar contra las
 *     mismas paredes que la UI.
 *  2. **Se guarda el resultado REAL.** Si el push no llegó a nadie, la fila
 *     dice `fallida` y el motivo. Una acción que figura "ejecutada" sin haber
 *     llegado es peor que uno que falla fuerte.
 *  3. **Descartar también se persiste.** No hacer nada es una decisión, y es la
 *     que después permite medir cuánto de lo que Blox eleva es ruido.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getClubAdmin, getClubAccess } from '@/lib/club/access'
import { canUseAtencion } from '@/lib/club/intelligence-access'
import { hasNotasFeature } from '@/lib/club/notas-access'
import { ACTIONS, type ActionType } from '@/lib/intelligence/actions'
import { sendPushToUsers } from '@/lib/push/webpush'

export const runtime = 'nodejs'

const MIGRATION = '20260811120000_intelligence_decisions.sql'
const MAX_NOTE = 500

type Decision = 'accion' | 'descartado' | 'postergado'
type ActionStatus = 'no_aplica' | 'pendiente' | 'ejecutada' | 'fallida'

/** Resultado de intentar ejecutar una acción. `error` en castellano: se muestra. */
type Ejecucion = { status: ActionStatus; error: string | null }

async function getUser(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const supabase = getClubAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  return error || !user ? null : user
}

type Admin = ReturnType<typeof getClubAdmin>

/**
 * `user_id` del atleta. Mismo camino que la convocatoria: el player puede tener
 * cuenta propia o heredarla del `client` vinculado.
 */
async function resolvePlayerUserId(supabase: Admin, playerId: string): Promise<string | null> {
  const { data } = await supabase
    .from('players')
    .select('user_id, client_id')
    .eq('id', playerId)
    .maybeSingle()

  const row = data as { user_id: string | null; client_id: string | null } | null
  if (!row) return null
  if (row.user_id) return row.user_id
  if (!row.client_id) return null

  const { data: client } = await supabase
    .from('clients')
    .select('user_id')
    .eq('id', row.client_id)
    .maybeSingle()

  return (client as { user_id: string | null } | null)?.user_id ?? null
}

/** Todo el staff del club menos quien está decidiendo. */
async function resolveStaffUserIds(
  supabase: Admin,
  clubId: string,
  exceptUserId: string,
): Promise<string[]> {
  const [{ data: members }, { data: staff }] = await Promise.all([
    supabase
      .from('workspace_memberships')
      .select('user_id')
      .eq('workspace_type', 'club')
      .eq('workspace_id', clubId),
    supabase
      .from('squad_staff')
      .select('user_id, squads!inner(club_id)')
      .eq('squads.club_id', clubId),
  ])

  const ids = new Set<string>()
  for (const row of (members ?? []) as { user_id: string }[]) ids.add(row.user_id)
  for (const row of (staff ?? []) as { user_id: string }[]) ids.add(row.user_id)
  ids.delete(exceptUserId)

  return Array.from(ids)
}

async function ejecutar(
  supabase: Admin,
  ctx: {
    actionType: ActionType
    payload: Record<string, unknown>
    clubId: string
    playerId: string
    playerName: string
    authorId: string
    clientKey: string
  },
): Promise<Ejecucion> {
  switch (ctx.actionType) {
    case 'cambiar_estado': {
      const status = String(ctx.payload.player_status ?? '').trim()
      if (!status) return { status: 'fallida', error: 'Falta el estado nuevo.' }

      // `player_status` suelto, NUNCA un `profile` parcial: el patch de perfil
      // reescribe notas, ficha y camiseta con lo que reciba.
      const { error } = await supabase
        .from('players')
        .update({ player_status: status })
        .eq('id', ctx.playerId)
        .eq('club_id', ctx.clubId)

      return error
        ? { status: 'fallida', error: 'No se pudo cambiar el estado.' }
        : { status: 'ejecutada', error: null }
    }

    case 'pedir_checkin': {
      const userId = await resolvePlayerUserId(supabase, ctx.playerId)
      if (!userId) {
        return { status: 'fallida', error: 'El atleta todavía no tiene cuenta en Blox.' }
      }

      const { sent } = await sendPushToUsers([userId], {
        title: '¿Cómo venís?',
        body: 'Tu entrenador quiere saber cómo estás. Tocá para contarle.',
        url: '/',
        tag: `checkin-${ctx.playerId}`,
      })

      // `sent: 0` con usuario válido = no tiene notificaciones activadas. Hay
      // que decirlo: dar la acción por hecha deja al staff esperando una
      // respuesta que nunca pidió a nadie.
      return sent > 0
        ? { status: 'ejecutada', error: null }
        : { status: 'fallida', error: 'El atleta no tiene las notificaciones activadas.' }
    }

    case 'avisar_al_staff': {
      const ids = await resolveStaffUserIds(supabase, ctx.clubId, ctx.authorId)
      if (ids.length === 0) {
        return { status: 'fallida', error: 'No hay nadie más en el staff del club.' }
      }

      const { sent } = await sendPushToUsers(ids, {
        title: `Atención: ${ctx.playerName}`,
        body: String(ctx.payload.headline ?? 'Requiere revisión del cuerpo técnico.'),
        url: `/club/${String(ctx.payload.slug ?? '')}/dashboard`,
        tag: `atencion-${ctx.playerId}`,
      })

      return sent > 0
        ? { status: 'ejecutada', error: null }
        : { status: 'fallida', error: 'Nadie del staff tiene las notificaciones activadas.' }
    }

    case 'dejar_nota': {
      const body = String(ctx.payload.body ?? '').trim()
      if (!body) return { status: 'fallida', error: 'La nota está vacía.' }

      // Idempotencia por `client_key`, igual que el endpoint de Notas: un
      // reintento sin señal no puede crear dos notas.
      const noteKey = `decision:${ctx.clientKey}`
      const { data: existing } = await supabase
        .from('club_notes')
        .select('id')
        .eq('club_id', ctx.clubId)
        .eq('client_key', noteKey)
        .maybeSingle()

      if (existing) return { status: 'ejecutada', error: null }

      const { data: created, error } = await supabase
        .from('club_notes')
        .insert({ club_id: ctx.clubId, author_id: ctx.authorId, body, client_key: noteKey })
        .select('id')
        .single()

      if (error || !created) return { status: 'fallida', error: 'No se pudo guardar la nota.' }

      await supabase
        .from('club_note_players')
        .insert({ note_id: (created as { id: string }).id, player_id: ctx.playerId })

      return { status: 'ejecutada', error: null }
    }

    default:
      return { status: 'no_aplica', error: null }
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const payload = await req.json().catch(() => ({}))
    const clubId    = String(payload.club_id ?? '').trim()
    const playerId  = String(payload.player_id ?? '').trim()
    const clientKey = String(payload.client_key ?? '').trim()
    const decision  = String(payload.decision ?? '') as Decision

    if (!clubId || !playerId || !clientKey) {
      return NextResponse.json({ error: 'Faltan datos de la decisión.' }, { status: 400 })
    }
    if (!['accion', 'descartado', 'postergado'].includes(decision)) {
      return NextResponse.json({ error: 'Decisión inválida.' }, { status: 400 })
    }

    const supabase = getClubAdmin()
    if (!(await canUseAtencion(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    // El atleta tiene que ser de ESTE club: el cliente manda ids y no se le cree.
    const { data: player } = await supabase
      .from('players')
      .select('id, full_name')
      .eq('id', playerId)
      .eq('club_id', clubId)
      .maybeSingle()

    if (!player) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    const playerName = (player as { full_name: string }).full_name

    // Idempotencia ANTES de ejecutar, no después. El índice único de
    // `client_key` protege la fila, pero para cuando el insert falla el push ya
    // salió: un reintento por timeout mandaría la notificación dos veces.
    // Si la tabla no existe todavía (42P01) se sigue de largo, igual que el
    // resto del código que tolera migraciones sin correr.
    const { data: previa, error: previaError } = await supabase
      .from('intelligence_decisions')
      .select('id, action_status')
      .eq('club_id', clubId)
      .eq('client_key', clientKey)
      .maybeSingle()

    if (previaError && previaError.code !== '42P01') throw previaError

    if (previa) {
      const row = previa as { action_status: ActionStatus }
      return NextResponse.json({
        ok: row.action_status !== 'fallida',
        action_status: row.action_status,
        duplicate: true,
        error: null,
      })
    }

    // ── Política de la acción, resuelta en el servidor ────────────────────
    const actionType = payload.action_type ? String(payload.action_type) as ActionType : null
    let ejecucion: Ejecucion = { status: 'no_aplica', error: null }

    if (decision === 'accion') {
      if (!actionType || !(actionType in ACTIONS)) {
        return NextResponse.json({ error: 'Acción desconocida.' }, { status: 400 })
      }

      const spec = ACTIONS[actionType]

      if (spec.requiere === 'can_edit_roster') {
        const { canEditRoster } = await getClubAccess(supabase, user.id, clubId)
        if (!canEditRoster) {
          return NextResponse.json(
            { error: 'No tenés permiso para editar el plantel.' },
            { status: 403 },
          )
        }
      }

      if (spec.requiereFeature === 'notas' && !(await hasNotasFeature(supabase, user.id))) {
        return NextResponse.json({ error: 'Las Notas no están habilitadas.' }, { status: 403 })
      }

      ejecucion = await ejecutar(supabase, {
        actionType,
        payload: (payload.action_payload ?? {}) as Record<string, unknown>,
        clubId,
        playerId,
        playerName,
        authorId: user.id,
        clientKey,
      })
    }

    // ── Memoria ───────────────────────────────────────────────────────────
    const note = String(payload.note ?? '').trim().slice(0, MAX_NOTE) || null
    const verdict = payload.verdict === 'util' || payload.verdict === 'ruido'
      ? payload.verdict
      : null

    const { error: insertError } = await supabase
      .from('intelligence_decisions')
      .insert({
        club_id:   clubId,
        player_id: playerId,
        author_id: user.id,

        signature:      String(payload.signature ?? ''),
        rule_ids:       Array.isArray(payload.rule_ids) ? payload.rule_ids : [],
        priority:       String(payload.priority ?? 'media'),
        rules_version:  Number(payload.rules_version ?? 2),
        headline:       String(payload.headline ?? ''),
        evidence:       Array.isArray(payload.evidence) ? payload.evidence : [],
        recommendation: payload.recommendation ? String(payload.recommendation) : null,

        decision,
        verdict,
        note,

        action_type:    decision === 'accion' ? actionType : null,
        action_payload: decision === 'accion' ? (payload.action_payload ?? {}) : null,
        action_status:  ejecucion.status,
        action_error:   ejecucion.error,
        executed_at:    ejecucion.status === 'ejecutada' ? new Date().toISOString() : null,

        // A las 48h se puede preguntar cómo salió. Hoy nadie lo lee todavía;
        // se guarda igual porque la historia no se reconstruye hacia atrás.
        review_due_at: decision === 'accion'
          ? new Date(Date.now() + 48 * 60 * 60 * 1_000).toISOString()
          : null,

        client_key: clientKey,
      })

    // La tabla se crea a mano en Supabase. Si todavía no está, la acción YA se
    // ejecutó: hay que decir que se hizo pero no se registró, no fingir que
    // falló todo.
    if (insertError) {
      if (insertError.code === '42P01') {
        return NextResponse.json({
          ok: ejecucion.status === 'ejecutada',
          action_status: ejecucion.status,
          error: `Falta correr la migración ${MIGRATION}: la acción se ejecutó pero no quedó registrada.`,
        }, { status: 503 })
      }
      // Choque con el índice único de `client_key` = reintento del mismo tap.
      if (insertError.code !== '23505') throw insertError
    }

    return NextResponse.json({
      ok: ejecucion.status !== 'fallida',
      action_status: ejecucion.status,
      error: ejecucion.error,
    })
  } catch (error) {
    console.error('[club/intelligence/decision POST]', error)
    return NextResponse.json({ error: 'No pudimos registrar la decisión.' }, { status: 500 })
  }
}
