import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { AthleteDashboardClient, type PR } from './dashboard-client'

export const metadata: Metadata = { title: 'Mi perfil' }

export default async function AthletesDashboardPage() {
  const supabase = await createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, username, full_name, avatar_url, discipline, location')
    .eq('user_id', user.id)
    .single()

  if (!athlete?.username) redirect('/onboarding')

  const { data: prs } = await supabase
    .from('personal_records')
    .select('id, value, achieved_at, athlete_movements(name, measurement, category)')
    .eq('athlete_id', athlete.id)
    .order('created_at', { ascending: false })
    .limit(10)

  return <AthleteDashboardClient athlete={athlete} user={user} prs={(prs ?? []) as unknown as PR[]} />
}
