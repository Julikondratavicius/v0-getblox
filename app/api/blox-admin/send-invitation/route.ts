/**
 * POST /api/blox-admin/send-invitation
 *
 * Envía el email de invitación cuando el coach asigna una rutina desde el modal.
 *
 * Lógica de "nuevo vs. retornante":
 *   Se basa en clients.user_id, NO en si generateLink falla:
 *   - user_id IS NULL  → el alumno nunca usó la app → enviar a /auth/set-password
 *   - user_id IS SET   → el alumno ya tiene cuenta activa → enviar directo a /c/{token}
 *
 * Flujos resultantes:
 *   Nuevo (user_id null, no existe en auth.users)  → type 'invite'     → /auth/set-password?next=/c/{token}
 *   Nuevo (user_id null, ya existe en auth.users)  → type 'magiclink'  → /auth/set-password?next=/c/{token}
 *   Retornante (user_id set)                       → type 'magiclink'  → /c/{token}
 */

import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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
    const supabaseUrl     = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey  = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[send-invitation] Faltan env vars')
      return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabaseAdmin: any = createClient(supabaseUrl, serviceRoleKey)

    // ── Verificar sesión del coach ──────────────────────────────────────────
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

    // ── Seguridad + estado del alumno ───────────────────────────────────────
    // Traemos también user_id para saber si el alumno ya usó la app alguna vez.
    const { data: clientRow } = await supabaseAdmin
      .from('clients')
      .select('id, user_id')
      .eq('client_token', clientToken)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (!clientRow) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
    }

    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json({ success: true, sent: false, reason: 'RESEND_API_KEY no configurado' })
    }

    // ── Determinar si es nuevo o retornante ────────────────────────────────
    // user_id null → nunca inició sesión → necesita crear contraseña
    // user_id set  → ya tiene cuenta activa → ir directo a la app
    const hasLinkedAccount = !!clientRow.user_id

    const appOrigin      = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
    const emailLower     = clientEmail.trim().toLowerCase()
    const setPasswordUrl = `${appOrigin}/auth/set-password?next=${encodeURIComponent(`/c/${clientToken}`)}`
    const directAppUrl   = `${appOrigin}/c/${clientToken}`

    let actionLink: string
    let isNewUser: boolean

    if (hasLinkedAccount) {
      // ── Retornante: ya usó la app, ir directo ──────────────────────────
      isNewUser = false
      const { data: magicData, error: magicErr } =
        await supabaseAdmin.auth.admin.generateLink({
          type: 'magiclink',
          email: emailLower,
          options: { redirectTo: directAppUrl },
        })
      if (magicErr) {
        console.error('[send-invitation] magiclink error (retornante):', magicErr.message)
      }
      actionLink = magicData?.properties?.action_link ?? directAppUrl
    } else {
      // ── Nuevo / sin contraseña: siempre mandar a set-password ─────────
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
        // Usuario creado o link de invite generado
        actionLink = inviteData.properties.action_link as string
      } else {
        // Intento 2: el email ya existe en auth.users (invite anterior, nunca completó)
        // → magic link pero SIEMPRE hacia set-password, no a la app
        console.log('[send-invitation] invite falló (usuario existe):', inviteErr?.message, '— usando magiclink → set-password')
        const { data: magicData, error: magicErr } =
          await supabaseAdmin.auth.admin.generateLink({
            type: 'magiclink',
            email: emailLower,
            options: { redirectTo: setPasswordUrl },
          })
        if (magicErr) {
          console.error('[send-invitation] magiclink error (nuevo sin contraseña):', magicErr.message)
        }
        actionLink = magicData?.properties?.action_link ?? setPasswordUrl
      }
    }

    // Vincular la cuenta si ya existe en auth.users (idempotente)
    await supabaseAdmin.rpc('link_client_by_email_and_token', {
      p_email: emailLower,
      p_token: clientToken,
    })

    // ── Enviar email ────────────────────────────────────────────────────────
    const firstName      = escapeHtml(clientName.split(' ')[0] ?? clientName)
    const trainerDisplay = escapeHtml(coachName?.trim() || 'Tu entrenador')
    const routineDisplay = escapeHtml(routineName?.trim() || 'una nueva rutina')

    const ctaLabel = isNewUser
      ? 'Crear mi cuenta y ver la rutina →'
      : 'Ver mi rutina →'

    const bodyText = isNewUser
      ? `Para ver tu plan de entrenamiento, primero creá tu contraseña. Solo te lleva un minuto.`
      : `Ya tenés cuenta en BLOX. Hacé clic para ver tu rutina directamente.`

    const expireNote = isNewUser
      ? `<p style="margin:16px 0 0;color:#9ca3af;font-size:12px;">Este link es válido por 24 horas. Si venció, pedile a ${trainerDisplay} que te reenvíe la invitación.</p>`
      : ``

    const safeLink = escapeHtml(actionLink)

    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({
      from: 'Blox <noreply@getblox.io>',
      to:   [emailLower],
      subject: `${coachName?.trim() || 'Tu entrenador'} te asignó ${routineName?.trim() || 'una rutina'} en BLOX`,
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

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#1a3829,#2a6b4a);padding:32px 40px;">
              <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">BLOX · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Tenés una nueva rutina! 💪
              </h1>
            </td>
          </tr>

          <!-- Cuerpo -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                Hola <strong>${firstName}</strong>,
              </p>
              <p style="margin:0 0 8px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                <strong>${trainerDisplay}</strong> te asignó <strong>${routineDisplay}</strong> en BLOX.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                ${bodyText}
              </p>

              <!-- CTA -->
              <table cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${safeLink}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      ${ctaLabel}
                    </a>
                  </td>
                </tr>
              </table>
              ${expireNote}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibiste este mensaje porque ${trainerDisplay} te agregó a BLOX como atleta.
                Si no lo conocés, podés ignorar este email.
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
