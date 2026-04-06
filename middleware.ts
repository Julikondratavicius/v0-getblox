import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const secret = process.env.BLOX_AUTH_SECRET

  // Desactivá con BLOX_AUTH_DISABLE=true en .env.local si querés entrar sin login (solo desarrollo).
  if (!secret || process.env.BLOX_AUTH_DISABLE === 'true') {
    return NextResponse.next()
  }

  const token = request.cookies.get(BLOX_SESSION_COOKIE)?.value
  const role = await verifySessionToken(token, secret)

  if (pathname.startsWith('/blox/admin/login')) {
    if (role === 'admin') {
      return NextResponse.redirect(new URL('/blox/admin', request.url))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/admin/login')) {
    if (role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/entrenar/login')) {
    if (role === 'client') {
      return NextResponse.redirect(new URL('/entrenar', request.url))
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/blox/admin')) {
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/blox/admin/login'
      url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/admin')) {
    if (role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  if (pathname.startsWith('/entrenar')) {
    if (role !== 'client') {
      const url = request.nextUrl.clone()
      url.pathname = '/entrenar/login'
      url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/entrenar/:path*',
    '/blox/admin',
    '/blox/admin/:path*',
  ],
}
