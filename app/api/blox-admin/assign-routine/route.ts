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

    // Verificar que la rutina pertenece al coach
    const { data: routine, error: eRoutine } = await supabaseAdmin
      .from('routines')
      .select('id, trainer_id')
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
      const { error: eAssign } = await supabaseAdmin
        .from('routine_assignments')
        .insert({ routine_id: routineId, client_id: clientId })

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

    // 3) Notificar al atleta: vincular cuenta + enviar email con el link a su rutina
    void notifyAthleteRoutineAssigned(supabaseAdmin, {
      trainerId: user.id,
      clientId,
      routineName: routineName ?? null,
    })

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
        .select('email, name, client_token')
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
    const trainerName = (trainerRes.data as { name?: string } | null)?.name ?? 'Tu entrenador'

    if (!clientEmail || !clientToken) return

    // a) Vincular la cuenta del atleta si ya existe en auth.users
    const { data: linkResult, error: linkErr } = await supabaseAdmin.rpc(
      'link_client_by_email_and_token',
      { p_email: clientEmail.trim().toLowerCase(), p_token: clientToken },
    )
    if (linkErr) {
      console.warn('[assign-routine] link_client error:', linkErr.message)
    } else {
      console.info('[assign-routine] link result:', linkResult)
    }

    // b) Enviar email al atleta
    if (!process.env.RESEND_API_KEY) return

    const appOrigin    = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
    const clientAppUrl = `${appOrigin}/c/${clientToken}`
    const firstName    = clientName.split(' ')[0] ?? clientName
    const routineLabel = opts.routineName ?? 'una nueva rutina'

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [clientEmail.trim().toLowerCase()],
      subject: `${trainerName} te asignó ${routineLabel}`,
      html: buildRoutineAssignedEmail({ firstName, trainerName, routineLabel, clientAppUrl }),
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
  clientAppUrl,
}: {
  firstName: string
  trainerName: string
  routineLabel: string
  clientAppUrl: string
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
              <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Nueva rutina! 💪
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                Hola <strong>${f(firstName)}</strong>,
              </p>
              <p style="margin:0 0 16px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                <strong>${f(trainerName)}</strong> te asignó <strong>${f(routineLabel)}</strong>.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                Entrá a tu app para ver el plan completo y empezar a entrenar.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${f(clientAppUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      Ver mi rutina →
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                Si el botón no funciona, copiá este link:<br/>
                <a href="${f(clientAppUrl)}" style="color:#2a6b4a;word-break:break-all;">${f(clientAppUrl)}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibiste este mensaje porque tu entrenador usa Blox para gestionar tus rutinas.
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
