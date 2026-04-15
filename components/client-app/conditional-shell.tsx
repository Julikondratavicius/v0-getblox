'use client'

/**
 * Muestra el ClientAppShell (con navbar) solo si el alumno ya inició sesión.
 * Antes del login, los children se renderizan sin navbar.
 */

import { useEffect, useState } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { ClientAppShell } from './client-app-shell'

const FONT: React.CSSProperties = {
  fontFamily: "'Satoshi', system-ui, sans-serif",
}

export function ConditionalShell({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  const [authenticated, setAuthenticated] = useState(false)
  const supabase = createBrowserSupabase()

  useEffect(() => {
    // Verificar sesión existente al montar
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthenticated(!!session)
    })

    // Actualizar en tiempo real cuando cambia el estado de auth
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setAuthenticated(!!session)
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Sin sesión → sin navbar, fondo limpio
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#fafaf8]" style={FONT}>
        {children}
      </div>
    )
  }

  // Con sesión → layout completo con navbar
  return <ClientAppShell params={params}>{children}</ClientAppShell>
}
