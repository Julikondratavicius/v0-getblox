import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (process.env.BLOX_AUTH_DISABLE === 'true') {
    return NextResponse.next()
  }

  const secret = process.env.BLOX_AUTH_SECRET ?? ''
  const token = request.cookies.get(BLOX_SESSION_COOKIE)?.value
  const role = await verifySessionToken(token, secret)

  if (pathname.startsWith('/entrenar/login')) {
    if (role === 'client') {
      return NextResponse.redirect(new URL('/entrenar', request.url))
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
  matcher: ['/entrenar/:path*'],
}
