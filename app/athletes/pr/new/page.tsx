import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { NewPRClient } from './new-pr-client'

export const metadata: Metadata = { title: 'Cargar marca' }

export default async function NewPRPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (!athlete) redirect('/onboarding')

  return <NewPRClient athleteId={athlete.id} />
}
