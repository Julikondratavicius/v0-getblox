import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: NextRequest) {
  // Validar env vars al inicio para diagnóstico claro
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('[assign-routine] Faltan env vars:', { supabaseUrl: !!supabaseUrl, serviceRoleKey: !!serviceRoleKey })
    return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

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
    const { data: routine, error: eRoutine } = await supabaseAdmin
      .from('routines')
      .select('id, trainer_id')
      .eq('id', routineId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (eRoutine) {
      console.error('[assign-routine] routines select:', eRoutine)
      return NextResponse.json({ error: eRoutine.message }, { status: 500 })
    }
    if (!routine) {
      return NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 })
    }

    // Verificar que el cliente pertenece al coach
    const { data: client, error: eClient } = await supabaseAdmin
      .from('clients')
      .select('id, trainer_id')
      .eq('id', clientId)
      .eq('trainer_id', user.id)
      .maybeSingle()

    if (eClient) {
      console.error('[assign-routine] clients select:', eClient)
      return NextResponse.json({ error: eClient.message }, { status: 500 })
    }
    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
    }

    // 1) Insertar en routine_assignments (service_role omite RLS)
    //    Si ya existe una asignación activa para este cliente+rutina, se omite el insert
    const { data: existing } = await supabaseAdmin
      .from('routine_assignments')
      .select('id')
      .eq('routine_id', routineId)
      .eq('client_id', clientId)
      .is('unassigned_at', null)
      .maybeSingle()

    if (!existing) {
      const { error: eAssign } = await supabaseAdmin
        .from('routine_assignments')
        .insert({ routine_id: routineId, client_id: clientId })

      if (eAssign) {
        console.error('[assign-routine] routine_assignments insert:', eAssign)
        return NextResponse.json(
          { error: `Error al asignar rutina: ${eAssign.message} (code: ${eAssign.code})` },
          { status: 500 },
        )
      }
    }

    // 2) Actualizar current_routine_name en clients (service_role omite RLS)
    if (routineName) {
      const { error: eUpdate } = await supabaseAdmin
        .from('clients')
        .update({ current_routine_name: routineName })
        .eq('id', clientId)

      if (eUpdate) {
        // No crítico — loguear pero no fallar
        console.warn('[assign-routine] current_routine_name update:', eUpdate.message, eUpdate.code)
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[assign-routine] Excepción inesperada:', error)
    const msg = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ error: `Error interno: ${msg}` }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
