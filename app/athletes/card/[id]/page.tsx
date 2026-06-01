import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createServerSupabase } from '@/lib/supabase/server'
import { CardClient } from './card-client'

export const metadata: Metadata = { title: 'Mi PR' }

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createServerSupabase()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: pr } = await supabase
    .from('personal_records')
    .select(`
      id, value, achieved_at,
      athlete_movements ( name, measurement, category ),
      athletes!inner ( id, full_name, username, avatar_url, location )
    `)
    .eq('id', id)
    .single()

  if (!pr) notFound()

  // Solo el dueño puede ver su tarjeta (athletes.user_id = auth.uid via RLS)
  const athlete = pr.athletes as { id: string; full_name: string | null; username: string | null; avatar_url: string | null; location: string | null }
  const movement = pr.athlete_movements as { name: string; measurement: string; category: string }

  return (
    <CardClient
      pr={{
        id: pr.id,
        value: pr.value,
        achievedAt: pr.achieved_at,
      }}
      movement={movement}
      athlete={athlete}
    />
  )
}
