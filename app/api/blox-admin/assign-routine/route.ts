import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

export async function POST(request: NextRequest) {
  // Validar env vars al inicio para diagnóstico claro
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[assign-routine] Faltan env vars:', { supabaseUrl: !!supabaseUrl, serviceRoleKey: !!serviceRoleKey })
    return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    // Verificar sesión del coach
    const authHeader = request.headers.get('Authorization')
    const token = authHeader?.replace('Bearer ', '')
    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json() as {
      routineId?: string
      clientId?: string
      routineName?: string
    }

    const { routineId, clientId, routineName } = body
    if (!routineId || !clientId) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    // Verificar que la rutina pertenece al coach (también traemos start_date)
    const { data: routine, error: eRoutine } = await supabaseAdmin
      .from('routines')
      .select('id, trainer_id, start_date')
      .eq('id', routineId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (eRoutine) {
      console.error('[assign-routine] routines select:', eRoutine)
      return NextResponse.json({ error: eRoutine.message }, { status: 500 })
    }
    if (!routine) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 })
    }

    // Verificar que el cliente pertenece al coach
    const { data: client, error: eClient } = await supabaseAdmin
      .from('clients')
      .select('id, trainer_id')
      .eq('id', clientId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (eClient) {
      console.error('[assign-routine] clients select:', eClient)
      return NextResponse.json({ error: eClient.message }, { status: 500 })
    }
    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
    }

    // Determinar si la rutina arranca en el futuro
    const today = new Date().toISOString().slice(0, 10)
    const startDate = (routine as { start_date?: string | null }).start_date ?? null
    const isFutureStart = !!startDate && startDate > today

    // 1) Insertar en routine_assignments (service_role omite RLS)
    //    Si ya existe una asignación activa para este cliente+rutina, se omite el insert
    const { data: existing } = await supabaseAdmin
      .from('routine_assignments')
      .select('id')
      .eq('routine_id', routineId)
      .eq('client_id', clientId)
      .is('unassigned_at', null)
      .maybeSingle()

    if (!existing) {
      // Si arranca hoy o sin fecha: marcar kickoff_sent_at ahora (el email va inmediato).
      // Si arranca en el futuro: dejar kickoff_sent_at NULL; el cron lo manejará.
      const kickoffSentAt = isFutureStart ? null : new Date().toISOString()

      const { error: eAssign } = await supabaseAdmin
        .from('routine_assignments')
        .insert({ routine_id: routineId, client_id: clientId, kickoff_sent_at: kickoffSentAt })

      if (eAssign) {
        console.error('[assign-routine] routine_assignments insert:', eAssign)
        return NextResponse.json(
          { error: `Error al asignar rutina: ${eAssign.message} (code: ${eAssign.code})` },
          { status: 500 },
        )
      }
    }

    // 2) Actualizar current_routine_name en clients (service_role omite RLS)
    if (routineName) {
      const { error: eUpdate } = await supabaseAdmin
        .from('clients')
        .update({ current_routine_name: routineName })
        .eq('id', clientId)

      if (eUpdate) {
        // No crítico — loguear pero no fallar
        console.warn('[assign-routine] current_routine_name update:', eUpdate.message, eUpdate.code)
      }
    }

    // 3) Notificar al atleta: enviar email con el link a su rutina.
    //    Si la rutina arranca en el futuro, el cron lo hará en la fecha indicada.
    if (!isFutureStart) {
      void notifyAthleteRoutineAssigned(supabaseAdmin, {
        trainerId: user.id,
        clientId,
        routineName: routineName ?? null,
      })
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[assign-routine] Excepción inesperada:', error)
    const msg = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: `Error interno: ${msg}` }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}

// ─── Notificación al atleta ───────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function notifyAthleteRoutineAssigned(
  supabaseAdmin: any,
  opts: { trainerId: string; clientId: string; routineName: string | null },
) {
  try {
    const [clientRes, trainerRes] = await Promise.all([
      supabaseAdmin
        .from('clients')
        .select('email, name, client_token, user_id')
        .eq('id', opts.clientId)
        .maybeSingle(),
      supabaseAdmin
        .from('trainers')
        .select('name')
        .eq('id', opts.trainerId)
        .maybeSingle(),
    ])

    const clientEmail = (clientRes.data as { email?: string | null } | null)?.email
    const clientName  = (clientRes.data as { name?: string } | null)?.name ?? ''
    const clientToken = (clientRes.data as { client_token?: string } | null)?.client_token
    const clientUserId = (clientRes.data as { user_id?: string | null } | null)?.user_id
    const trainerName = (trainerRes.data as { name?: string } | null)?.name ?? 'Tu entrenador'

    if (!clientEmail || !clientToken) return

    const appOrigin    = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
    const emailLower   = clientEmail.trim().toLowerCase()
    const firstName    = clientName.split(' ')[0] ?? clientName
    const routineLabel = opts.routineName ?? 'una nueva rutina'

    // a) Determinar si es nuevo o retornante.
    //    Se basa en clients.user_id (NOT en si generateLink falla):
    //    - user_id IS NULL → nunca usó la app → necesita crear contraseña
    //    - user_id IS SET  → usuario activo → ir directo a la app
    const hasLinkedAccount = !!clientUserId
    const setPasswordUrl = `${appOrigin}/auth/set-password?next=${encodeURIComponent(`/c/${clientToken}`)}`
    const directAppUrl   = `${appOrigin}/c/${clientToken}`

    let actionLink: string | null = null
    let isNewUser: boolean

    if (hasLinkedAccount) {
      // Retornante: magic link directo a la app
      isNewUser = false
      const { data: magicData, error: magicErr } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: emailLower,
        options: { redirectTo: directAppUrl },
      })
      if (magicErr) console.error('[assign-routine] magiclink error (retornante):', magicErr.message)
      actionLink = magicData?.properties?.action_link ?? directAppUrl
    } else {
      // Nuevo / sin contraseña: siempre mandar a set-password
      isNewUser = true

      // Intento 1: invite (crea el usuario si no existe)
      const { data: inviteData, error: inviteErr } =
        await supabaseAdmin.auth.admin.generateLink({
          type: 'invite',
          email: emailLower,
          options: {
            redirectTo: setPasswordUrl,
            data: { client_token: clientToken, full_name: clientName },
          },
        })

      if (!inviteErr && inviteData?.properties?.action_link) {
        actionLink = inviteData.properties.action_link as string
      } else {
        // Intento 2: el email ya existe en auth.users (invite anterior, nunca completó)
        // → magic link SIEMPRE a set-password, no a la app
        console.log('[assign-routine] invite falló (usuario existe):', inviteErr?.message, '— usando magiclink → set-password')
        const { data: magicData, error: magicErr } = await supabaseAdmin.auth.admin.generateLink({
          type: 'magiclink',
          email: emailLower,
          options: { redirectTo: setPasswordUrl },
        })
        if (magicErr) console.error('[assign-routine] magiclink error (nuevo sin contraseña):', magicErr.message)
        actionLink = magicData?.properties?.action_link ?? setPasswordUrl
      }
    }

    // Fallback si no se pudo generar link (poco probable pero seguro)
    if (!actionLink) {
      actionLink = isNewUser ? setPasswordUrl : directAppUrl
    }

    // b) Vincular la cuenta si ya existe en auth.users
    await supabaseAdmin.rpc('link_client_by_email_and_token', {
      p_email: emailLower,
      p_token: clientToken,
    })

    // c) Enviar email con el link correcto
    if (!process.env.RESEND_API_KEY) return

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [emailLower],
      subject: `${trainerName} te asignó ${routineLabel} en BLOX`,
      html: buildRoutineAssignedEmail({
        firstName,
        trainerName,
        routineLabel,
        actionLink,
        isNewUser,
      }),
    })
  } catch (err) {
    // No es crítico — la asignación ya se guardó.
    console.error('[assign-routine] notifyAthleteRoutineAssigned error:', err)
  }
}

function buildRoutineAssignedEmail({
  firstName,
  trainerName,
  routineLabel,
  actionLink,
  isNewUser,
}: {
  firstName: string
  trainerName: string
  routineLabel: string
  actionLink: string
  isNewUser: boolean
}): string {
  const f = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

  const ctaLabel   = isNewUser ? 'Crear mi cuenta y ver la rutina →' : 'Ver mi rutina →'
  const bodyText   = isNewUser
    ? `Para ver tu plan de entrenamiento, primero creá tu cuenta. Solo te lleva un minuto.`
    : `Ya tenés cuenta en BLOX. Hacé clic para ver tu rutina directamente.`
  const expireNote = isNewUser
    ? `<p style="margin:16px 0 0;color:#9ca3af;font-size:12px;">Este link es válido por 24 horas. Si venció, pedile a ${f(trainerName)} que te reenvíe la invitación.</p>`
    : ``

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
              <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">BLOX · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Tenés una nueva rutina! 💪
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                Hola <strong>${f(firstName)}</strong>,
              </p>
              <p style="margin:0 0 8px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                <strong>${f(trainerName)}</strong> te asignó <strong>${f(routineLabel)}</strong> en BLOX.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                ${bodyText}
              </p>
              <table cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${f(actionLink)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>
              ${expireNote}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibiste este mensaje porque ${f(trainerName)} te agregó a BLOX como atleta.
                Si no lo conocés, podés ignorar este email.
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
