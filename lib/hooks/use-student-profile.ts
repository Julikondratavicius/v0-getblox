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

export function useStudentProfile() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const supabase = createBrowserSupabase()

  async function load() {
    setState({ status: 'loading' })
    const { data: { session } } = await supabase.auth.getSession()
    if (!session?.user) {
      setState({ status: 'unauthenticated' })
      return
    }

    const { data, error } = await supabase
      .from('clients')
      .select('id, name, email, whatsapp, notes, avatar_url, client_token, strength_data')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (error || !data) {
      setState({ status: 'error', message: 'No se pudo cargar tu perfil' })
      return
    }

    setState({ status: 'ready', user: session.user, profile: data as StudentProfile })
  }

  useEffect(() => {
    void load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { state, supabase, reload: load }
}
