import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

type FeedbackBody = {
  category: 'general' | 'bug' | 'idea'
  message: string
  source: 'athlete' | 'coach'
  screenshotUrl: string | null
  page: string | null
  userEmail: string | null
  userName: string | null
}

export async function POST(request: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Config incompleta' }, { status: 500 })
  }

  const body = (await request.json()) as FeedbackBody
  const { category, message, source, screenshotUrl, page, userEmail, userName } = body

  if (!message?.trim()) {
    return NextResponse.json({ error: 'Mensaje requerido' }, { status: 400 })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey)

  // Insertar en la tabla feedback
  const { error: dbErr } = await supabase.from('feedback').insert({
    source,
    category,
    message: message.trim(),
    screenshot_url: screenshotUrl ?? null,
    page: page ?? null,
  })
  if (dbErr) {
    console.error('[feedback] db insert error:', dbErr.message)
    // No fallar si la tabla no existe — el email igual se envía
  }

  // Enviar email a getbloxapp@gmail.com
  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const senderLabel = userName || userEmail || source
    const subjectLine = `Feedback de ${senderLabel}`

    const categoryLabel: Record<string, string> = {
      general: 'General',
      bug: 'Bug',
      idea: 'Idea',
    }

    const html = `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"/></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;">
        <tr>
          <td style="background:#0c1e14;padding:24px 32px;">
            <p style="margin:0;color:#72e0a0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;">BLOX · Feedback</p>
            <h1 style="margin:6px 0 0;color:#ffffff;font-size:20px;font-weight:700;">${escHtml(subjectLine)}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 32px;">
            <table cellpadding="0" cellspacing="0" style="margin-bottom:20px;width:100%;">
              <tr>
                <td style="width:90px;color:#9ca3af;font-size:12px;padding:4px 0;vertical-align:top;">Fuente</td>
                <td style="color:#302f2b;font-size:13px;font-weight:600;padding:4px 0;">${source === 'athlete' ? 'App del atleta' : 'Panel del coach'}</td>
              </tr>
              <tr>
                <td style="width:90px;color:#9ca3af;font-size:12px;padding:4px 0;vertical-align:top;">Categoría</td>
                <td style="color:#302f2b;font-size:13px;font-weight:600;padding:4px 0;">${categoryLabel[category] ?? category}</td>
              </tr>
              ${userEmail ? `<tr>
                <td style="width:90px;color:#9ca3af;font-size:12px;padding:4px 0;vertical-align:top;">Email</td>
                <td style="color:#302f2b;font-size:13px;padding:4px 0;">${escHtml(userEmail)}</td>
              </tr>` : ''}
              ${page ? `<tr>
                <td style="width:90px;color:#9ca3af;font-size:12px;padding:4px 0;vertical-align:top;">Página</td>
                <td style="color:#5e5d5c;font-size:12px;padding:4px 0;">${escHtml(page)}</td>
              </tr>` : ''}
            </table>
            <div style="background:#f5f5f0;border-radius:10px;padding:16px 20px;">
              <p style="margin:0;color:#302f2b;font-size:15px;line-height:1.65;white-space:pre-wrap;">${escHtml(message.trim())}</p>
            </div>
            ${screenshotUrl ? `<p style="margin:16px 0 0;"><a href="${escHtml(screenshotUrl)}" style="color:#2a6b4a;font-size:13px;">Ver screenshot →</a></p>` : ''}
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

    try {
      await resend.emails.send({
        from: 'Blox Feedback <noreply@getblox.io>',
        to: ['getbloxapp@gmail.com'],
        subject: subjectLine,
        html,
      })
    } catch (emailErr) {
      console.error('[feedback] email error:', emailErr)
      // No fallar si el email no se pudo enviar — el feedback ya está en la DB
    }
  }

  return NextResponse.json({ ok: true })
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}
