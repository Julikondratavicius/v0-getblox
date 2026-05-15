import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/** Escapa caracteres HTML para prevenir inyección en emails */
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[send-invitation] Faltan env vars')
      return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
    }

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
      clientEmail?: string
      clientName?: string
      clientToken?: string
      routineName?: string
      coachName?: string
    }

    const { clientEmail, clientName, clientToken, routineName, coachName } = body

    if (!clientEmail || !clientName || !clientToken) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    // Verificar que el coach es dueño del cliente (seguridad)
    const { data: clientRow } = await supabaseAdmin
      .from('clients')
      .select('id')
      .eq('client_token', clientToken)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (!clientRow) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
    }

    if (!process.env.RESEND_API_KEY) {
      // Sin Resend configurado → no enviar, pero no bloquear la asignación
      return NextResponse.json({ success: true, sent: false, reason: 'RESEND_API_KEY no configurado' })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const firstName = escapeHtml(clientName.split(' ')[0] ?? clientName)
    // Link directo a la rutina — la página /rutina es pública (no requiere auth)
    const appUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.getblox.io'}/c/${encodeURIComponent(clientToken)}/rutina`
    const trainerDisplay = escapeHtml(coachName?.trim() || 'Tu entrenador')
    const routineDisplay = escapeHtml(routineName?.trim() || 'una nueva rutina')
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [clientEmail],
      subject: `${coachName?.trim() || 'Tu entrenador'} te asignó una rutina de entrenamiento`,
      html: `<!DOCTYPE html>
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

          <!-- Header verde -->
          <tr>
            <td style="background:#2a6b4a;padding:32px 40px;">
              <p style="margin:0;color:#a8d8bc;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Hola, ${firstName}! 👋
              </h1>
            </td>
          </tr>

          <!-- Cuerpo -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                <strong>${trainerDisplay}</strong> te asignó <strong>${routineDisplay}</strong>.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                Hacé clic en el botón para ver tu rutina completa. No necesitás crear una cuenta para verla.
              </p>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${appUrl}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      Ver mi rutina →
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">
                Si el botón no funciona, copiá este link en tu navegador:<br/>
                <a href="${appUrl}" style="color:#2a6b4a;word-break:break-all;">${appUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibiste este mensaje porque tu entrenador usa Blox para gestionar tus rutinas.
                Si no lo conocés, ignorá este email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    })

    return NextResponse.json({ success: true, sent: true })
  } catch (error) {
    console.error('[send-invitation] Error:', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
