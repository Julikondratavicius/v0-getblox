/**
 * POST /api/club/reset-password
 *
 * Flujo de recuperación de contraseña OTP para el panel de club.
 * No depende de la config de email de Supabase Auth.
 *
 * { action: 'send', email }
 *   → genera código 6 dígitos, lo guarda hasheado, lo envía por Resend
 *
 * { action: 'verify', email, token, new_password }
 *   → verifica hash, actualiza contraseña vía admin API, marca token como usado
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { randomInt, createHash } from 'crypto'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/security/rate-limit'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as {
      action:       'send' | 'verify'
      email:        string
      token?:       string
      new_password?: string
    }

    const email = body.email?.trim().toLowerCase()
    if (!email) {
      return NextResponse.json({ error: 'Email requerido.' }, { status: 400 })
    }

    // ── Rate limiting ─────────────────────────────────────────────────
    // Va ANTES de crear el cliente admin y antes de cualquier trabajo: un
    // request bloqueado no debe costar ni una conexión a Supabase.
    //
    // `send`   → 3 por email/hora (un usuario real pide uno, quizás dos) y
    //            10 por IP/hora, para que nadie queme la cuota de Resend ni
    //            le bombardee la casilla al dueño de un club.
    // `verify` → 5 por email cada 15 min (la vida del OTP). ESTE es el que
    //            importa: el código son 6 dígitos, y sin tope de intentos un
    //            script recorre el millón de combinaciones dentro de la
    //            ventana y se queda con la cuenta del club. Con 5 intentos la
    //            probabilidad pasa a ser 5 en 1.000.000. El tope por IP corta
    //            el intento de rotar direcciones.
    const isSend = body.action === 'send'

    const [byEmail, byIp] = await Promise.all([
      checkRateLimit({
        scope: isSend ? 'reset-password:send:email' : 'reset-password:verify:email',
        identifier: email,
        limit: isSend ? 3 : 5,
        windowSeconds: isSend ? 3600 : 900,
      }),
      checkRateLimit({
        scope: isSend ? 'reset-password:send:ip' : 'reset-password:verify:ip',
        identifier: getClientIp(req),
        limit: isSend ? 10 : 20,
        windowSeconds: isSend ? 3600 : 900,
      }),
    ])

    if (!byEmail.allowed || !byIp.allowed) {
      return tooManyRequests(
        byEmail.allowed ? byIp : byEmail,
        isSend
          ? 'Pediste demasiados códigos. Esperá unos minutos y volvé a intentar.'
          : 'Demasiados intentos fallidos. Esperá unos minutos y pedí un código nuevo.',
      )
    }

    const supabase = getAdmin()

    // ── SEND ──────────────────────────────────────────────────────────
    if (body.action === 'send') {
      // Verificar que el usuario existe en auth.users (sin revelar si no existe)
      const { data: linkData } = await supabase.auth.admin.generateLink({
        type: 'recovery',
        email,
      })

      if (linkData?.user?.id) {
        const userId = linkData.user.id

        // Generar OTP de 6 dígitos
        const otp       = String(randomInt(0, 1_000_000)).padStart(6, '0')
        const tokenHash = hashToken(otp)

        // Limpiar tokens anteriores del mismo email
        await supabase
          .from('password_reset_tokens')
          .delete()
          .eq('email', email)

        // Guardar nuevo token (hash)
        await supabase.from('password_reset_tokens').insert({
          email,
          user_id:    userId,
          token_hash: tokenHash,
        })

        // Enviar por Resend
        if (process.env.RESEND_API_KEY) {
          const resend   = new Resend(process.env.RESEND_API_KEY)
          const safeOtp  = esc(otp)
          const safeEmail = esc(email)

          await resend.emails.send({
            from:    'Blox <noreply@getblox.io>',
            to:      [email],
            subject: `${otp} — Tu código de recuperación · BLOX`,
            html: `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f0f9f4;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9f4;padding:40px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #c8ecd8;">
      <tr><td style="background:#0c1e14;padding:28px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">BLOX · Panel de Club</p>
        <p style="margin:10px 0 0;color:#ffffff;font-size:22px;font-weight:800;line-height:1.3;">Recuperar contraseña</p>
      </td></tr>
      <tr><td style="padding:36px 40px;text-align:center;">
        <p style="margin:0 0 8px;color:#5e5d5c;font-size:14px;">Tu código de recuperación (válido 15 min)</p>
        <div style="display:inline-block;background:#f0f9f4;border:2px solid #72e0a0;border-radius:12px;padding:16px 32px;margin:8px 0 20px;">
          <span style="font-size:36px;font-weight:900;letter-spacing:8px;color:#0c1e14;font-family:monospace;">${safeOtp}</span>
        </div>
        <p style="margin:0;color:#9ca3af;font-size:12px;">
          Si no solicitaste este código, ignorá este email.<br/>
          Este código es para <strong>${safeEmail}</strong>.
        </p>
      </td></tr>
      <tr><td style="padding:16px 40px 24px;border-top:1px solid #f0f9f4;">
        <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">BLOX · Panel de Club — getblox.io</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
          })
        }
      }

      // Responder siempre igual (no revelar si el email existe)
      return NextResponse.json({ ok: true })
    }

    // ── VERIFY ────────────────────────────────────────────────────────
    if (body.action === 'verify') {
      const { token, new_password } = body
      if (!token?.trim() || !new_password || new_password.length < 6) {
        return NextResponse.json({ error: 'Datos incompletos.' }, { status: 400 })
      }

      const tokenHash = hashToken(token.trim())

      const { data: resetRecord } = await supabase
        .from('password_reset_tokens')
        .select('id, user_id, expires_at, used_at')
        .eq('email', email)
        .eq('token_hash', tokenHash)
        .is('used_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle()

      if (!resetRecord) {
        return NextResponse.json(
          { error: 'Código incorrecto o vencido. Solicitá uno nuevo.' },
          { status: 400 },
        )
      }

      // Actualizar contraseña
      const { error: updateErr } = await supabase.auth.admin.updateUserById(
        resetRecord.user_id,
        { password: new_password },
      )

      if (updateErr) {
        return NextResponse.json(
          { error: 'No se pudo actualizar la contraseña. Intentá de nuevo.' },
          { status: 500 },
        )
      }

      // Marcar token como usado
      await supabase
        .from('password_reset_tokens')
        .update({ used_at: new Date().toISOString() })
        .eq('id', resetRecord.id)

      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Acción inválida.' }, { status: 400 })
  } catch (err) {
    console.error('[club/reset-password]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
