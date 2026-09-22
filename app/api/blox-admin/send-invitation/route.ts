/**
 * POST /api/blox-admin/send-invitation
 *
 * Envía el email de invitación cuando el coach asigna una rutina desde el modal.
 * Usa el link permanente /c/[token] — nunca expira.
 * La app detecta si el cliente es nuevo o retornante via /api/client/check.
 */

import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { athleteLinkOrigin } from '@/lib/brand'

function f(s: string): string {
  return s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
}

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl    = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabaseAdmin: any = createClient(supabaseUrl, serviceRoleKey)

    const authHeader = request.headers.get('Authorization')
    const token = authHeader?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await request.json() as {
      clientEmail?:  string
      clientName?:   string
      clientToken?:  string
      routineName?:  string
      coachName?:    string
    }
    const { clientEmail, clientName, clientToken, routineName, coachName } = body

    if (!clientEmail || !clientName || !clientToken) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    const { data: clientRow } = await supabaseAdmin
      .from('clients')
      .select('id, user_id')
      .eq('client_token', clientToken)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (!clientRow) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ success: true, sent: false, reason: 'RESEND_API_KEY no configurado' })
    }

    const appOrigin    = process.env.NEXT_PUBLIC_APP_URL ?? athleteLinkOrigin()
    const emailLower   = clientEmail.trim().toLowerCase()
    const directAppUrl = `${appOrigin}/c/${clientToken}`
    const isNewUser    = !clientRow.user_id

    const firstName      = clientName.trim().split(/\s+/)[0] ?? clientName
    const trainerDisplay = coachName?.trim() || 'Tu entrenador'
    const routineDisplay = routineName?.trim() || 'una nueva rutina'

    const ctaLabel = isNewUser ? 'Crear mi contraseña y ver la rutina →' : 'Ver mi rutina →'
    const bodyText = isNewUser
      ? `Para ver tu plan de entrenamiento, creá tu contraseña. Solo te lleva un minuto. El link no expira — podés usarlo siempre.`
      : `Ya tenés cuenta en BLOX. Hacé clic para ver tu rutina directamente.`

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to: [emailLower],
      subject: `${trainerDisplay} te asignó ${routineDisplay} en BLOX`,
      html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
        <tr>
          <td style="background:linear-gradient(135deg,#1a3829,#2a6b4a);padding:32px 40px;">
            <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">BLOX · Tu app de entrenamiento</p>
            <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">¡Tenés una nueva rutina! 💪</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 40px;">
            <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">Hola <strong>${f(firstName)}</strong>,</p>
            <p style="margin:0 0 8px;color:#5e5d5c;font-size:15px;line-height:1.6;">
              <strong>${f(trainerDisplay)}</strong> te asignó <strong>${f(routineDisplay)}</strong> en BLOX.
            </p>
            <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">${bodyText}</p>
            <table cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#2a6b4a;border-radius:12px;">
                  <a href="${f(directAppUrl)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">${ctaLabel}</a>
                </td>
              </tr>
            </table>
            <p style="margin:16px 0 0;color:#9ca3af;font-size:12px;word-break:break-all;">
              <a href="${f(directAppUrl)}" style="color:#2a6b4a;">${f(directAppUrl)}</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
            <p style="margin:0;color:#9ca3af;font-size:12px;">
              Recibiste este mensaje porque ${f(trainerDisplay)} te agregó a BLOX como atleta. Si no lo conocés, ignorá este email.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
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
