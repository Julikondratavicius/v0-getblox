import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

// ── Constantes de routing ────────────────────────────────────────────────────
const COACH_HOST    = 'coach.getblox.io'
const ATHLETES_HOST = 'athletes.getblox.io'
const MAIN_HOST     = 'getblox.io'
const ADMIN_BASE    = '/blox/admin'
const ATHLETES_BASE = '/athletes'

/** Rutas que NO se reescriben — pasan directo al router de Next.js */
function isPassThrough(pathname: string): boolean {
  return (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon') ||
    // Archivos estáticos con extensión (imágenes, fonts, manifests, robots, etc.)
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?|webmanifest|json|txt|xml|map)$/.test(pathname)
  )
}

/** Rutas de la app del cliente (/c/*) que deben vivir en getblox.io, no en coach. */
function isClientAppRoute(pathname: string): boolean {
  return pathname.startsWith('/c/')
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const host = request.headers.get('host') ?? ''

  const isCoachSubdomain    = host === COACH_HOST || host.startsWith(`${COACH_HOST}:`)
  const isAthletesSubdomain = host === ATHLETES_HOST || host.startsWith(`${ATHLETES_HOST}:`)
  const isMainDomain        = host === MAIN_HOST || host === `www.${MAIN_HOST}` || host.startsWith(`${MAIN_HOST}:`)

  // ── coach.getblox.io — todo el admin vive acá ────────────────────────────
  if (isCoachSubdomain) {
    // Archivos estáticos, API y rutas de Next.js → sin tocar
    if (isPassThrough(pathname)) return NextResponse.next()

    // Rutas del cliente (/c/*) no pertenecen al subdominio coach →
    // redirigir al dominio principal para no romper la app del alumno
    if (isClientAppRoute(pathname)) {
      return NextResponse.redirect(
        `https://${MAIN_HOST}${pathname}${request.nextUrl.search}`,
        { status: 301 },
      )
    }

    // Si alguien llega con el prefijo interno /blox/admin/X → limpiar URL a /X
    // (sucede cuando un Link interno usa href="/blox/admin/clientes")
    if (pathname.startsWith(ADMIN_BASE)) {
      const clean = pathname.slice(ADMIN_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url)
    }

    // Raíz del subdominio → panel de clientes
    const target = pathname === '/' ? `${ADMIN_BASE}/clientes` : `${ADMIN_BASE}${pathname}`
    const url = request.nextUrl.clone()
    url.pathname = target
    return NextResponse.rewrite(url)
  }

  // ── athletes.getblox.io — perfiles públicos de atletas ─────────────────
  if (isAthletesSubdomain) {
    if (isPassThrough(pathname)) return NextResponse.next()

    // Si llega con el prefijo interno /athletes/X → limpiar a /X
    if (pathname.startsWith(ATHLETES_BASE)) {
      const clean = pathname.slice(ATHLETES_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url)
    }

    // Raíz → login
    if (pathname === '/') {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    // Rutas estáticas conocidas: login, dashboard, auth callback
    if (
      pathname === '/login' ||
      pathname === '/dashboard' ||
      pathname.startsWith('/auth/')
    ) {
      const url = request.nextUrl.clone()
      url.pathname = `${ATHLETES_BASE}${pathname}`
      return NextResponse.rewrite(url)
    }

    // /[username] — 1 segmento → perfil público
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 1) {
      const url = request.nextUrl.clone()
      url.pathname = `${ATHLETES_BASE}/${segments[0]}`
      return NextResponse.rewrite(url)
    }

    // Cualquier ruta desconocida → login
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // ── getblox.io — redirigir /blox/admin/* a coach.getblox.io ─────────────
  // Solo en producción (en localhost, el subdominio no existe)
  if (isMainDomain && pathname.startsWith(ADMIN_BASE)) {
    const clean      = pathname.slice(ADMIN_BASE.length) || '/'
    const search     = request.nextUrl.search ?? ''
    const destination = `https://${COACH_HOST}${clean}${search}`
    return NextResponse.redirect(destination, { status: 301 })
  }

  // ── Auth legacy para /entrenar/* (sin cambios) ───────────────────────────
  if (process.env.BLOX_AUTH_DISABLE === 'true') return NextResponse.next()

  const secret = process.env.BLOX_AUTH_SECRET ?? ''
  const token  = request.cookies.get(BLOX_SESSION_COOKIE)?.value
  const role   = await verifySessionToken(token, secret)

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
  matcher: [
    /*
     * Correr en todas las rutas EXCEPTO:
     * - Archivos estáticos de Next.js (_next/static, _next/image)
     * - Imágenes optimizadas
     * Nota: /api/* se excluye en el código (isPassThrough) para que el subdominio
     * pueda llamar a las APIs sin reescritura.
     */
    '/((?!_next/static|_next/image).*)',
  ],
}
