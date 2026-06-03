import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { logSession, type InsertSessionInput } from '@/lib/supabase/sessionLogsRepo'

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  // Preferir service_role para bypassear RLS; si no está, caer a anon
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/**
 * POST /api/blox-app/sessions
 * Guarda una sesión de entrenamiento del alumno.
 *
 * SEGURIDAD: requiere client_token en el body para verificar identidad.
 * El token se valida contra la DB antes de escribir.
 */
export async function POST(request: Request) {
  const supabase = getServerSupabase()
  if (!supabase) {
    console.error('[sessions POST] Supabase no configurado: faltan NEXT_PUBLIC_SUPABASE_URL y/o keys')
    return NextResponse.json({ ok: false, error: 'servicio_no_disponible' }, { status: 503 })
  }

  let body: Partial<InsertSessionInput> & { client_token?: string }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ ok: false, error: 'json_invalido' }, { status: 400 })
  }

  if (!body.client_id || !body.client_token) {
    return NextResponse.json({ ok: false, error: 'client_id y client_token requeridos' }, { status: 422 })
  }

  // Verificar que el client_token corresponde al client_id declarado
  const { data: clientRow, error: clientErr } = await supabase
    .from('clients')
    .select('id')
    .eq('id', body.client_id)
    .eq('client_token', body.client_token)
    .single()

  if (clientErr || !clientRow) {
    console.error('[sessions POST] token inválido para client_id', body.client_id, clientErr?.message)
    return NextResponse.json({ ok: false, error: 'no_autorizado' }, { status: 401 })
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
    const msg = err instanceof Error ? err.message : String(err)
    console.error('[sessions POST] error al guardar sesión:', msg)
    return NextResponse.json({ ok: false, error: 'error_al_guardar_sesion', detail: msg }, { status: 500 })
  }
}
