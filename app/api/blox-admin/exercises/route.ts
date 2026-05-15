import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

export const runtime = 'nodejs'

type ExerciseRow = {
  id: string
  name: string
  muscle_group: string
}

async function requireAdminSession(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(BLOX_SESSION_COOKIE)?.value
  const secret = process.env.BLOX_AUTH_SECRET ?? ''
  const role = await verifySessionToken(token, secret)
  return role === 'admin'
}

export async function POST(request: NextRequest) {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 })
  }

  const supabase = getSupabaseAnon()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_not_configured' }, { status: 503 })
  }

  let body: { name?: string; muscle_group?: string; measurement_type?: string; description?: string }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 })
  }

  const name = body.name?.trim()
  const muscle_group = body.muscle_group?.trim()
  const measurement_type = body.measurement_type?.trim()

  if (!name || !muscle_group || !measurement_type) {
    return NextResponse.json({ ok: false, error: 'missing_fields' }, { status: 422 })
  }

  const validTypes = ['reps_weight', 'time', 'distance']
  if (!validTypes.includes(measurement_type)) {
    return NextResponse.json({ ok: false, error: 'invalid_measurement_type' }, { status: 422 })
  }

  const { data, error } = await supabase
    .from('exercises')
    .insert({ name, muscle_group, measurement_type, description: body.description?.trim() ?? null, is_custom: true })
    .select('id, name, muscle_group')
    .single()

  if (error) {
    console.error('[blox-admin/exercises POST]', error.message)
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    data: { id: (data as ExerciseRow).id, name: (data as ExerciseRow).name, muscleGroup: (data as ExerciseRow).muscle_group },
  })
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
