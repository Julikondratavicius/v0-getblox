import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase/server'
import { AthleteDashboardClient } from './dashboard-client'

export default async function AthleteDashboardPage() {
  const supabase = await createServerSupabase()

  // getUser() valida el JWT contra Supabase Auth server-side.
  // Nunca usar getSession() acá — no valida y puede ser spoofed.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  // Solo traer los campos necesarios — nunca select('*') en datos sensibles
  const { data: athlete } = await supabase
    .from('athletes')
    .select('id, username, full_name, avatar_url, discipline, location')
    .eq('user_id', user.id)
    .single()

  return <AthleteDashboardClient user={user} athlete={athlete} />
}
