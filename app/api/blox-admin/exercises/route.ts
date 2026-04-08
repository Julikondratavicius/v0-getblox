import { NextResponse } from 'next/server'
import { getSupabaseAnon } from '@/lib/supabase-anon'

export const runtime = 'nodejs'

type ExerciseRow = {
  id: string
  name: string
  muscle_group: string
  video_url: string | null
  measurement_type: string
}

export async function GET() {
  const supabase = getSupabaseAnon()
  if (!supabase) {
    return NextResponse.json({
      ok: false,
      error: 'supabase_not_configured',
      data: [] as { id: string; name: string; muscleGroup: string }[],
    })
  }

  const { data, error } = await supabase
    .from('exercises')
    .select('id, name, muscle_group, video_url, measurement_type')
    .order('name', { ascending: true })

  if (error) {
    console.error('[blox-admin/exercises]', error.message)
    return NextResponse.json({
      ok: false,
      error: error.code ?? 'query_failed',
      data: [] as { id: string; name: string; muscleGroup: string }[],
    })
  }

  const rows = (data ?? []) as ExerciseRow[]
  const dataOut = rows.map((r) => ({
    id: r.id,
    name: r.name,
    muscleGroup: r.muscle_group,
    videoUrl: r.video_url ?? undefined,
    measurementType: r.measurement_type as 'time' | 'distance' | 'reps_weight',
  }))

  return NextResponse.json({ ok: true, data: dataOut })
}
