'use client'

import { useEffect, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'

/**
 * Sesión del colaborador para el área /equipo.
 *
 * Usa onAuthStateChange para captar de forma robusta el retorno de:
 *  - login con email/contraseña
 *  - OAuth de Google (hash detectado por detectSessionInUrl)
 *  - magic link (mismo mecanismo de hash)
 */
export function useEquipoSession(): {
  supabase: SupabaseClient
  session: Session | null
  ready: boolean
} {
  const [supabase] = useState(() => createBrowserSupabase())
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let mounted = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setReady(true)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!mounted) return
      setSession(s)
      setReady(true)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [supabase])

  return { supabase, session, ready }
}
