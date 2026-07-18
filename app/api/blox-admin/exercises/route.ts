import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { requireCoachSession } from '@/lib/blox-admin/api-auth'

export const runtime = 'nodejs'

type ExerciseRow = {
  id: string
  name: string
  muscle_group: string | null
  video_url: string | null
  description: string | null
  measurement_type: string
  equipment: string | null
  discipline: string | null
}

export async function POST(request: NextRequest) {
  const auth = await requireCoachSession(request)
  if (!auth.ok) {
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

  // Traer TODO el catálogo. PostgREST corta en ~1000 filas por request; el
  // catálogo ya supera las 1000, así que paginamos con range() hasta agotar.
  // Sin esto, todo lo que cae alfabéticamente después de la fila 1000
  // (Wall Ball, Thruster, SkiErg, Sled…) nunca se traía.
  const PAGE = 1000
  const BASE_COLS = 'id, name, muscle_group, video_url, description, measurement_type'
  const FULL_COLS = `${BASE_COLS}, equipment, discipline`

  // equipment/discipline llegan con la migración 20260718120000, que se corre a
  // mano. Si todavía no está aplicada, PostgREST tira 42703 → reintentamos con
  // las columnas viejas para no romper el picker.
  let cols = FULL_COLS
  const rows: ExerciseRow[] = []
  for (let from = 0; ; from += PAGE) {
    let { data, error } = await supabase
      .from('exercises')
      .select(cols)
      .order('name', { ascending: true })
      .range(from, from + PAGE - 1)

    if (error && cols === FULL_COLS && (error.code === '42703' || /equipment|discipline/i.test(error.message ?? ''))) {
      cols = BASE_COLS
      ;({ data, error } = await supabase
        .from('exercises')
        .select(cols)
        .order('name', { ascending: true })
        .range(from, from + PAGE - 1))
    }

    if (error) {
      // Log completo en servidor — nunca exponer detalles de schema/RLS al cliente
      console.error('[blox-admin/exercises GET]', error.code, error.message)
      return NextResponse.json({
        ok: false,
        error: 'error_al_obtener_ejercicios',
        data: [] as { id: string; name: string; muscleGroup: string }[],
      })
    }

    const batch = (data ?? []) as unknown as ExerciseRow[]
    rows.push(...batch)
    if (batch.length < PAGE) break
  }
  const dataOut = rows.map((r) => ({
    id: r.id,
    name: r.name,
    muscleGroup: r.muscle_group ?? undefined,
    videoUrl: r.video_url ?? undefined,
    description: r.description ?? undefined,
    measurementType: r.measurement_type,
    equipment: r.equipment ?? undefined,
    discipline: r.discipline ?? undefined,
  }))

  return NextResponse.json({ ok: true, data: dataOut })
}
