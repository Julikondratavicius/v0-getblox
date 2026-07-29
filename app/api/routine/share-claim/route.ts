/**
 * Self-assign de una rutina compartida (lado atleta).
 *
 * POST { share_token }  (Bearer del atleta ya autenticado)
 *
 * El atleta abrió /r/[token], se identificó (login o registro por DNI) y ahora
 * "toma" la rutina. Se le asigna sola si pertenece al mismo coach/club dueño de
 * la rutina. Reemplaza su rutina activa (arranca hoy, respeta la duración).
 *
 * Respuestas:
 *   { ok: true, client_token, replaced }        → asignada, rutear a /c/{token}
 *   { ok: false, reason: 'out_of_scope', ... }  → no es de su coach/club
 *   { ok: false, reason: 'unavailable' }         → link inexistente / revocado
 *   { ok: false, reason: 'no_ficha' }            → la cuenta no tiene ficha
 *
 * Idempotente: reabrir el link no duplica la asignación.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

function endDateFrom(durationWeeks: number | null): string {
  const base = new Date()
  base.setHours(12, 0, 0, 0)
  base.setDate(base.getDate() + (durationWeeks && durationWeeks > 0 ? durationWeeks : 4) * 7)
  return base.toISOString()
}

export async function POST(req: NextRequest) {
  const supabase = getAdmin()
  if (!supabase) return NextResponse.json({ error: 'Config error' }, { status: 500 })

  const authToken = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!authToken) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data: { user } } = await supabase.auth.getUser(authToken)
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json().catch(() => null) as { share_token?: string } | null
  const shareToken = body?.share_token
  if (!shareToken) return NextResponse.json({ error: 'share_token requerido' }, { status: 400 })

  // Rutina del link (activa, no revocada).
  const { data: routine } = await supabase
    .from('routines')
    .select('id, trainer_id, club_id, name, duration_weeks, share_enabled, status')
    .eq('share_token', shareToken)
    .maybeSingle()

  if (!routine || routine.share_enabled === false || routine.status === 'archived') {
    return NextResponse.json({ ok: false, reason: 'unavailable' })
  }

  // Fichas del atleta (una por coach/club).
  const { data: clients } = await supabase
    .from('clients')
    .select('id, client_token, trainer_id')
    .eq('user_id', user.id)

  let fichas = (clients ?? []) as { id: string; client_token: string; trainer_id: string }[]

  // Sin ficha por user_id (típico: primer login por Google, que no pasa por el
  // gate del documento). Intentar vincular por EMAIL: solo una ficha YA CARGADA
  // por un coach/club (email cargado, sin cuenta). El email de Google está
  // verificado por Google, así que no se puede suplantar. Si no matchea, el que
  // entra no está cargado en ningún lado → queda sin ficha → bloqueado.
  if (fichas.length === 0 && user.email) {
    const { data: byEmail } = await supabase
      .from('clients')
      .select('id, client_token, trainer_id, user_id')
      .ilike('email', user.email.trim())
    const claimable = (byEmail ?? []).find((c) => !(c as { user_id: string | null }).user_id) as
      | { id: string; client_token: string; trainer_id: string }
      | undefined
    if (claimable) {
      // Guard: no pisar si otro reclamó entre medio.
      const { error: linkErr } = await supabase
        .from('clients')
        .update({ user_id: user.id })
        .eq('id', claimable.id)
        .is('user_id', null)
      if (!linkErr) {
        await supabase.from('players').update({ user_id: user.id }).eq('client_id', claimable.id)
        fichas = [{ id: claimable.id, client_token: claimable.client_token, trainer_id: claimable.trainer_id }]
      }
    }
  }

  // Elegir la ficha de atleta que corresponde al dueño de la rutina.
  let target: { id: string; client_token: string } | null = null
  if (fichas.length > 0) {
    if (routine.club_id) {
      const ids = fichas.map((f) => f.id)
      const { data: players } = await supabase
        .from('players')
        .select('client_id')
        .eq('club_id', routine.club_id)
        .in('client_id', ids)
      const inClub = new Set((players ?? []).map((p) => (p as { client_id: string }).client_id))
      target = fichas.find((f) => inClub.has(f.id)) ?? null
    } else {
      target = fichas.find((f) => f.trainer_id === routine.trainer_id) ?? null
    }
  }

  if (!target) {
    // Nombres para el mensaje (pedir acceso / preview del coach).
    const { data: t } = await supabase.from('trainers').select('name').eq('id', routine.trainer_id).maybeSingle()
    const coachName = (t as { name?: string } | null)?.name ?? null
    let clubName: string | null = null
    if (routine.club_id) {
      const { data: c } = await supabase.from('clubs').select('name').eq('id', routine.club_id).maybeSingle()
      clubName = (c as { name?: string } | null)?.name ?? null
    }

    // ¿Es un coach/staff abriendo su propio link? → preview, no error.
    const { data: isTrainer } = await supabase.from('trainers').select('id').eq('id', user.id).maybeSingle()
    if (isTrainer) {
      return NextResponse.json({ ok: false, reason: 'is_coach', coach_name: coachName, club_name: clubName })
    }
    if (fichas.length === 0) {
      return NextResponse.json({ ok: false, reason: 'no_ficha', coach_name: coachName, club_name: clubName })
    }
    return NextResponse.json({ ok: false, reason: 'out_of_scope', coach_name: coachName, club_name: clubName })
  }

  const now = new Date().toISOString()

  // ¿Ya la tiene asignada activa? → idempotente.
  const { data: existing } = await supabase
    .from('routine_assignments')
    .select('id')
    .eq('routine_id', routine.id)
    .eq('client_id', target.id)
    .is('unassigned_at', null)
    .maybeSingle()

  if (existing) {
    await supabase.from('clients').update({ current_routine_name: routine.name }).eq('id', target.id)
    return NextResponse.json({ ok: true, client_token: target.client_token, replaced: false })
  }

  // Reemplazo inmediato: bajar la rutina activa anterior de este atleta.
  const { data: prevActive } = await supabase
    .from('routine_assignments')
    .select('id')
    .eq('client_id', target.id)
    .is('unassigned_at', null)
  const hadPrev = (prevActive ?? []).length > 0

  if (hadPrev) {
    await supabase
      .from('routine_assignments')
      .update({ unassigned_at: now })
      .eq('client_id', target.id)
      .is('unassigned_at', null)
  }

  const { error: insErr } = await supabase.from('routine_assignments').insert({
    routine_id: routine.id,
    client_id: target.id,
    starts_on: now.slice(0, 10),
    duration_weeks: routine.duration_weeks,
    end_date: endDateFrom(routine.duration_weeks),
    kickoff_sent_at: now, // el atleta la está abriendo ahora → no re-notificar por cron
  })
  if (insErr) return NextResponse.json({ error: 'No se pudo asignar la rutina' }, { status: 500 })

  await supabase.from('clients').update({ current_routine_name: routine.name }).eq('id', target.id)

  return NextResponse.json({ ok: true, client_token: target.client_token, replaced: hadPrev })
}
