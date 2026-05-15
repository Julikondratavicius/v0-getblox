import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const DEMO_TRAINER_ID = '00000000-0000-0000-0000-000000000001'

export async function POST(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
    }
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

    // Reasignar clientes demo al coach real (ignora si ya no hay ninguno)
    const { error: eClients } = await supabaseAdmin
      .from('clients')
      .update({ trainer_id: user.id })
      .eq('trainer_id', DEMO_TRAINER_ID)

    // Reasignar rutinas demo al coach real
    const { error: eRoutines } = await supabaseAdmin
      .from('routines')
      .update({ trainer_id: user.id })
      .eq('trainer_id', DEMO_TRAINER_ID)

    if (eClients) console.warn('[claim-demo-data] clientes:', eClients.message)
    if (eRoutines) console.warn('[claim-demo-data] rutinas:', eRoutines.message)

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[claim-demo-data] Error:', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
