import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase-admin'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>
    try {
      body = (await request.json()) as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 })
    }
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
    const nameStr = typeof name === 'string' ? name : ''
    const emailStr = typeof email === 'string' ? email : ''
    if (nameStr.trim().length < 2) {
      return NextResponse.json({ error: 'Nombre inválido' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailStr)) {
      return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
    }

    // 3. Sanitizar
    const cleanName = nameStr.trim().slice(0, 100)
    const cleanEmail = emailStr.trim().toLowerCase().slice(0, 200)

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
    const message =
      error instanceof Error ? error.message : String(error)
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : undefined
    console.error('[api/waitlist POST]', code ?? '', message, error)

    const hint =
      process.env.NODE_ENV === 'development'
        ? message
        : undefined

    return NextResponse.json(
      {
        error: 'Error interno. Intentá de nuevo.',
        ...(hint ? { hint } : {}),
      },
      { status: 500 }
    )
  }
}

/**
 * GET no registra waitlist; algunos navegadores o herramientas hacen GET (prefetch,
 * abrir la URL, etc.). Respondemos 200 sin "error" para no mezclar con fallos reales.
 */
export async function GET() {
  return NextResponse.json(
    { ok: true, message: 'Usá POST con JSON { name, email } para registrarte.' },
    { status: 200 }
  )
}
