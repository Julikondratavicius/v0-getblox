import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { requireCoachSession } from '@/lib/blox-admin/api-auth'

export const runtime = 'nodejs'

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireCoachSession(request)
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 })
  }

  const { id } = await context.params
  if (!id) return NextResponse.json({ ok: false, error: 'missing_id' }, { status: 400 })

  const supabase = getSupabaseAnon()
  if (!supabase) return NextResponse.json({ ok: false, error: 'supabase_not_configured' }, { status: 503 })

  let body: { name?: string; muscle_group?: string; measurement_type?: string; description?: string; video_url?: string }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 })
  }

  const patch: Record<string, unknown> = {}
  if (body.name?.trim())             patch.name             = body.name.trim()
  if (body.muscle_group?.trim())     patch.muscle_group     = body.muscle_group.trim()
  if (body.measurement_type?.trim()) patch.measurement_type = body.measurement_type.trim()
  if ('description' in body) patch.description = body.description?.trim() || null
  if ('video_url' in body) {
    const rawUrl = body.video_url?.trim() || null
    // Solo aceptar URLs HTTPS — rechazar javascript:, data:, http:
    if (rawUrl && !/^https:\/\/.+/.test(rawUrl)) {
      return NextResponse.json({ ok: false, error: 'video_url debe ser una URL HTTPS válida' }, { status: 422 })
    }
    patch.video_url = rawUrl
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ ok: false, error: 'no_fields' }, { status: 422 })
  }

  const { data, error } = await supabase
    .from('exercises')
    .update(patch)
    .eq('id', id)
    .select('id, name, muscle_group, video_url, description, measurement_type')
    .single()

  if (error) {
    console.error('[blox-admin/exercises PATCH]', error.message)
    return NextResponse.json({ ok: false, error: 'error_al_actualizar_ejercicio' }, { status: 500 })
  }

  const row = data as { id: string; name: string; muscle_group: string; video_url: string | null; description: string | null; measurement_type: string }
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

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireCoachSession(request)
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 })
  }

  const { id } = await context.params
  if (!id) {
    return NextResponse.json({ ok: false, error: 'missing_id' }, { status: 400 })
  }

  const supabase = getSupabaseAnon()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_not_configured' }, { status: 503 })
  }

  const { error } = await supabase.from('exercises').delete().eq('id', id)

  if (error) {
    console.error('[blox-admin/exercises DELETE]', error.message)
    return NextResponse.json({ ok: false, error: 'error_al_eliminar_ejercicio' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
