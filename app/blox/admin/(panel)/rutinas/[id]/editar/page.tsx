import { notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { NuevaRutinaWizard } from '@/components/blox-admin/nueva-rutina-wizard'
import { getFullRoutine, fullRoutineToSavedRoutine } from '@/lib/supabase/routinesRepo'

export default async function EditarRutinaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !key) {
    notFound()
  }

  const supabase = createClient(supabaseUrl, key)
  const full = await getFullRoutine(supabase, id)

  if (!full) {
    notFound()
  }

  const initialData = fullRoutineToSavedRoutine(full)

  return <NuevaRutinaWizard initialData={initialData} routineId={id} />
}
