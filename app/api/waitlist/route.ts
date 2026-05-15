import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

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
    const body = await request.json() as { email?: unknown; ref?: unknown }
    const email = typeof body.email === 'string' ? body.email.trim() : ''
    const ref = typeof body.ref === 'string' && body.ref.trim().length > 0
      ? body.ref.trim().toUpperCase()
      : null

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }

    // ── Guardar en Supabase + calcular posición ───────────────────────────
    let position: number | null = null

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (supabaseUrl && serviceRoleKey) {
      const supabase = createClient(supabaseUrl, serviceRoleKey)

      // Upsert: si el email ya existe, no falla — solo actualiza created_at
      const upsertPayload: Record<string, string> = { email }
      if (ref) upsertPayload.referred_by = ref
      await supabase
        .from('waitlist_signups')
        .upsert(upsertPayload, { onConflict: 'email', ignoreDuplicates: true })

      // Contar posición real en la fila
      const { count } = await supabase
        .from('waitlist_signups')
        .select('*', { count: 'exact', head: true })

      // Offset configurable (para arrancar con social proof inicial)
      const offset = parseInt(process.env.WAITLIST_POSITION_OFFSET ?? '50', 10)
      position = (count ?? 0) + offset
    } else {
      console.info('[waitlist] Sin Supabase configurado — solo email, sin posición')
    }

    // ── Enviar email de notificación al equipo ────────────────────────────
    if (!process.env.RESEND_API_KEY) {
      console.info('[waitlist] Sin RESEND_API_KEY — registro guardado sin email:', email)
      return NextResponse.json({ success: true, position })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    const safeEmail = escapeHtml(email)
    const positionText = position !== null ? ` · Posición #${position}` : ''

    await resend.emails.send({
      from: 'Blox Waitlist <onboarding@resend.dev>',
      to: ['getbloxapp@gmail.com'],
      subject: `🎉 Nuevo registro en la waitlist de Blox${positionText}`,
      html: `
        <div style="font-family: sans-serif; padding: 24px;">
          <h2 style="color: #2a6b4a;">Nuevo registro en la waitlist</h2>
          <p><strong>Email:</strong> ${safeEmail}</p>
          ${position !== null ? `<p><strong>Posición en la fila:</strong> #${position}</p>` : ''}
          <p><strong>Fecha:</strong> ${escapeHtml(new Date().toLocaleString('es-AR'))}</p>
        </div>
      `,
    })

    return NextResponse.json({ success: true, position })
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
