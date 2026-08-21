import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

// ── Constantes de routing ────────────────────────────────────────────────────
const COACH_HOST    = 'coach.getblox.io'
const ATHLETES_HOST = 'athletes.getblox.io'
const CLUB_HOST     = 'club.getblox.io'
const MAIN_HOST     = 'getblox.io'
const HQ_HOST       = 'hq.getblox.io'
const ADMIN_BASE    = '/blox/admin'
const ATHLETES_BASE = '/athletes'
const HQ_BASE       = '/hq'
const CLUB_BASE     = '/club'

/** Rutas de athletes que requieren sesión activa */
function isAthletesProtected(pathname: string): boolean {
  return (
    pathname === '/dashboard' ||
    pathname === '/onboarding' ||
    pathname.startsWith('/settings')
  )
}

/** Rutas que NO se reescriben — pasan directo al router de Next.js */
function isPassThrough(pathname: string): boolean {
  return (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/pwa-icon') ||   // ícono PWA generado en runtime
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|woff2?|webmanifest|json|txt|xml|map)$/.test(pathname)
  )
}

/** Rutas de la app del cliente (/c/*) que deben vivir en getblox.io, no en coach. */
function isClientAppRoute(pathname: string): boolean {
  return pathname.startsWith('/c/')
}

/**
 * ¿El pathname está bajo `base` como SEGMENTO completo?
 * Matchea `/club` y `/club/...` pero NO `/clubloscaranchos` — clave para que
 * un slug que empieza con el nombre del base (ej: "clubloscaranchos") no quede
 * mutilado al sacarle el prefijo. (Bug histórico: /clubloscaranchos → /loscaranchos.)
 */
function isUnderBase(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`)
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const host = request.headers.get('host') ?? ''

  const isCoachSubdomain    = host === COACH_HOST    || host.startsWith(`${COACH_HOST}:`)
  const isAthletesSubdomain = host === ATHLETES_HOST || host.startsWith(`${ATHLETES_HOST}:`)
  const isClubSubdomain     = host === CLUB_HOST     || host.startsWith(`${CLUB_HOST}:`)
  const isMainDomain        = host === MAIN_HOST || host === `www.${MAIN_HOST}` || host.startsWith(`${MAIN_HOST}:`)
  const isHqSubdomain       = host === HQ_HOST       || host.startsWith(`${HQ_HOST}:`)

  // ── hq.getblox.io — dashboard interno de métricas ───────────────────────
  // Vive en el mismo deploy pero con dominio propio: no es el producto y no
  // tiene que parecerlo. En local se entra por /hq y esta rama no se ejecuta.
  if (isHqSubdomain) {
    if (isPassThrough(pathname)) return NextResponse.next()

    if (isUnderBase(pathname, HQ_BASE)) {
      const clean = pathname.slice(HQ_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url, { status: 301 })
    }

    const url = request.nextUrl.clone()
    url.pathname = pathname === '/' ? HQ_BASE : `${HQ_BASE}${pathname}`
    return NextResponse.rewrite(url)
  }

  // ── club.getblox.io — panel del cuerpo técnico ──────────────────────────
  // Reescribe /loscaranchos/plantel → /club/loscaranchos/plantel internamente.
  // Para activar: agregar club.getblox.io como dominio en Vercel.
  if (isClubSubdomain) {
    if (isPassThrough(pathname)) return NextResponse.next()

    // Rutas públicas del atleta (/e/* = evento compartido, /c/* = app del atleta)
    // NO pertenecen al panel de club. Sin esto, el rewrite con prefijo /club las
    // manda a /club/e/... → 404. Se redirigen al dominio principal donde viven.
    if (pathname.startsWith('/e/') || isClientAppRoute(pathname)) {
      return NextResponse.redirect(
        `https://${MAIN_HOST}${pathname}${request.nextUrl.search}`,
        { status: 301 },
      )
    }

    // Evitar doble prefijo si la URL ya viene con /club/
    if (isUnderBase(pathname, CLUB_BASE)) {
      const clean = pathname.slice(CLUB_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url, { status: 301 })
    }

    const target = pathname === '/' ? CLUB_BASE : `${CLUB_BASE}${pathname}`
    const url = request.nextUrl.clone()
    url.pathname = target
    return NextResponse.rewrite(url)
  }

  // ── coach.getblox.io — todo el admin vive acá ────────────────────────────
  if (isCoachSubdomain) {
    if (isPassThrough(pathname)) return NextResponse.next()

    // Rutas de auth de Supabase — no reescribir, deben llegar al handler real
    if (pathname.startsWith('/auth/')) return NextResponse.next()

    if (isClientAppRoute(pathname)) {
      return NextResponse.redirect(
        `https://${MAIN_HOST}${pathname}${request.nextUrl.search}`,
        { status: 301 },
      )
    }

    if (isUnderBase(pathname, ADMIN_BASE)) {
      const clean = pathname.slice(ADMIN_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url)
    }

    const target = pathname === '/' ? `${ADMIN_BASE}/clientes` : `${ADMIN_BASE}${pathname}`
    const url = request.nextUrl.clone()
    url.pathname = target
    return NextResponse.rewrite(url)
  }

  // ── athletes.getblox.io — perfiles públicos de atletas ─────────────────
  if (isAthletesSubdomain) {
    if (isPassThrough(pathname)) return NextResponse.next()

    if (isUnderBase(pathname, ATHLETES_BASE)) {
      const clean = pathname.slice(ATHLETES_BASE.length) || '/'
      const url = request.nextUrl.clone()
      url.pathname = clean
      return NextResponse.redirect(url)
    }

    if (pathname === '/') {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      return NextResponse.redirect(url)
    }

    if (
      pathname === '/login' ||
      pathname === '/dashboard' ||
      pathname === '/onboarding' ||
      pathname.startsWith('/auth/') ||
      pathname.startsWith('/settings') ||
      pathname.startsWith('/card/') ||
      pathname.startsWith('/pr/') ||
      pathname.startsWith('/og/')
    ) {
      const internalPath = `${ATHLETES_BASE}${pathname}`
      const url = request.nextUrl.clone()
      url.pathname = internalPath

      if (isAthletesProtected(pathname)) {
        const response = NextResponse.rewrite(url)

        const supabase = createServerClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          {
            cookies: {
              getAll: () => request.cookies.getAll(),
              setAll: (cookiesToSet) => {
                cookiesToSet.forEach(({ name, value, options }) =>
                  response.cookies.set(name, value, options),
                )
              },
            },
          },
        )

        const { data: { user } } = await supabase.auth.getUser()

        if (!user) {
          const loginUrl = request.nextUrl.clone()
          loginUrl.pathname = '/login'
          return NextResponse.redirect(loginUrl)
        }

        return response
      }

      return NextResponse.rewrite(url)
    }

    // /[username] — 1 segmento → perfil público
    const segments = pathname.split('/').filter(Boolean)
    if (segments.length === 1) {
      const url = request.nextUrl.clone()
      url.pathname = `${ATHLETES_BASE}/${segments[0]}`
      return NextResponse.rewrite(url)
    }

    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // ── getblox.io — redirigir /blox/admin/* a coach.getblox.io ─────────────
  if (isMainDomain && isUnderBase(pathname, ADMIN_BASE)) {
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
    '/((?!_next/static|_next/image).*)',
  ],
}
