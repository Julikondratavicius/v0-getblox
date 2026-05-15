import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * POST /api/blox-admin/invite-client
 *
 * Crea un usuario en Supabase Auth (si no existe) y le envía un email de
 * invitación con un link para que el alumno establezca su contraseña.
 *
 * Usa `auth.admin.inviteUserByEmail` que:
 *  1. Crea el usuario en auth.users si no existe.
 *  2. Envía un email con un link que redirige al alumno a /auth/set-password.
 *  3. El alumno establece su contraseña → ya puede iniciar sesión.
 *
 * Body: { clientEmail, clientName, clientToken }
 */
export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Configuración del servidor incompleta' }, { status: 500 })
  }

  const supabaseAdmin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

  // Verificar sesión del coach
  const authHeader = request.headers.get('Authorization')
  const token = authHeader?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
  if (authError || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await request.json() as {
    clientEmail?: string
    clientName?: string
    clientToken?: string
  }
  const { clientEmail, clientName, clientToken } = body
  if (!clientEmail || !clientName || !clientToken) {
    return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
  }

  // Verificar que el cliente pertenece al coach
  const { data: clientRow } = await supabaseAdmin
    .from('clients')
    .select('id')
    .eq('client_token', clientToken)
    .eq('trainer_id', user.id)
    .maybeSingle()

  if (!clientRow) return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })

  const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
  // El alumno llega a set-password ya con sesión activa y puede establecer
  // su contraseña; luego lo redirigimos a su app.
  const redirectTo = `${appOrigin}/auth/set-password?next=${encodeURIComponent(`/c/${clientToken}`)}`

  const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
    clientEmail.trim().toLowerCase(),
    {
      data: { client_token: clientToken, full_name: clientName },
      redirectTo,
    },
  )

  if (inviteError) {
    // Si el usuario ya existe en Supabase Auth, no es un error bloqueante —
    // simplemente ya tiene cuenta y puede iniciar sesión.
    const alreadyExists = inviteError.message.toLowerCase().includes('already registered')
      || inviteError.message.toLowerCase().includes('already been registered')
      || inviteError.code === 'email_exists'
    if (!alreadyExists) {
      console.error('[invite-client]', inviteError)
      return NextResponse.json({ error: inviteError.message }, { status: 500 })
    }
    return NextResponse.json({ success: true, already_exists: true })
  }

  return NextResponse.json({ success: true })
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
