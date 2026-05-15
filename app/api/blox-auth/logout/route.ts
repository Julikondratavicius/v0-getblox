import { NextResponse } from 'next/server'
import { BLOX_SESSION_COOKIE } from '@/lib/blox-session'

export async function POST() {
  const res = NextResponse.json({ ok: true })
  const isProd = process.env.NODE_ENV === 'production'
  res.cookies.set(BLOX_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    // Mismo dominio que el login para que el borrado aplique en ambos subdominios
    ...(isProd ? { domain: '.getblox.io' } : {}),
  })
  return res
}
