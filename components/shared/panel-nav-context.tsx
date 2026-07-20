'use client'

/**
 * PanelNavProvider — navegación atrás/adelante interna de un panel admin.
 *
 * No usa el historial del navegador (así no se recorren visitas previas al
 * panel). Parametrizado por `prefix` para servir a cualquier panel:
 * coach (`/blox/admin`), club (`/club`), etc.
 *
 * Las entradas del stack incluyen el querystring (`/ruta?vista=x`), así las
 * features que navegan por searchParams (ej. Planificaciones) también alimentan
 * las flechas del header. Cuando el stack no alcanza, la flecha atrás cae al
 * padre jerárquico: ruta con query → ruta pelada; hijo directo del prefijo →
 * `homePath` del panel (si se configuró).
 */

import * as React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

type NavReason = 'back' | 'forward' | 'link'

function splitKey(key: string): { path: string; query: string } {
  const i = key.indexOf('?')
  if (i === -1) return { path: key, query: '' }
  return { path: key.slice(0, i), query: key.slice(i + 1) }
}

function getParentKey(key: string, prefix: string, homePath?: string): string | null {
  const { path, query } = splitKey(key)
  if (!path.startsWith(prefix)) return null
  // Con querystring, el padre es la misma ruta sin params.
  if (query) return path
  const segs = path.split('/').filter(Boolean)
  const prefixDepth = prefix.split('/').filter(Boolean).length
  if (segs.length <= prefixDepth) return null
  const parent = `/${segs.slice(0, -1).join('/')}`
  if (parent === prefix) {
    if (homePath && path !== homePath) return homePath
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

  const qs = searchParams.toString()
  const key = qs ? `${pathname}?${qs}` : pathname

  React.useEffect(() => {
    if (!pathname.startsWith(prefix)) return

    if (navReasonRef.current === 'back' || navReasonRef.current === 'forward') {
      navReasonRef.current = 'link'
      return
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
      setStack((s) => s.slice(0, -1))
      setForward((f) => [...f, current])
      router.push(target)
      return
    }
    const parent = getParentKey(key, prefix, homePath)
    if (parent) {
      navReasonRef.current = 'back'
      setStack([parent])
      setForward((f) => [...f, key])
      router.push(parent)
    }
  }, [stack, key, prefix, homePath, router])

  const goForward = React.useCallback(() => {
    if (forward.length === 0) return
    const target = forward[forward.length - 1]!
    navReasonRef.current = 'forward'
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
