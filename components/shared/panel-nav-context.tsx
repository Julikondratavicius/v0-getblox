'use client'

/**
 * PanelNavProvider — navegación atrás/adelante interna de un panel admin.
 *
 * No usa el historial del navegador (así no se recorren visitas previas al
 * panel). Parametrizado por `prefix` para servir a cualquier panel:
 * coach (`/blox/admin`), club (`/club`), etc.
 *
 * `prefix` es el prefijo INTERNO de las rutas (el que usan los `href` de los
 * links de este panel). En local ese prefijo aparece tal cual en la URL. En
 * producción, club.getblox.io / coach.getblox.io llegan por un rewrite de
 * middleware: la URL que el navegador (y por lo tanto `usePathname()`) ve es
 * la limpia, SIN ese prefijo — el middleware incluso 301-redirige si alguna
 * vez aparece con el prefijo puesto, para no dejarlo duplicado en la barra.
 * Por eso todo acá compara por la forma RELATIVA (con o sin el prefijo
 * puesto, según cómo haya llegado `pathname`) en vez de exigirlo: exigirlo
 * dejaba `canGoBack`/`canGoForward` permanentemente en `false` en prod.
 */

import * as React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

type NavReason = 'back' | 'forward' | 'link'

function splitKey(key: string): { path: string; query: string } {
  const i = key.indexOf('?')
  if (i === -1) return { path: key, query: '' }
  return { path: key.slice(0, i), query: key.slice(i + 1) }
}

/** ¿`path` trae el prefijo puesto? (forma local/interna, no la de prod). */
function hasPrefix(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(`${prefix}/`)
}

/** `path` sin el prefijo, si lo tenía. Si no lo tenía, ya estaba relativo. */
function stripPrefix(path: string, prefix: string): string {
  if (path === prefix) return '/'
  if (path.startsWith(`${prefix}/`)) return path.slice(prefix.length) || '/'
  return path
}

/** Reconstruye en la MISMA forma (con o sin prefijo) en la que vino `path`. */
function withSameShape(relPath: string, path: string, prefix: string): string {
  if (!hasPrefix(path, prefix)) return relPath
  return relPath === '/' ? prefix : `${prefix}${relPath}`
}

function getParentKey(key: string, prefix: string, homePath?: string): string | null {
  const { path, query } = splitKey(key)
  // Con querystring, el padre es la misma ruta sin params.
  if (query) return path

  const relPath = stripPrefix(path, prefix)
  const segs = relPath.split('/').filter(Boolean)
  if (segs.length === 0) return null

  const parentRel = segs.length > 1 ? `/${segs.slice(0, -1).join('/')}` : '/'
  const parent = withSameShape(parentRel, path, prefix)

  // ¿Llegamos a la raíz del panel (o al nivel del slug, para club)?
  if (parentRel === '/') {
    if (homePath) {
      const homeRel = stripPrefix(homePath, prefix)
      const isHome = relPath === homeRel
      if (!isHome) return withSameShape(homeRel, path, prefix)
    }
    return null
  }
  return parent
}

type PanelNavContextValue = {
  goBack: () => void
  goForward: () => void
  canGoBack: boolean
  canGoForward: boolean
}

const PanelNavContext = React.createContext<PanelNavContextValue | null>(null)

export function usePanelNav() {
  const ctx = React.useContext(PanelNavContext)
  if (!ctx) throw new Error('usePanelNav must be used within PanelNavProvider')
  return ctx
}

export function PanelNavProvider({
  prefix,
  homePath,
  children,
}: {
  prefix: string
  /** Destino de la flecha atrás para hijos directos del prefijo (ej. el dashboard). */
  homePath?: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [stack, setStack] = React.useState<string[]>([])
  const [forward, setForward] = React.useState<string[]>([])
  const navReasonRef = React.useRef<NavReason>('link')
  // A qué key apuntaba el back/forward que se disparó. Si la navegación
  // resultante aterriza en otro lado (una página gateada por plan/feature que
  // redirige sola al montarse, por ejemplo), NO es el destino que pedimos —
  // hay que tratarlo como una navegación nueva, no tragárselo en silencio.
  // Si no, el stack queda desincronizado con la URL real y la flecha "atrás"
  // parece "no hacer nada" para siempre después de ese primer bounce.
  const navTargetRef = React.useRef<string | null>(null)

  const qs = searchParams.toString()
  const key = qs ? `${pathname}?${qs}` : pathname

  React.useEffect(() => {
    // Sin chequeo de prefijo acá: el componente ya vive adentro del layout de
    // ESTE panel (Next.js lo garantiza por árbol de rutas), y en prod
    // `pathname` nunca trae el prefijo puesto — exigirlo dejaba esto sin
    // registrar una sola página.

    if (navReasonRef.current === 'back' || navReasonRef.current === 'forward') {
      const wasExpected = navTargetRef.current === null || navTargetRef.current === key
      navReasonRef.current = 'link'
      navTargetRef.current = null
      if (wasExpected) return
      // No aterrizamos donde pedíamos: seguimos abajo como navegación normal.
    }

    let appended = false
    setStack((s) => {
      if (s.length === 0) return [key]
      if (s[s.length - 1] === key) return s
      if (s.length >= 2 && s[s.length - 2] === key) return s.slice(0, -1)
      appended = true
      return [...s, key]
    })
    if (appended) setForward([])
  }, [key, pathname, prefix])

  const goBack = React.useCallback(() => {
    if (stack.length >= 2) {
      const current = stack[stack.length - 1]!
      const target = stack[stack.length - 2]!
      navReasonRef.current = 'back'
      navTargetRef.current = target
      setStack((s) => s.slice(0, -1))
      setForward((f) => [...f, current])
      router.push(target)
      return
    }
    const parent = getParentKey(key, prefix, homePath)
    if (parent) {
      navReasonRef.current = 'back'
      navTargetRef.current = parent
      setStack([parent])
      setForward((f) => [...f, key])
      router.push(parent)
    }
  }, [stack, key, prefix, homePath, router])

  const goForward = React.useCallback(() => {
    if (forward.length === 0) return
    const target = forward[forward.length - 1]!
    navReasonRef.current = 'forward'
    navTargetRef.current = target
    setForward((f) => f.slice(0, -1))
    setStack((s) => [...s, target])
    router.push(target)
  }, [forward, router])

  const canGoBack = stack.length >= 2 || !!getParentKey(key, prefix, homePath)
  const canGoForward = forward.length > 0

  const value = React.useMemo(
    () => ({ goBack, goForward, canGoBack, canGoForward }),
    [goBack, goForward, canGoBack, canGoForward],
  )

  return <PanelNavContext.Provider value={value}>{children}</PanelNavContext.Provider>
}
