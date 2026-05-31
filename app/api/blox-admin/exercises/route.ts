import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

export const runtime = 'nodejs'

type ExerciseRow = {
  id: string
  name: string
  muscle_group: string
  video_url: string | null
  description: string | null
  measurement_type: string
}

async function requireAdminSession(): Promise<boolean> {
  // BLOX_AUTH_DISABLE solo funciona fuera de producción — nunca bypassear en prod
  if (process.env.BLOX_AUTH_DISABLE === 'true' && process.env.NODE_ENV !== 'production') return true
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

  let body: { name?: string; muscle_group?: string; measurement_type?: string; description?: string; video_url?: string }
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

  const rawVideoUrl = body.video_url?.trim() || null
  // Solo aceptar URLs HTTPS — rechazar javascript:, data:, http:, etc.
  if (rawVideoUrl && !/^https:\/\/.+/.test(rawVideoUrl)) {
    return NextResponse.json({ ok: false, error: 'video_url debe ser una URL HTTPS válida' }, { status: 422 })
  }
  const video_url = rawVideoUrl

  const { data, error } = await supabase
    .from('exercises')
    .insert({
      name,
      muscle_group,
      measurement_type,
      description: body.description?.trim() ?? null,
      video_url,
      is_custom: true,
    })
    .select('id, name, muscle_group, video_url, description, measurement_type')
    .single()

  if (error) {
    console.error('[blox-admin/exercises POST]', error.message)
    return NextResponse.json({ ok: false, error: 'error_al_crear_ejercicio' }, { status: 500 })
  }

  const row = data as ExerciseRow
  return NextResponse.json({
    ok: true,
    data: {
      id: row.id,
      name: row.name,
      muscleGroup: row.muscle_group,
      videoUrl: row.video_url ?? undefined,
      description: row.description ?? undefined,
      measurementType: row.measurement_type,
    },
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
    .select('id, name, muscle_group, video_url, description, measurement_type')
    .order('name', { ascending: true })

  if (error) {
    // Log completo en servidor — nunca exponer detalles de schema/RLS al cliente
    console.error('[blox-admin/exercises GET]', error.code, error.message)
    return NextResponse.json({
      ok: false,
      error: 'error_al_obtener_ejercicios',
      data: [] as { id: string; name: string; muscleGroup: string }[],
    })
  }

  const rows = (data ?? []) as ExerciseRow[]
  const dataOut = rows.map((r) => ({
    id: r.id,
    name: r.name,
    muscleGroup: r.muscle_group,
    videoUrl: r.video_url ?? undefined,
    description: r.description ?? undefined,
    measurementType: r.measurement_type,
  }))

  return NextResponse.json({ ok: true, data: dataOut })
}
