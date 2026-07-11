/**
 * POST /api/push/notify-validation   { client_token, mark_id, exercise_label? }
 *
 * Alguien validó la marca de un compañero. Avisa al DUEÑO de la marca:
 *   • "Fulano validó tu Sentadilla (3/5)" en cada validación (mismo tag → se actualiza), y
 *   • "🏆 ¡Entraste al ranking!" una sola vez, cuando la marca cruza el umbral.
 *
 * Best-effort: lo llama la app del que valida. La credencial es su client_token.
 */

import { NextRequest, NextResponse } from 'next/server'
import { pushAdmin, sendPushToUsers } from '@/lib/push/webpush'
import { resolvePlayerByToken } from '@/lib/push/marks'

export async function POST(req: NextRequest) {
  try {
    const supabase = pushAdmin()
    const body = await req.json().catch(() => null) as {
      client_token?: string
      mark_id?: string
      exercise_label?: string
    } | null

    const clientToken = body?.client_token
    const markId = body?.mark_id
    if (!clientToken || !markId) {
      return NextResponse.json({ ok: false, error: 'client_token y mark_id requeridos' }, { status: 400 })
    }

    const validator = await resolvePlayerByToken(supabase, clientToken)
    if (!validator) return NextResponse.json({ ok: true, notified: 0, skipped: 'not_a_club_player' })

    // Marca + dueño.
    const { data: markRow } = await supabase
      .from('player_marks')
      .select('id, player_id, club_id, exercise_key, value_kg, status, ranking_notified_at')
      .eq('id', markId)
      .maybeSingle()
    const mark = markRow as {
      id: string; player_id: string; club_id: string; exercise_key: string
      value_kg: number; status: string; ranking_notified_at: string | null
    } | null
    if (!mark) return NextResponse.json({ ok: true, notified: 0, skipped: 'mark_not_found' })
    if (mark.player_id === validator.playerId) {
      return NextResponse.json({ ok: true, notified: 0, skipped: 'own_mark' })
    }

    // Dueño → user_id + token para el deep link.
    const { data: ownerPlayer } = await supabase
      .from('players')
      .select('client_id, user_id')
      .eq('id', mark.player_id)
      .maybeSingle()
    const op = ownerPlayer as { client_id: string | null; user_id: string | null } | null
    let ownerUserId = op?.user_id ?? null
    let ownerToken: string | null = null
    if (op?.client_id) {
      const { data: ownerClient } = await supabase
        .from('clients')
        .select('user_id, client_token')
        .eq('id', op.client_id)
        .maybeSingle()
      const oc = ownerClient as { user_id: string | null; client_token: string | null } | null
      ownerUserId = ownerUserId ?? oc?.user_id ?? null
      ownerToken = oc?.client_token ?? null
    }

    if (!ownerUserId) return NextResponse.json({ ok: true, notified: 0, skipped: 'owner_no_account' })

    const validatorName = validator.name?.split(' ')[0] ?? 'Un compañero'
    const label = (body?.exercise_label ?? mark.exercise_key).toString().slice(0, 60)
    const ownerMarksUrl = ownerToken ? `/c/${ownerToken}/marcas` : '/'

    let notified = 0

    // ── ¿Entró al ranking recién? (una sola vez) ────────────────────────────
    if (mark.status === 'validated' && !mark.ranking_notified_at) {
      // Marcar primero para no duplicar ante validaciones concurrentes.
      const { data: claimed } = await supabase
        .from('player_marks')
        .update({ ranking_notified_at: new Date().toISOString() })
        .eq('id', mark.id)
        .is('ranking_notified_at', null)
        .select('id')
        .maybeSingle()

      if (claimed) {
        const r = await sendPushToUsers([ownerUserId], {
          title: '🏆 ¡Entraste al ranking!',
          body:  `Tu ${label} (${mark.value_kg} kg) quedó validada y ya figura en el ranking del club.`,
          url:   ownerMarksUrl,
          tag:   `mark-ranked-${mark.id}`,
        })
        notified += r.sent
      }
    } else {
      // ── Validación de progreso (aún pendiente) ────────────────────────────
      const { count } = await supabase
        .from('mark_validations')
        .select('id', { count: 'exact', head: true })
        .eq('mark_id', mark.id)
        .eq('validator_role', 'player')

      const { data: clubRow } = await supabase
        .from('clubs')
        .select('mark_validation_threshold')
        .eq('id', mark.club_id)
        .maybeSingle()
      const threshold = (clubRow as { mark_validation_threshold?: number } | null)?.mark_validation_threshold ?? 5

      const r = await sendPushToUsers([ownerUserId], {
        title: `✅ ${validatorName} validó tu marca`,
        body:  `${label}${count != null ? ` — ${count}/${threshold} validaciones` : ''}. ¡Un paso más para el ranking!`,
        url:   ownerMarksUrl,
        tag:   `mark-val-${mark.id}`,
      })
      notified += r.sent
    }

    return NextResponse.json({ ok: true, notified })
  } catch (err) {
    console.error('[push/notify-validation]', err)
    return NextResponse.json({ ok: false, error: 'Error interno' }, { status: 500 })
  }
}
