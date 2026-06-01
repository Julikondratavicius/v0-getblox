import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { SettingsClient } from './settings-client'

export const metadata: Metadata = { title: 'Configuración' }

export default async function SettingsPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, username, full_name, discipline, location')
    .eq('user_id', user.id)
    .single()

  if (!athlete) redirect('/onboarding')

  return <SettingsClient athlete={athlete} />
}
