import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

/** Perfil post-registro: validación solamente (sin Firebase). */
export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return NextResponse.json({ ok: false, error: 'JSON inválido' }, { status: 400 })
    }

    const emailRaw = body.email
    const emailStr =
      typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : ''
    const rol = typeof body.rol === 'string' ? body.rol.trim() : ''
    const dolor = typeof body.dolor === 'string' ? body.dolor.trim() : ''
    const clientes = typeof body.clientes === 'string' ? body.clientes.trim() : ''

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailStr || !emailRegex.test(emailStr)) {
      return NextResponse.json({ ok: false, error: 'Email inválido' }, { status: 400 })
    }

    if (!rol || !dolor || !clientes) {
      return NextResponse.json(
        { ok: false, error: 'Completá todas las respuestas' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      ok: true,
      message: 'Perfil guardado.',
    })
  } catch (error) {
    console.error('[api/waitlist/profile POST]', error)
    return NextResponse.json({ ok: false, error: 'Error interno' }, { status: 500 })
  }
}
