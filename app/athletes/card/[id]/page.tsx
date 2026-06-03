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
      id, value, achieved_at, movement_id,
      athlete_movements ( name, measurement, category, slug ),
      athletes!inner ( id, full_name, username, avatar_url, location )
    `)
    .eq('id', id)
    .single()

  if (!pr) notFound()

  const athlete = pr.athletes as unknown as { id: string; full_name: string | null; username: string | null; avatar_url: string | null; location: string | null }
  const movement = pr.athlete_movements as unknown as { name: string; measurement: string; category: string; slug: string }

  // Historial del mismo movimiento para sparkline y delta
  const { data: allPRs } = await supabase
    .from('personal_records')
    .select('id, value, achieved_at')
    .eq('athlete_id', athlete.id)
    .eq('movement_id', pr.movement_id)
    .order('achieved_at', { ascending: true })
    .limit(10)

  const historyValues = allPRs?.map(r => Number(r.value)) ?? []
  const currentIndex = allPRs?.findIndex(r => r.id === id) ?? -1
  const previousValue = currentIndex > 0 ? Number(allPRs![currentIndex - 1].value) : undefined

  return (
    <CardClient
      pr={{
        id: pr.id,
        value: pr.value,
        achievedAt: pr.achieved_at,
      }}
      movement={movement}
      athlete={athlete}
      historyValues={historyValues}
      previousValue={previousValue}
    />
  )
}
