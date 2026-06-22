// Script one-shot para reenviar invitación con el nuevo flujo permanente.
// Correr con: pnpm tsx scripts/send-invite-once.mts
// Borrar después de usar.

import { config } from 'dotenv'
config({ path: '.env.local' })

import { Resend } from 'resend'

const CLIENT_TOKEN = 'e5e34325d9b24cab8000ba4895cfa2f8'
const CLIENT_EMAIL = 'palo.aguero@hotmail.com'
const CLIENT_NAME  = 'palo'
const COACH_NAME   = 'Julián'
const HAS_ACCOUNT  = true  // user_id ya seteado → email de "accedé"

const APP_ORIGIN  = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
const clientAppUrl = `${APP_ORIGIN}/c/${CLIENT_TOKEN}`

function esc(s: string) {
  return s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
}

function emailShell(body: string) {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
        ${body}
        <tr><td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
          <p style="margin:0;color:#9ca3af;font-size:12px;">Recibiste este mensaje porque tu entrenador usa Blox. Si no lo conocés, ignorá este email.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

function buildAccessEmail(firstName: string, trainerDisplay: string, url: string) {
  return emailShell(`
    <tr><td style="background:#0c1e14;padding:32px 40px;">
      <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
      <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">¡Hola, ${esc(firstName)}! 👋</h1>
    </td></tr>
    <tr><td style="padding:32px 40px;">
      <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;"><strong>${esc(trainerDisplay)}</strong> te preparó una nueva rutina en Blox.</p>
      <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">Entrá con tu contraseña y revisá tu entrenamiento actualizado.</p>
      <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
        <tr><td style="background:#2a6b4a;border-radius:12px;">
          <a href="${esc(url)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Ver mi rutina →</a>
        </td></tr>
      </table>
      <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">Si el botón no funciona, copiá este link:<br/><a href="${esc(url)}" style="color:#2a6b4a;word-break:break-all;">${esc(url)}</a></p>
    </td></tr>
  `)
}

function buildSetupEmail(firstName: string, trainerDisplay: string, url: string) {
  return emailShell(`
    <tr><td style="background:#0c1e14;padding:32px 40px;">
      <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Tu app de entrenamiento</p>
      <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">¡Hola, ${esc(firstName)}! 👋</h1>
    </td></tr>
    <tr><td style="padding:32px 40px;">
      <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;"><strong>${esc(trainerDisplay)}</strong> preparó tu plan de entrenamiento en Blox.</p>
      <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">Tocá el botón para crear tu contraseña y acceder a tu rutina. El link es tuyo y no expira — podés usarlo siempre.</p>
      <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
        <tr><td style="background:#2a6b4a;border-radius:12px;">
          <a href="${esc(url)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Crear mi contraseña →</a>
        </td></tr>
      </table>
      <p style="margin:0;color:#9ca3af;font-size:12px;line-height:1.6;">Si el botón no funciona, copiá este link:<br/><a href="${esc(url)}" style="color:#2a6b4a;word-break:break-all;">${esc(url)}</a></p>
    </td></tr>
  `)
}

async function main() {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) { console.error('RESEND_API_KEY no encontrado en .env.local'); process.exit(1) }

  const resend = new Resend(resendKey)

  const subject = HAS_ACCOUNT
    ? `${COACH_NAME} te preparó una nueva rutina en BLOX`
    : `${COACH_NAME} te invitó a BLOX — creá tu acceso`

  const html = HAS_ACCOUNT
    ? buildAccessEmail(CLIENT_NAME, COACH_NAME, clientAppUrl)
    : buildSetupEmail(CLIENT_NAME, COACH_NAME, clientAppUrl)

  console.log(`Enviando email a ${CLIENT_EMAIL}...`)
  console.log(`Link: ${clientAppUrl}`)

  const { data, error } = await resend.emails.send({
    from: 'Blox <noreply@getblox.io>',
    to: [CLIENT_EMAIL],
    subject,
    html,
  })

  if (error) { console.error('Error:', error); process.exit(1) }
  console.log('✓ Email enviado. ID:', data?.id)
}

main().catch(console.error)
