import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@supabase/supabase-js'
import { ShareRoutineView } from '@/components/blox-app/share-routine-view'
import type { FullRoutine } from '@/lib/supabase/routinesRepo'

/** Resuelve una rutina por share_token usando el service role (server only). */
async function getRoutineByToken(token: string): Promise<FullRoutine | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null

  const supabase = createClient(url, key)

  const { data: routine, error } = await supabase
    .from('routines')
    .select('*')
    .eq('share_token', token)
    .maybeSingle()

  if (error || !routine) return null

  const [daysResp, assignResp] = await Promise.all([
    supabase
      .from('routine_days')
      .select('*')
      .eq('routine_id', routine.id)
      .order('order_index', { ascending: true }),
    supabase
      .from('routine_assignments')
      .select('client_id')
      .eq('routine_id', routine.id)
      .is('unassigned_at', null),
  ])

  const days = daysResp.data ?? []

  if (days.length === 0) {
    return { routine, days: [], assignedClientIds: (assignResp.data ?? []).map((r: { client_id: string }) => r.client_id) }
  }

  const dayIds = days.map((d: { id: string }) => d.id)
  const sectionsResp = await supabase
    .from('routine_sections')
    .select('*')
    .in('day_id', dayIds)
    .order('order_index', { ascending: true })

  const sections = sectionsResp.data ?? []
  const sectionIds = sections.map((s: { id: string }) => s.id)

  let exercises: unknown[] = []
  if (sectionIds.length > 0) {
    const exResp = await supabase
      .from('routine_exercises')
      .select('*')
      .in('section_id', sectionIds)
      .order('order_index', { ascending: true })
    exercises = exResp.data ?? []
  }

  const fullDays = days.map((d: { id: string; routine_id: string; name: string; order_index: number }) => ({
    ...d,
    sections: sections
      .filter((s: { day_id: string }) => s.day_id === d.id)
      .map((s: { id: string; day_id: string; name: string; order_index: number }) => ({
        ...s,
        exercises: exercises.filter((e: unknown) => (e as { section_id: string }).section_id === s.id),
      })),
  }))

  return {
    routine,
    days: fullDays,
    assignedClientIds: (assignResp.data ?? []).map((r: { client_id: string }) => r.client_id),
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  const data = await getRoutineByToken(token)
  if (!data) return { title: 'Rutina no encontrada — Blox' }
  return {
    title: `${data.routine.name} — Blox`,
    description: 'Tu rutina de entrenamiento personalizada.',
    robots: { index: false, follow: false },
  }
}

export default async function ShareRoutinePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getRoutineByToken(token)
  if (!data) notFound()

  return (
    <>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap"
      />
      <ShareRoutineView routine={data} token={token} />
    </>
  )
}
