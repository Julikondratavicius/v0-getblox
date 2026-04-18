import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  try {
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    )

    // Verificar sesión del coach
    const authHeader = request.headers.get('Authorization')
    const token = authHeader?.replace('Bearer ', '')
    if (!token) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json() as {
      routineId?: string
      clientId?: string
      routineName?: string
    }

    const { routineId, clientId, routineName } = body
    if (!routineId || !clientId) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    // Verificar que la rutina pertenece al coach
    const { data: routine } = await supabaseAdmin
      .from('routines')
      .select('id, trainer_id')
      .eq('id', routineId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (!routine) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 })
    }

    // Verificar que el cliente pertenece al coach
    const { data: client } = await supabaseAdmin
      .from('clients')
      .select('id, trainer_id')
      .eq('id', clientId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
    }

    // 1) Insertar en routine_assignments (service_role omite RLS)
    const { error: eAssign } = await supabaseAdmin
      .from('routine_assignments')
      .insert({ routine_id: routineId, client_id: clientId })

    if (eAssign) {
      console.error('[assign-routine] routine_assignments insert:', eAssign)
      return NextResponse.json({ error: eAssign.message }, { status: 500 })
    }

    // 2) Actualizar current_routine_name en clients (service_role omite RLS)
    if (routineName) {
      const { error: eUpdate } = await supabaseAdmin
        .from('clients')
        .update({ current_routine_name: routineName })
        .eq('id', clientId)

      if (eUpdate) {
        // No crítico — loguear pero no fallar
        console.warn('[assign-routine] current_routine_name update:', eUpdate.message)
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[assign-routine] Error:', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
