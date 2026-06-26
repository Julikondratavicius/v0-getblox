import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { NuevaRutinaWizard } from '@/components/blox-admin/nueva-rutina-wizard'
import { getFullRoutine, fullRoutineToSavedRoutine } from '@/lib/supabase/routinesRepo'

export default async function ClubEditarRutinaPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !key) notFound()

  let full
  try {
    const supabase = createClient(supabaseUrl, key)
    full = await getFullRoutine(supabase, id)
  } catch {
    notFound()
  }

  if (!full) notFound()

  return (
    <NuevaRutinaWizard
      initialData={fullRoutineToSavedRoutine(full)}
      routineId={id}
      basePath={`/club/${slug}/rutinas`}
      clubSlug={slug}
    />
  )
}
