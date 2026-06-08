'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from './student-auth-screen'
import { CoachlessDashboard } from './coachless-dashboard'

type State = 'loading' | 'unauthenticated' | 'coachless' | 'redirecting'

export function AppEntry() {
  const [state, setState]       = useState<State>('loading')
  const [userName, setUserName] = useState<string | null>(null)
  const router                  = useRouter()
  const supabase                = useRef(createBrowserSupabase()).current

  const checkAndRoute = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      setState('unauthenticated')
      return
    }

    const displayName =
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      user.email ??
      null
    setUserName(displayName)

    // Si el usuario ya tiene un cliente asignado, mandarlo a su URL
    const { data: client } = await supabase
      .from('clients')
      .select('client_token')
      .eq('user_id', user.id)
      .maybeSingle()

    if (client?.client_token) {
      setState('redirecting')
      router.replace(`/c/${(client as { client_token: string }).client_token}`)
      return
    }

    setState('coachless')
  }, [supabase, router])

  useEffect(() => {
    void checkAndRoute()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setState('unauthenticated')
        setUserName(null)
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        void checkAndRoute()
      }
    })

    return () => subscription.unsubscribe()
  }, [checkAndRoute, supabase])

  if (state === 'loading' || state === 'redirecting') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4"
        style={{
          background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
          fontFamily: "'Satoshi', system-ui, sans-serif",
        }}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Cargando…</p>
      </div>
    )
  }

  if (state === 'unauthenticated') {
    return <StudentAuthScreen onSuccess={() => void checkAndRoute()} />
  }

  return (
    <CoachlessDashboard
      userName={userName}
      onSignOut={() => void supabase.auth.signOut()}
    />
  )
}
