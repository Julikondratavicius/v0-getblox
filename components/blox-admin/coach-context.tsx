'use client'

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'

type CoachContextValue = {
  trainerId: string
  email: string
  supabase: SupabaseClient
  signOut: () => Promise<void>
}

const CoachContext = React.createContext<CoachContextValue | null>(null)

type CoachProviderProps = {
  trainerId: string
  email: string
  children: React.ReactNode
}

export function CoachProvider({ trainerId, email, children }: CoachProviderProps) {
  // Instancia estable del cliente Supabase (no cambia entre renders)
  const supabase = React.useMemo(() => createBrowserSupabase(), [])

  const signOut = React.useCallback(async () => {
    await supabase.auth.signOut()
  }, [supabase])

  const value = React.useMemo<CoachContextValue>(
    () => ({ trainerId, email, supabase, signOut }),
    [trainerId, email, supabase, signOut],
  )

  return <CoachContext.Provider value={value}>{children}</CoachContext.Provider>
}

export function useCoach(): CoachContextValue {
  const ctx = React.useContext(CoachContext)
  if (!ctx) {
    throw new Error('useCoach() debe usarse dentro de <CoachProvider>. Verificá que el componente está dentro del panel admin.')
  }
  return ctx
}
