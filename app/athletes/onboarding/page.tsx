import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { OnboardingClient } from './onboarding-client'

export const metadata: Metadata = {
  title: 'Reclamá tu URL',
}

export default async function OnboardingPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, username, full_name, avatar_url, discipline, location')
    .eq('user_id', user.id)
    .single()

  if (athlete?.username) redirect('/dashboard')

  return (
    <OnboardingClient
      athleteId={athlete?.id ?? null}
      defaultName={athlete?.full_name ?? user.user_metadata?.full_name ?? ''}
      avatarUrl={athlete?.avatar_url ?? user.user_metadata?.avatar_url ?? null}
    />
  )
}
