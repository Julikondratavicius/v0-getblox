import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'

/** Escapa caracteres HTML para evitar inyección en emails */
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
    const body = await request.json() as { email?: unknown }
    const email = typeof body.email === 'string' ? body.email.trim() : ''

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }

    if (!process.env.RESEND_API_KEY) {
      // Sin Resend configurado, registrar sin enviar email
      console.info('[waitlist] Email sin RESEND_API_KEY:', email)
      return NextResponse.json({ success: true })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const safeEmail = escapeHtml(email)

    await resend.emails.send({
      from: 'Blox Waitlist <onboarding@resend.dev>',
      to: ['getbloxapp@gmail.com'],
      subject: '🎉 Nuevo registro en la waitlist de Blox',
      html: `
        <div style="font-family: sans-serif; padding: 24px;">
          <h2 style="color: #2a6b4a;">Nuevo registro en la waitlist</h2>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Fecha:</strong> ${escapeHtml(new Date().toLocaleString('es-AR'))}</p>
        </div>
      `,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Waitlist error:', error)
    return NextResponse.json(
      { error: 'Error interno. Intentá de nuevo.' },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
