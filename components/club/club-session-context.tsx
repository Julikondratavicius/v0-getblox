'use client'

/**
 * Context de sesión del panel de club. El layout lo provee una sola vez;
 * las páginas hijas consumen supabase + session sin re-montar gates.
 */

import * as React from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'

type Ctx = { supabase: SupabaseClient; session: Session }

const ClubCtx = React.createContext<Ctx | null>(null)

export function useClubCtx(): Ctx {
  const ctx = React.useContext(ClubCtx)
  if (!ctx) throw new Error('useClubCtx debe usarse dentro de ClubCtxProvider con sesión activa')
  return ctx
}

export function ClubCtxProvider({
  supabase,
  session,
  children,
}: {
  supabase: SupabaseClient
  session: Session
  children: React.ReactNode
}) {
  const value = React.useMemo(() => ({ supabase, session }), [supabase, session])
  return <ClubCtx.Provider value={value}>{children}</ClubCtx.Provider>
}

// Reexportar el hook de sesión para que el layout no necesite otro import
export { useEquipoSession as useClubSession }
