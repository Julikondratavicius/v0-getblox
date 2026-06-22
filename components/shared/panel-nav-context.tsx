'use client'

/**
 * PanelNavProvider — navegación atrás/adelante interna de un panel admin.
 *
 * No usa el historial del navegador (así no se recorren visitas previas al
 * panel). Parametrizado por `prefix` para servir a cualquier panel:
 * coach (`/blox/admin`), club (`/club`), etc.
 */

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'

type NavReason = 'back' | 'forward' | 'link'

function getParentPath(path: string, prefix: string): string | null {
  if (!path.startsWith(prefix)) return null
  const segs = path.split('/').filter(Boolean)
  const prefixDepth = prefix.split('/').filter(Boolean).length
  if (segs.length <= prefixDepth + 1) return null
  const parent = `/${segs.slice(0, -1).join('/')}`
  if (parent === prefix) return null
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
  children,
}: {
  prefix: string
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [stack, setStack] = React.useState<string[]>([])
  const [forward, setForward] = React.useState<string[]>([])
  const navReasonRef = React.useRef<NavReason>('link')

  React.useEffect(() => {
    if (!pathname.startsWith(prefix)) return

    if (navReasonRef.current === 'back' || navReasonRef.current === 'forward') {
      navReasonRef.current = 'link'
      return
    }

    let appended = false
    setStack((s) => {
      if (s.length === 0) return [pathname]
      if (s[s.length - 1] === pathname) return s
      if (s.length >= 2 && s[s.length - 2] === pathname) return s.slice(0, -1)
      appended = true
      return [...s, pathname]
    })
    if (appended) setForward([])
  }, [pathname, prefix])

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
    const parent = getParentPath(pathname, prefix)
    if (parent) {
      navReasonRef.current = 'back'
      setStack([parent])
      setForward((f) => [...f, pathname])
      router.push(parent)
    }
  }, [stack, pathname, prefix, router])

  const goForward = React.useCallback(() => {
    if (forward.length === 0) return
    const target = forward[forward.length - 1]!
    navReasonRef.current = 'forward'
    setForward((f) => f.slice(0, -1))
    setStack((s) => [...s, target])
    router.push(target)
  }, [forward, router])

  const canGoBack = stack.length >= 2 || !!getParentPath(pathname, prefix)
  const canGoForward = forward.length > 0

  const value = React.useMemo(
    () => ({ goBack, goForward, canGoBack, canGoForward }),
    [goBack, goForward, canGoBack, canGoForward],
  )

  return <PanelNavContext.Provider value={value}>{children}</PanelNavContext.Provider>
}
