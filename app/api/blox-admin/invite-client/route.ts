import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { athleteLinkOrigin } from '@/lib/brand'

/**
 * POST /api/blox-admin/invite-client
 *
 * Envía un email al cliente con el link permanente a su app (/c/[token]).
 * Si ya tiene cuenta vinculada: email de "accedé a tu rutina".
 * Si es primera vez: email de "creá tu contraseña".
 *
 * Ya NO usa inviteUserByEmail de Supabase — el link no expira.
 * La cuenta se crea la primera vez que el cliente visita /c/[token] y
 * completa el formulario de contraseña (via /api/client/setup-account).
 *
 * Body: { clientEmail, clientName, clientToken, coachName? }
 */
export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
  }

  const supabaseAdmin = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Verificar sesión del coach
  const authHeader = request.headers.get('Authorization')
  const bearerToken = authHeader?.replace('Bearer ', '')
  if (!bearerToken) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(bearerToken)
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

  // Verificar que el cliente pertenece al coach y obtener su estado
  const { data: clientRow } = await supabaseAdmin
    .from('clients')
    .select('id, user_id')
    .eq('client_token', clientToken)
    .eq('trainer_id', user.id)
    .maybeSingle()

  if (!clientRow) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

  const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? athleteLinkOrigin()
  const clientAppUrl = `${appOrigin}/c/${clientToken}`
  const email = clientEmail.trim().toLowerCase()
  const firstName = clientName.trim().split(/\s+/)[0] ?? clientName
  const trainerDisplay = coachName?.trim() || 'Tu entrenador'

  if (!process.env.RESEND_API_KEY) {
    console.warn('[invite-client] RESEND_API_KEY no configurado, saltando email')
    return NextResponse.json({ success: true, email_sent: false })
  }

  const resend = new Resend(process.env.RESEND_API_KEY)

  try {
    const hasAccount = !!clientRow.user_id
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [email],
      subject: hasAccount
        ? `${trainerDisplay} te preparó una nueva rutina en BLOX`
        : `${trainerDisplay} te invitó a BLOX — creá tu acceso`,
      html: hasAccount
        ? buildAccessEmail({ firstName, trainerDisplay, clientAppUrl })
        : buildSetupEmail({ firstName, trainerDisplay, clientAppUrl }),
    })
  } catch (emailErr) {
    console.error('[invite-client] error enviando email:', emailErr)
    return NextResponse.json({ error: 'No se pudo enviar el email' }, { status: 500 })
  }

  return NextResponse.json({ success: true, email_sent: true })
}

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function emailShell(body: string) {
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
          ${body}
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

function buildSetupEmail({
  firstName,
  trainerDisplay,
  clientAppUrl,
}: {
  firstName: string
  trainerDisplay: string
  clientAppUrl: string
}) {
  return emailShell(`
    <tr>
      <td style="background:#0c1e14;padding:32px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
          ¡Hola, ${esc(firstName)}! 👋
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 40px;">
        <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
          <strong>${esc(trainerDisplay)}</strong> preparó tu plan de entrenamiento en Blox.
        </p>
        <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
          Tocá el botón para crear tu contraseña y acceder a tu rutina. El link es tuyo y no expira — podés usarlo siempre.
        </p>
        <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
          <tr>
            <td style="background:#2a6b4a;border-radius:12px;">
              <a href="${esc(clientAppUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                Crear mi contraseña →
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
          Si el botón no funciona, copiá este link en tu navegador:<br/>
          <a href="${esc(clientAppUrl)}" style="color:#2a6b4a;word-break:break-all;">${esc(clientAppUrl)}</a>
        </p>
      </td>
    </tr>
  `)
}

function buildAccessEmail({
  firstName,
  trainerDisplay,
  clientAppUrl,
}: {
  firstName: string
  trainerDisplay: string
  clientAppUrl: string
}) {
  return emailShell(`
    <tr>
      <td style="background:#0c1e14;padding:32px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
        <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
          ¡Hola, ${esc(firstName)}! 👋
        </h1>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 40px;">
        <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
          <strong>${esc(trainerDisplay)}</strong> te preparó una nueva rutina en Blox.
        </p>
        <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
          Entrá con tu contraseña y revisá tu entrenamiento actualizado.
        </p>
        <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
          <tr>
            <td style="background:#2a6b4a;border-radius:12px;">
              <a href="${esc(clientAppUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                Ver mi rutina →
              </a>
            </td>
          </tr>
        </table>
        <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
          Si el botón no funciona, copiá este link:<br/>
          <a href="${esc(clientAppUrl)}" style="color:#2a6b4a;word-break:break-all;">${esc(clientAppUrl)}</a>
        </p>
      </td>
    </tr>
  `)
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
