import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

/**
 * POST /api/blox-admin/invite-client
 *
 * Crea un usuario en Supabase Auth (si no existe) y le envía un email de
 * invitación con un link para que el alumno establezca su contraseña.
 *
 * Si el usuario ya existe, lo vincula directamente al cliente usando
 * link_client_by_email_and_token (SECURITY DEFINER, service_role) y le
 * envía un email de notificación con el link a su app.
 *
 * Body: { clientEmail, clientName, clientToken, coachName? }
 */
export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
  }

  const supabaseAdmin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

  // Verificar sesión del coach
  const authHeader = request.headers.get('Authorization')
  const token = authHeader?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await request.json() as {
    clientEmail?: string
    clientName?: string
    clientToken?: string
    coachName?: string
  }
  const { clientEmail, clientName, clientToken, coachName } = body
  if (!clientEmail || !clientName || !clientToken) {
    return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
  }

  // Verificar que el cliente pertenece al coach
  const { data: clientRow } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('client_token', clientToken)
    .eq('trainer_id', user.id)
    .maybeSingle()

  if (!clientRow) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

  const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
  const redirectTo = `${appOrigin}/auth/set-password?next=${encodeURIComponent(`/c/${clientToken}`)}`
  const clientAppUrl = `${appOrigin}/c/${clientToken}`

  const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    clientEmail.trim().toLowerCase(),
    {
      data: { client_token: clientToken, full_name: clientName },
      redirectTo,
    },
  )

  if (inviteError) {
    const alreadyExists = inviteError.message.toLowerCase().includes('already registered')
      || inviteError.message.toLowerCase().includes('already been registered')
      || inviteError.code === 'email_exists'

    if (!alreadyExists) {
      console.error('[invite-client]', inviteError)
      return NextResponse.json({ error: inviteError.message }, { status: 500 })
    }

    // Usuario ya existe → vincular directamente usando la función server-side
    // (SECURITY DEFINER, accede a auth.users por email sin exponerlo al cliente)
    const { data: linkResult, error: linkError } = await supabaseAdmin.rpc(
      'link_client_by_email_and_token',
      { p_email: clientEmail.trim().toLowerCase(), p_token: clientToken },
    )

    if (linkError) {
      console.error('[invite-client] link_client_by_email_and_token error:', linkError)
    } else {
      const result = linkResult as { ok: boolean; reason: string } | null
      console.info('[invite-client] link result:', result)
    }

    // Notificar al usuario existente con un email de acceso directo
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY)
        const firstName = clientName.split(' ')[0] ?? clientName
        const trainerDisplay = coachName?.trim() || 'Tu entrenador'
        await resend.emails.send({
          from: 'Blox <noreply@getblox.io>',
          to: [clientEmail.trim().toLowerCase()],
          subject: `${trainerDisplay} te agregó a BLOX`,
          html: buildExistingUserEmail({ firstName, trainerDisplay, clientAppUrl }),
        })
      } catch (emailErr) {
        console.error('[invite-client] error enviando email a usuario existente:', emailErr)
      }
    }

    return NextResponse.json({ success: true, already_exists: true })
  }

  return NextResponse.json({ success: true })
}

function buildExistingUserEmail({
  firstName,
  trainerDisplay,
  clientAppUrl,
}: {
  firstName: string
  trainerDisplay: string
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
            <td style="background:#2a6b4a;padding:32px 40px;">
              <p style="margin:0;color:#a8d8bc;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Hola, ${f(firstName)}! 👋
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                <strong>${f(trainerDisplay)}</strong> te agregó a su equipo en Blox.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                Ya tenés una cuenta. Hacé clic en el botón para entrar directamente a tu app con tus datos de siempre.
              </p>
              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${f(clientAppUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      Entrar a mi app →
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
                Recibiste este mensaje porque tu entrenador usa Blox. Si no lo conocés, ignorá este email.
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

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
