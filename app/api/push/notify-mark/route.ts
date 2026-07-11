/**
 * POST /api/push/notify-mark   { client_token, exercise_label, value_kg, reps? }
 *
 * Un atleta cargó una marca nueva. Avisa a:
 *   • el coach (para revisarla), y
 *   • los compañeros del club (para que la validen → loop social del ranking).
 *
 * Best-effort: lo llama la app del atleta apenas guarda la marca. La credencial
 * es el client_token (acceso del atleta), así que solo dispara su propia marca.
 */

import { NextRequest, NextResponse } from 'next/server'
import { pushAdmin, sendPushToUsers } from '@/lib/push/webpush'
import { resolvePlayerByToken, getClubTeammates } from '@/lib/push/marks'

export async function POST(req: NextRequest) {
  try {
    const supabase = pushAdmin()
    const body = await req.json().catch(() => null) as {
      client_token?: string
      exercise_label?: string
      value_kg?: number
      reps?: number | null
    } | null

    const clientToken = body?.client_token
    if (!clientToken) return NextResponse.json({ ok: false, error: 'client_token requerido' }, { status: 400 })

    const me = await resolvePlayerByToken(supabase, clientToken)
    if (!me) return NextResponse.json({ ok: true, notified: 0, skipped: 'not_a_club_player' })

    const name  = me.name?.split(' ')[0] ?? 'Un atleta'
    const label = (body?.exercise_label ?? 'una marca').toString().slice(0, 60)
    const kg    = typeof body?.value_kg === 'number' ? `${body.value_kg} kg` : ''
    const reps  = typeof body?.reps === 'number' && body.reps > 0 ? ` × ${body.reps}` : ''
    const detail = kg ? `${label}: ${kg}${reps}` : label

    let notified = 0

    // 1) Coach — para revisar/validar.
    if (me.trainerId) {
      const r = await sendPushToUsers([me.trainerId], {
        title: `🏋️ ${name} cargó una marca`,
        body:  `${detail}. Tocá para validarla.`,
        url:   '/blox/admin',
        tag:   `mark-${me.playerId}`,
      })
      notified += r.sent
    }

    // 2) Compañeros — para el loop de validación. Deep link a SU pantalla de marcas.
    const teammates = await getClubTeammates(supabase, me.clubId, me.playerId)
    await Promise.all(teammates.map(async (t) => {
      const r = await sendPushToUsers([t.userId], {
        title: `💪 ${name} cargó ${label}`,
        body:  `${detail}. ¿Se la validás?`,
        url:   t.token ? `/c/${t.token}/marcas` : '/',
        tag:   `mark-${me.playerId}`,
      })
      notified += r.sent
    }))

    return NextResponse.json({ ok: true, notified, teammates: teammates.length })
  } catch (err) {
    console.error('[push/notify-mark]', err)
    return NextResponse.json({ ok: false, error: 'Error interno' }, { status: 500 })
  }
}
