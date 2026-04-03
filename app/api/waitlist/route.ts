import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return NextResponse.json(
        { ok: false, error: 'JSON inválido' },
        { status: 400 }
      )
    }

    const emailRaw = body.email
    if (
      emailRaw === undefined ||
      emailRaw === null ||
      (typeof emailRaw === 'string' && emailRaw.trim() === '')
    ) {
      return NextResponse.json(
        { ok: false, error: 'El email es obligatorio' },
        { status: 400 }
      )
    }

    const emailStr =
      typeof emailRaw === 'string' ? emailRaw.trim() : String(emailRaw).trim()

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailStr)) {
      return NextResponse.json(
        { ok: false, error: 'Email inválido' },
        { status: 400 }
      )
    }

    const cleanEmail = emailStr.toLowerCase().slice(0, 200)

    const existing = await adminDb
      .collection('waitlist')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get()

    if (!existing.empty) {
      return NextResponse.json({
        ok: true,
        message: 'Ya estás en la lista. Te avisamos cuando abramos.',
      })
    }

    await adminDb.collection('waitlist').add({
      email: cleanEmail,
      createdAt: new Date().toISOString(),
    })

    return NextResponse.json({
      ok: true,
      message: 'Registro exitoso. Te avisamos cuando abramos.',
    })
  } catch (error) {
    console.error('[api/waitlist POST]', error)
    return NextResponse.json(
      { ok: false, error: 'Error interno' },
      { status: 500 }
    )
  }
}
