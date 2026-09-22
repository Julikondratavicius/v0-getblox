import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'
import { LEGACY_HOSTS, SURFACE_BASE, legacyDomainStatus, resolveHostRouting } from '@/lib/brand'

// ── Constantes de routing ────────────────────────────────────────────────────
// Los hosts y los paths base se declaran en lib/brand.ts — es el único lugar
// del repo donde vive el dominio. Acá solo se decide qué hacer con el request.
const COACH_HOST    = LEGACY_HOSTS.coach
const MAIN_HOST     = LEGACY_HOSTS.main
const ADMIN_BASE    = SURFACE_BASE.coach
const ATHLETES_BASE = SURFACE_BASE.athletes
const HQ_BASE       = SURFACE_BASE.hq
const CLUB_BASE     = SURFACE_BASE.club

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

/**
 * Página del dominio dado de baja.
 *
 * Sin marca y sin decir a dónde se mudó: el dominio viejo no tiene que seguir
 * comunicando nada. Sirve de cartel y de 404 al mismo tiempo.
 */
const GONE_HTML = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>404</title>
<style>
  :root{color-scheme:light dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;
       font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
       background:#fafafa;color:#1a1a1a}
  @media(prefers-color-scheme:dark){body{background:#111;color:#e8e8e8}}
  main{text-align:center;max-width:32ch}
  h1{margin:0 0 8px;font-size:48px;font-weight:700;letter-spacing:-.02em}
  p{margin:0;opacity:.65}
</style></head>
<body><main><h1>404</h1><p>Esta dirección ya no está en servicio.</p></main></body></html>`

/**
 * 404 real, no una página de 404 servida con 200: los buscadores necesitan el
 * status para sacarla del índice.
 */
function legacyGoneResponse(): NextResponse {
  return new NextResponse(GONE_HTML, {
    status: 404,
    headers: {
      'content-type':  'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag':  'noindex, nofollow',
    },
  })
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const host = request.headers.get('host') ?? ''

  // El modo se deriva del host, no de un flag: así este código sirve a los dos
  // mundos a la vez y el corte al dominio nuevo lo hace el DNS, no un deploy.
  const routing = resolveHostRouting(host)
  const legacy  = routing.mode === 'legacy-subdomain' ? routing.surface : null

  // ── Baja del dominio histórico ───────────────────────────────────────────
  // Con el interruptor en `gone`, getblox.io y sus cinco subdominios responden
  // 404 a TODO — páginas, API y assets — mientras la app sigue viva en el host
  // nuevo. Va primero que cualquier otra rama a propósito: así no queda nada
  // servido desde el dominio viejo, ni un asset suelto.
  if (legacy && legacyDomainStatus() === 'gone') return legacyGoneResponse()

  const isCoachSubdomain    = legacy === 'coach'
  const isAthletesSubdomain = legacy === 'athletes'
  const isClubSubdomain     = legacy === 'club'
  const isMainDomain        = legacy === 'main'
  const isHqSubdomain       = legacy === 'hq'

  // ── Host único — cada superficie se entra por su path posta ──────────────
  // /blox/admin, /club, /athletes y /hq ya existen como rutas: el router de
  // Next.js las resuelve solo y no hay nada que reescribir. Lo ÚNICO que no
  // viene gratis es el guard de sesión de athletes, porque en el esquema de
  // subdominios vivía adentro de la rama de athletes. Sin esto /athletes/dashboard
  // quedaría abierto al público.
  if (!legacy && isUnderBase(pathname, ATHLETES_BASE)) {
    const relative = pathname.slice(ATHLETES_BASE.length) || '/'

    if (isAthletesProtected(relative)) {
      const response = NextResponse.next()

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
        loginUrl.pathname = `${ATHLETES_BASE}/login`
        return NextResponse.redirect(loginUrl)
      }

      return response
    }
  }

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
