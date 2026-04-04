import { NextResponse } from 'next/server'
import { BLOX_SESSION_COOKIE } from '@/lib/blox-session'

export async function POST() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(BLOX_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return res
}
