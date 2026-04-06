import { NextRequest, NextResponse } from 'next/server'
import { BLOX_SESSION_COOKIE, createSessionToken } from '@/lib/blox-session'

type TokenInfo = {
  aud?: string
  email?: string
  email_verified?: string
  exp?: string
  error?: string
}

function getGoogleClientId(): string | null {
  const id = process.env.GOOGLE_CLIENT_ID ?? process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  return id?.trim() || null
}

export async function POST(request: NextRequest) {
  const secret = process.env.BLOX_AUTH_SECRET
  if (!secret) {
    return NextResponse.json(
      { error: 'BLOX_AUTH_SECRET no está configurado' },
      { status: 503 },
    )
  }

  const clientId = getGoogleClientId()
  if (!clientId) {
    return NextResponse.json(
      {
        error:
          'Google OAuth no está configurado. Definí GOOGLE_CLIENT_ID o NEXT_PUBLIC_GOOGLE_CLIENT_ID.',
      },
      { status: 503 },
    )
  }

  let credential: string
  try {
    const body = (await request.json()) as { credential?: string }
    credential = typeof body.credential === 'string' ? body.credential : ''
  } catch {
    return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 })
  }

  if (!credential) {
    return NextResponse.json({ error: 'Credencial faltante' }, { status: 400 })
  }

  const tokenRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
    { next: { revalidate: 0 } },
  )
  const tokenJson = (await tokenRes.json().catch(() => ({}))) as TokenInfo

  if (!tokenRes.ok || tokenJson.error) {
    return NextResponse.json({ error: 'No se pudo validar la cuenta de Google' }, { status: 401 })
  }

  if (tokenJson.aud !== clientId) {
    return NextResponse.json({ error: 'Token no válido para esta app' }, { status: 401 })
  }

  if (tokenJson.email_verified !== 'true') {
    return NextResponse.json({ error: 'Verificá tu email en Google antes de continuar' }, { status: 403 })
  }

  const email = ( tokenJson.email ?? '').toLowerCase().trim()
  if (!email) {
    return NextResponse.json({ error: 'Google no devolvió un email' }, { status: 401 })
  }

  const allowRaw = process.env.BLOX_ADMIN_GOOGLE_ALLOWED_EMAILS ?? ''
  const allow = allowRaw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)

  if (allow.length > 0 && !allow.includes(email)) {
    return NextResponse.json({ error: 'Tu cuenta no tiene acceso al panel' }, { status: 403 })
  }

  if (allow.length === 0 && process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      {
        error:
          'Configurá BLOX_ADMIN_GOOGLE_ALLOWED_EMAILS en producción (lista de emails autorizados, separados por coma).',
      },
      { status: 503 },
    )
  }

  const token = await createSessionToken({ role: 'admin', secret })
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
