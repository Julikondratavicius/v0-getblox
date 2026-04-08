import { NextResponse } from 'next/server'
import { getSupabaseAnon } from '@/lib/supabase-anon'

export const runtime = 'nodejs'

type ExerciseRow = {
  id: string
  name: string
  muscle_group: string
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
    .select('id, name, muscle_group')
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
  }))

  return NextResponse.json({ ok: true, data: dataOut })
}
