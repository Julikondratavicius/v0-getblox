import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { logSession, type InsertSessionInput, type SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import {
  computeWeekStateFallback,
  detectDiscovery,
  parseWeekStateRpc,
  type Discovery,
  type WeekState,
} from '@/lib/weekly-streak'
import { athleteLinkOrigin } from '@/lib/brand'

// ─── Notificación al coach ────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function notifyCoachSessionLogged(
  supabase: any,
  opts: { clientId: string; durationMinutes: number | null; rpe: number | null },
) {
  try {
    // Obtener datos del cliente + su entrenador en paralelo
    const { data: clientRow } = await supabase
      .from('clients')
      .select('name, trainer_id')
      .eq('id', opts.clientId)
      .maybeSingle()

    if (!clientRow) return

    const clientName = (clientRow as { name: string; trainer_id: string }).name
    const trainerId  = (clientRow as { name: string; trainer_id: string }).trainer_id

    const trainerRow = await supabase
      .from('trainers')
      .select('name, email')
      .eq('id', trainerId)
      .maybeSingle()
      .then((r: { data: unknown }) => r.data)

    const trainerName  = (trainerRow as { name: string; email: string } | null)?.name ?? 'Coach'
    const trainerEmail = (trainerRow as { name: string; email: string } | null)?.email

    // Construir mensaje
    const parts: string[] = [`${clientName} completó una sesión`]
    if (opts.durationMinutes) parts.push(`(${opts.durationMinutes} min)`)
    if (opts.rpe !== null) parts.push(`· RPE ${opts.rpe}/10`)
    const message = parts.join(' ')

    // a) Crear notificación en la DB (será visible en tiempo real en el panel del coach)
    await supabase.from('notifications').insert({
      trainer_id:            trainerId,
      client_id:             opts.clientId,
      routine_assignment_id: null,
      message,
      type:                  'session_logged',
      status:                'unread',
      severity:              'info',
    })

    // b) Enviar email al coach (si tiene Resend configurado)
    if (!process.env.RESEND_API_KEY || !trainerEmail) return

    const appOrigin    = process.env.NEXT_PUBLIC_APP_URL ?? athleteLinkOrigin()
    const clientPageUrl = `${appOrigin}/blox/admin/clientes`

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [trainerEmail],
      subject: `${clientName} completó su entrenamiento 💪`,
      html: buildCoachSessionEmail({ trainerName, clientName, message, clientPageUrl }),
    })
  } catch (err) {
    // No es crítico — la sesión ya se guardó.
    console.error('[sessions POST] notifyCoachSessionLogged error:', err)
  }
}

function buildCoachSessionEmail({
  trainerName,
  clientName,
  message,
  clientPageUrl,
}: {
  trainerName: string
  clientName: string
  message: string
  clientPageUrl: string
}): string {
  const f = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
          <tr>
            <td style="background:linear-gradient(135deg,#1a3829,#2a6b4a);padding:32px 40px;">
              <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Panel de coach</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                Sesión completada 💪
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                Hola <strong>${f(trainerName)}</strong>,
              </p>
              <div style="background:#f0f9f4;border-radius:12px;padding:16px 20px;margin:0 0 24px;">
                <p style="margin:0;color:#1f5233;font-size:15px;font-weight:600;line-height:1.5;">
                  ${f(message)}
                </p>
              </div>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:14px;line-height:1.6;">
                Entrá al panel para ver los detalles y dejar feedback.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${f(clientPageUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      Ver en el panel →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibís este aviso porque ${f(clientName)} completó una sesión en Blox.
                Podés ajustar tus preferencias de notificación desde tu perfil.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// ─── Racha semanal + descubrimiento (beats 2 y 3 del cierre) ─────────────────
// Corre DESPUÉS de guardar la sesión. Si algo falla, devuelve nulls: la sesión
// ya está a salvo y el cierre degrada a un beat solo, sin romper nada.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function buildSessionCelebration(
  supabase: any,
  opts: { clientId: string; clientToken: string; session: SessionLogRow },
): Promise<{ weekState: WeekState | null; discovery: Discovery | null }> {
  try {
    // Historial ANTERIOR a esta sesión (para PRs y volumen) + hitos ya vistos.
    const [historyRes, milestonesRes, clientRes] = await Promise.all([
      supabase
        .from('session_logs')
        .select('id, client_id, routine_id, routine_day_id, logged_at, rpe, duration_minutes, comments, exercises_completed')
        .eq('client_id', opts.clientId)
        .neq('id', opts.session.id)
        .order('logged_at', { ascending: false })
        .limit(200),
      supabase
        .from('athlete_milestones')
        .select('milestone_id')
        .eq('client_id', opts.clientId),
      supabase
        .from('clients')
        .select('training_days_per_week')
        .eq('id', opts.clientId)
        .maybeSingle(),
    ])

    const history = (historyRes.data ?? []) as SessionLogRow[]
    // Tabla de hitos aún no migrada → seguimos sin hitos, el resto funciona.
    const seenMilestones = new Set<string>(
      ((milestonesRes.data ?? []) as { milestone_id: string }[]).map((m) => m.milestone_id),
    )
    const goalRaw = (clientRes.data as { training_days_per_week: string | null } | null)?.training_days_per_week ?? null
    const goal = goalRaw ? parseInt(goalRaw, 10) || null : null

    // Estado semanal: RPC (protege semanas sin rutina) con fallback local.
    let weekState: WeekState | null = null
    const { data: rpcData, error: rpcErr } = await supabase.rpc('get_athlete_week_state', {
      p_token: opts.clientToken,
    })
    if (!rpcErr) weekState = parseWeekStateRpc(rpcData)
    if (!weekState) {
      weekState = computeWeekStateFallback([opts.session, ...history], goal)
    }

    const discovery = detectDiscovery({
      current: opts.session.exercises_completed ?? [],
      history,
      totalSessions: history.length + 1,
      streakWeeks: weekState.streakWeeks,
      seenMilestones,
    })

    // Registrar el hito como visto (una celebración por hito, web y mobile).
    if (discovery?.type === 'milestone' && milestonesRes.error == null) {
      await supabase
        .from('athlete_milestones')
        .upsert(
          { client_id: opts.clientId, milestone_id: discovery.milestoneId },
          { onConflict: 'client_id,milestone_id', ignoreDuplicates: true },
        )
    }

    return { weekState, discovery }
  } catch (err) {
    console.error('[sessions POST] buildSessionCelebration error:', err)
    return { weekState: null, discovery: null }
  }
}

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  // Preferir service_role para bypassear RLS; si no está, caer a anon
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/**
 * POST /api/blox-app/sessions
 * Guarda una sesión de entrenamiento del alumno.
 *
 * SEGURIDAD: requiere client_token en el body para verificar identidad.
 * El token se valida contra la DB antes de escribir.
 */
export async function POST(request: Request) {
  const supabase = getServerSupabase()
  if (!supabase) {
    console.error('[sessions POST] Supabase no configurado: faltan NEXT_PUBLIC_SUPABASE_URL y/o keys')
    return NextResponse.json({ ok: false, error: 'servicio_no_disponible' }, { status: 503 })
  }

  let body: Partial<InsertSessionInput> & { client_token?: string }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ ok: false, error: 'json_invalido' }, { status: 400 })
  }

  if (!body.client_id || !body.client_token) {
    return NextResponse.json({ ok: false, error: 'client_id y client_token requeridos' }, { status: 422 })
  }

  // Verificar que el client_token corresponde al client_id declarado
  const { data: clientRow, error: clientErr } = await supabase
    .from('clients')
    .select('id')
    .eq('id', body.client_id)
    .eq('client_token', body.client_token)
    .single()

  if (clientErr || !clientRow) {
    console.error('[sessions POST] token inválido para client_id', body.client_id, clientErr?.message)
    return NextResponse.json({ ok: false, error: 'no_autorizado' }, { status: 401 })
  }

  try {
    const session = await logSession(supabase, {
      client_id: body.client_id,
      routine_id: body.routine_id ?? null,
      routine_day_id: body.routine_day_id ?? null,
      rpe: body.rpe ?? null,
      duration_minutes: body.duration_minutes ?? null,
      comments: body.comments ?? null,
      exercises_completed: body.exercises_completed ?? [],
    })

    // Fire-and-forget: notificar al coach (no bloquea la respuesta al atleta)
    void notifyCoachSessionLogged(supabase, {
      clientId: body.client_id,
      durationMinutes: body.duration_minutes ?? null,
      rpe: body.rpe ?? null,
    })

    // Racha semanal + descubrimiento para el cierre en 3 beats.
    const { weekState, discovery } = await buildSessionCelebration(supabase, {
      clientId: body.client_id,
      clientToken: body.client_token,
      session,
    })

    return NextResponse.json({ ok: true, data: session, week_state: weekState, discovery })
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[sessions POST] error al guardar sesión:', msg)
    return NextResponse.json({ ok: false, error: 'error_al_guardar_sesion', detail: msg }, { status: 500 })
  }
}
