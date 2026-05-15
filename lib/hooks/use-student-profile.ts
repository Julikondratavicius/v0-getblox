'use client'

import { useEffect, useState } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import type { User } from '@supabase/supabase-js'

export type StudentProfile = {
  id: string
  name: string
  email: string | null
  whatsapp: string | null
  notes: string | null
  avatar_url: string | null
  client_token: string
  strength_data: Record<string, number> | null
}

type State =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'ready'; user: User; profile: StudentProfile }
  | { status: 'error'; message: string }

export function useStudentProfile(fallbackToken?: string) {
  const [state, setState] = useState<State>({ status: 'loading' })
  const supabase = createBrowserSupabase()

  async function load() {
    setState({ status: 'loading' })
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      setState({ status: 'unauthenticated' })
      return
    }

    // Intentar por user_id primero
    const { data, error } = await supabase
      .from('clients')
      .select('id, name, email, whatsapp, notes, avatar_url, client_token, strength_data')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (!error && data) {
      setState({ status: 'ready', user: session.user, profile: data as StudentProfile })
      return
    }

    // Fallback: buscar por token (cuando user_id aún no fue linkeado)
    if (fallbackToken) {
      const { data: rows } = await supabase.rpc('get_client_by_token', { p_token: fallbackToken })
      const row = Array.isArray(rows) ? (rows[0] ?? null) : rows
      if (row) {
        // Linkear user_id al cliente
        await supabase.rpc('claim_client_by_token', { p_token: fallbackToken })
        setState({ status: 'ready', user: session.user, profile: row as StudentProfile })
        return
      }
    }

    setState({ status: 'error', message: 'No se pudo cargar tu perfil' })
  }

  useEffect(() => {
    void load()
  }, [fallbackToken]) // eslint-disable-line react-hooks/exhaustive-deps

  return { state, supabase, reload: load }
}
