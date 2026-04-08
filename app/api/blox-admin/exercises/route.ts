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
      detail:
        'Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (o publishable en .env.local). En Vercel, definilas y redeployá.',
      data: [] as { id: string; name: string; muscleGroup: string }[],
    })
  }

  const { data, error } = await supabase
    .from('exercises')
    .select('id, name, muscle_group')
    .order('name', { ascending: true })

  if (error) {
    console.error('[blox-admin/exercises]', error.message)
    const low = error.message.toLowerCase()
    return NextResponse.json({
      ok: false,
      error: error.code ?? 'query_failed',
      detail: error.message,
      hint:
        low.includes('permission') || low.includes('rls') || low.includes('policy')
          ? 'Revisá políticas RLS para el rol anon en exercises (migración 20260409120000_exercises_rls_anon.sql).'
          : undefined,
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
