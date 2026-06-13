'use client'

/**
 * Context de sesión del colaborador. El layout (panel) lo provee una sola vez;
 * las páginas hijas consumen supabase + session sin re-montar gates ni parpadear.
 */

import * as React from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'

type Ctx = { supabase: SupabaseClient; session: Session }

const EquipoCtx = React.createContext<Ctx | null>(null)

export function useEquipoCtx(): Ctx {
  const ctx = React.useContext(EquipoCtx)
  if (!ctx) throw new Error('useEquipoCtx debe usarse dentro de EquipoSessionProvider con sesión activa')
  return ctx
}

/** Provee el context solo cuando hay sesión (el gate ya lo garantizó). */
export function EquipoCtxProvider({ supabase, session, children }: { supabase: SupabaseClient; session: Session; children: React.ReactNode }) {
  const value = React.useMemo(() => ({ supabase, session }), [supabase, session])
  return <EquipoCtx.Provider value={value}>{children}</EquipoCtx.Provider>
}

export { useEquipoSession }
