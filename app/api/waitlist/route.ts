import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

/** Waitlist sin persistencia de servidor (Firebase retirado). La UI sigue respondiendo OK. */
export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return NextResponse.json({ ok: false, error: 'JSON inválido' }, { status: 400 })
    }

    const emailRaw = body.email
    if (
      emailRaw === undefined ||
      emailRaw === null ||
      (typeof emailRaw === 'string' && emailRaw.trim() === '')
    ) {
      return NextResponse.json({ ok: false, error: 'El email es obligatorio' }, { status: 400 })
    }

    const emailStr =
      typeof emailRaw === 'string' ? emailRaw.trim() : String(emailRaw).trim()

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailStr)) {
      return NextResponse.json({ ok: false, error: 'Email inválido' }, { status: 400 })
    }

    return NextResponse.json({
      ok: true,
      message: 'Registro exitoso. Te avisamos cuando abramos.',
    })
  } catch (error) {
    console.error('[api/waitlist POST]', error)
    return NextResponse.json({ ok: false, error: 'Error interno' }, { status: 500 })
  }
}
