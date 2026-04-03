import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    // 1. Leer el body
    const body = await request.json()
    const { name, email, rol, dolor, clientes } = body

    // Perfil post-registro: actualizar documento existente por email (no choca con duplicados)
    if (
      typeof rol === 'string' &&
      typeof dolor === 'string' &&
      typeof clientes === 'string' &&
      rol.trim().length > 0 &&
      dolor.trim().length > 0 &&
      clientes.trim().length > 0
    ) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!email || !emailRegex.test(String(email))) {
        return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
      }
      const cleanEmail = String(email).trim().toLowerCase().slice(0, 200)
      const cleanName =
        typeof name === 'string' && name.trim().length >= 2
          ? name.trim().slice(0, 100)
          : ''

      const snap = await adminDb
        .collection('waitlist')
        .where('email', '==', cleanEmail)
        .limit(1)
        .get()

      const profilePayload = {
        rol: rol.trim().slice(0, 200),
        dolor: dolor.trim().slice(0, 200),
        clientes: clientes.trim().slice(0, 100),
        profileAt: new Date().toISOString(),
      }

      if (!snap.empty) {
        await snap.docs[0].ref.update({
          ...profilePayload,
          ...(cleanName ? { name: cleanName } : {}),
        })
      } else {
        await adminDb.collection('waitlist').add({
          name: cleanName || '—',
          email: cleanEmail,
          source: 'landing',
          ...profilePayload,
          createdAt: new Date().toISOString(),
          ip: request.headers.get('x-forwarded-for') ?? 'unknown',
          userAgent: request.headers.get('user-agent') ?? 'unknown',
        })
      }

      return NextResponse.json({ success: true })
    }

    // 2. Validaciones básicas en el servidor
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return NextResponse.json({ error: 'Nombre inválido' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }

    // 3. Sanitizar
    const cleanName = name.trim().slice(0, 100)
    const cleanEmail = email.trim().toLowerCase().slice(0, 200)

    // 4. Verificar duplicados
    const existing = await adminDb
      .collection('waitlist')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get()

    if (!existing.empty) {
      // No revelamos que ya existe — devolvemos éxito igual
      // para no filtrar información
      return NextResponse.json({ success: true })
    }

    // 5. Guardar en Firestore
    await adminDb.collection('waitlist').add({
      name: cleanName,
      email: cleanEmail,
      source: 'landing',
      createdAt: new Date().toISOString(),
      ip: request.headers.get('x-forwarded-for') ?? 'unknown',
      userAgent: request.headers.get('user-agent') ?? 'unknown',
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Waitlist error:', error)
    return NextResponse.json(
      { error: 'Error interno. Intentá de nuevo.' },
      { status: 500 }
    )
  }
}

// Solo acepta POST
export async function GET() {
  return NextResponse.json(
    { error: 'Método no permitido' },
    { status: 405 }
  )
}
