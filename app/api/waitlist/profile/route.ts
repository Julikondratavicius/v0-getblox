import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

export const runtime = 'nodejs'

/** Perfil post-registro (/gracias): actualiza o crea documento con rol, dolor, clientes. */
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
    const emailStr =
      typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : ''
    const rol = typeof body.rol === 'string' ? body.rol.trim() : ''
    const dolor = typeof body.dolor === 'string' ? body.dolor.trim() : ''
    const clientes = typeof body.clientes === 'string' ? body.clientes.trim() : ''

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailStr || !emailRegex.test(emailStr)) {
      return NextResponse.json(
        { ok: false, error: 'Email inválido' },
        { status: 400 }
      )
    }

    if (!rol || !dolor || !clientes) {
      return NextResponse.json(
        { ok: false, error: 'Completá todas las respuestas' },
        { status: 400 }
      )
    }

    const profilePayload = {
      rol: rol.slice(0, 200),
      dolor: dolor.slice(0, 200),
      clientes: clientes.slice(0, 100),
      profileAt: new Date().toISOString(),
    }

    const snap = await adminDb
      .collection('waitlist')
      .where('email', '==', emailStr)
      .limit(1)
      .get()

    if (!snap.empty) {
      await snap.docs[0].ref.update(profilePayload)
    } else {
      await adminDb.collection('waitlist').add({
        email: emailStr,
        createdAt: new Date().toISOString(),
        ...profilePayload,
      })
    }

    return NextResponse.json({
      ok: true,
      message: 'Perfil guardado.',
    })
  } catch (error) {
    console.error('[api/waitlist/profile POST]', error)
    return NextResponse.json(
      { ok: false, error: 'Error interno' },
      { status: 500 }
    )
  }
}
