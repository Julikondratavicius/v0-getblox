import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { AthleteDashboardClient } from './dashboard-client'

export default async function AthleteDashboardPage() {
  const supabase = await createServerSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/athletes/login')

  const { data: athlete } = await supabase
    .from('athletes')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return <AthleteDashboardClient user={user} athlete={athlete} />
}
