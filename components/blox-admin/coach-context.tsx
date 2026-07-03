'use client'

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'

import type { Plan, FeatureFlags } from '@/lib/config/features.config'

/** Club del que este coach forma parte como cuerpo técnico (workspace 'club'). */
export type CoachClub = { slug: string; name: string }

type CoachContextValue = {
  trainerId:    string
  email:        string
  name:         string
  plan:         Plan
  is_superadmin: boolean
  dbFeatures:   Partial<FeatureFlags>
  orgId:        string | null
  orgFeatures:  Partial<FeatureFlags>
  avatarUrl:    string | null
  athleteToken: string | null
  /** Clubes a los que el coach fue invitado. Vacío = solo tiene su negocio propio. */
  clubs:        CoachClub[]
  supabase:     SupabaseClient
  signOut:      () => Promise<void>
}

export const CoachContext = React.createContext<CoachContextValue | null>(null)

type CoachProviderProps = {
  trainerId:    string
  email:        string
  name:         string
  plan:         Plan
  is_superadmin: boolean
  dbFeatures:   Partial<FeatureFlags>
  orgId:        string | null
  orgFeatures:  Partial<FeatureFlags>
  avatarUrl:    string | null
  athleteToken: string | null
  clubs?:       CoachClub[]
  children:     React.ReactNode
}

export function CoachProvider({
  trainerId,
  email,
  name,
  plan,
  is_superadmin,
  dbFeatures,
  orgId,
  orgFeatures,
  avatarUrl,
  athleteToken,
  clubs = [],
  children,
}: CoachProviderProps) {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])

  const signOut = React.useCallback(async () => {
    localStorage.removeItem('blox_auth_next')
    await supabase.auth.signOut()
    window.location.replace('/blox/admin/clientes')
  }, [supabase])

  const value = React.useMemo<CoachContextValue>(
    () => ({
      trainerId, email, name, plan, is_superadmin,
      dbFeatures, orgId, orgFeatures,
      avatarUrl, athleteToken, clubs, supabase, signOut,
    }),
    [trainerId, email, name, plan, is_superadmin, dbFeatures, orgId, orgFeatures, avatarUrl, athleteToken, clubs, supabase, signOut],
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
