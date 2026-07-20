import { notFound } from 'next/navigation'
import type { Metadata, Viewport } from 'next'
import { createClient } from '@supabase/supabase-js'
import { ShareRoutineView } from '@/components/blox-app/share-routine-view'
import type { FullRoutine } from '@/lib/supabase/routinesRepo'

export const viewport: Viewport = {
  themeColor: '#FAFBF8',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

/** Resuelve una rutina por share_token usando función SECURITY DEFINER (no requiere service_role). */
async function getRoutineByToken(token: string): Promise<FullRoutine | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null

  const supabase = createClient(url, key)

  // Usar función SECURITY DEFINER que bypasa RLS sin necesitar service_role
  const { data, error } = await supabase
    .rpc('get_routine_by_share_token', { p_token: token })

  if (error || !data) return null

  // La función devuelve JSON — parsear al tipo FullRoutine
  const parsed = data as { routine: FullRoutine['routine']; days: FullRoutine['days'] }

  return {
    routine: parsed.routine,
    days: parsed.days ?? [],
    assignedClientIds: [],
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
      <ShareRoutineView routine={data} token={token} />
    </>
  )
}
