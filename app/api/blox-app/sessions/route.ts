import { NextResponse } from 'next/server'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { logSession, type InsertSessionInput } from '@/lib/supabase/sessionLogsRepo'

/**
 * POST /api/blox-app/sessions
 * Guarda una sesión de entrenamiento del alumno.
 */
export async function POST(request: Request) {
  const supabase = getSupabaseAnon()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_not_configured' }, { status: 503 })
  }

  let body: Partial<InsertSessionInput>
  try {
    body = (await request.json()) as Partial<InsertSessionInput>
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 })
  }

  if (!body.client_id) {
    return NextResponse.json({ ok: false, error: 'client_id requerido' }, { status: 422 })
  }

  try {
    const session = await logSession(supabase, {
      client_id: body.client_id,
      routine_id: body.routine_id ?? null,
      routine_day_id: body.routine_day_id ?? null,
      rpe: body.rpe ?? null,
      duration_minutes: body.duration_minutes ?? null,
      comments: body.comments ?? null,
      exercises_completed: body.exercises_completed ?? [],
    })
    return NextResponse.json({ ok: true, data: session })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'error desconocido'
    console.error('[/api/blox-app/sessions POST]', msg)
    return NextResponse.json({ ok: false, error: msg }, { status: 500 })
  }
}
