import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { BLOX_SESSION_COOKIE, createSessionToken, type BloxRole } from '@/lib/blox-session'

function safeEqual(a: string, b: string): boolean {
  try {
    const ba = Buffer.from(a, 'utf8')
    const bb = Buffer.from(b, 'utf8')
    if (ba.length !== bb.length) return false
    return timingSafeEqual(ba, bb)
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.BLOX_AUTH_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: 'BLOX_AUTH_SECRET no está configurado' },
      { status: 503 },
    )
  }

  let body: { area?: string; password?: string; email?: string }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 })
  }

  const area = body.area
  const password = typeof body.password === 'string' ? body.password : ''
  const emailRaw = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''

  let role: BloxRole | null = null
  if (area === 'admin') {
    const expected = (process.env.BLOX_ADMIN_PASSWORD ?? '').trim()
    if (!expected) {
      return NextResponse.json(
        {
          error:
            'Falta BLOX_ADMIN_PASSWORD en las variables de entorno. Agregala en .env.local (o en Vercel) con la misma clave que BLOX_AUTH_SECRET.',
        },
        { status: 503 },
      )
    }
    const configuredEmail = (process.env.BLOX_ADMIN_EMAIL ?? '').trim().toLowerCase()
    if (configuredEmail && emailRaw && emailRaw !== configuredEmail) {
      return NextResponse.json({ error: 'Credenciales incorrectas' }, { status: 401 })
    }
    if (configuredEmail && !emailRaw) {
      return NextResponse.json({ error: 'Ingresá tu email' }, { status: 400 })
    }
    if (safeEqual(password, expected)) role = 'admin'
  } else if (area === 'entrenar' || area === 'client') {
    const expected = (process.env.BLOX_CLIENT_PASSWORD ?? '').trim()
    if (!expected) {
      return NextResponse.json(
        {
          error:
            'Falta BLOX_CLIENT_PASSWORD en las variables de entorno (.env.local o Vercel).',
        },
        { status: 503 },
      )
    }
    if (safeEqual(password, expected)) role = 'client'
  } else {
    return NextResponse.json({ error: 'Área inválida' }, { status: 400 })
  }

  if (!role) {
    return NextResponse.json({ error: 'Credenciales incorrectas' }, { status: 401 })
  }

  const token = await createSessionToken({ role, secret })
  const res = NextResponse.json({ ok: true })
  const isProd = process.env.NODE_ENV === 'production'
  res.cookies.set(BLOX_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return res
}
