'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'

const ADMIN_PREFIX = '/blox/admin'

type NavReason = 'back' | 'forward' | 'link'

function getParentAdminPath(path: string): string | null {
  if (!path.startsWith(ADMIN_PREFIX)) return null
  const segs = path.split('/').filter(Boolean)
  if (segs.length <= 2) return null
  const parent = `/${segs.slice(0, -1).join('/')}`
  if (parent === ADMIN_PREFIX) return null
  return parent
}

type BloxAdminNavContextValue = {
  goBack: () => void
  goForward: () => void
  canGoBack: boolean
  canGoForward: boolean
}

const BloxAdminNavContext = React.createContext<BloxAdminNavContextValue | null>(null)

export function useBloxAdminNav() {
  const ctx = React.useContext(BloxAdminNavContext)
  if (!ctx) {
    throw new Error('useBloxAdminNav must be used within BloxAdminNavProvider')
  }
  return ctx
}

/**
 * Navegación atrás/adelante solo dentro del panel: no usa el historial del navegador,
 * así no se recorren decenas de visitas anteriores al admin.
 */
export function BloxAdminNavProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [stack, setStack] = React.useState<string[]>([])
  const [forward, setForward] = React.useState<string[]>([])
  const navReasonRef = React.useRef<NavReason>('link')

  React.useEffect(() => {
    if (!pathname.startsWith(ADMIN_PREFIX)) return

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
  }, [pathname])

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

    const parent = getParentAdminPath(pathname)
    if (parent) {
      navReasonRef.current = 'back'
      setStack([parent])
      setForward((f) => [...f, pathname])
      router.push(parent)
    }
  }, [stack, pathname, router])

  const goForward = React.useCallback(() => {
    if (forward.length === 0) return
    const target = forward[forward.length - 1]!
    navReasonRef.current = 'forward'
    setForward((f) => f.slice(0, -1))
    setStack((s) => [...s, target])
    router.push(target)
  }, [forward, router])

  const canGoBack = stack.length >= 2 || !!getParentAdminPath(pathname)
  const canGoForward = forward.length > 0

  const value = React.useMemo(
    () => ({ goBack, goForward, canGoBack, canGoForward }),
    [goBack, goForward, canGoBack, canGoForward],
  )

  return <BloxAdminNavContext.Provider value={value}>{children}</BloxAdminNavContext.Provider>
}
