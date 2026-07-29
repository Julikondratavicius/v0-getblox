import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/security/rate-limit'

export async function POST(request: NextRequest) {
  const body = await request.json() as { client_token?: string; password?: string }
  const { client_token, password } = body

  if (!client_token || !password) {
    return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: 'La contraseña debe tener al menos 6 caracteres' },
      { status: 400 },
    )
  }

  // Este endpoint crea usuarios de auth a partir de un client_token. Sin tope,
  // sirve para enumerar tokens válidos a fuerza bruta (la respuesta distingue
  // "Link inválido" de un token real) y para crear cuentas en masa.
  // El límite por IP es lo único que frena a un atacante que rota tokens.
  const [byIp, byToken] = await Promise.all([
    checkRateLimit({ scope: 'setup-account:ip', identifier: getClientIp(request), limit: 10, windowSeconds: 3600 }),
    checkRateLimit({ scope: 'setup-account:token', identifier: client_token, limit: 5, windowSeconds: 3600 }),
  ])

  if (!byIp.allowed || !byToken.allowed) {
    return tooManyRequests(
      byIp.allowed ? byToken : byIp,
      'Demasiados intentos. Esperá unos minutos y volvé a probar.',
    )
  }

  // El cliente admin recién acá: un request bloqueado no abre conexión.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Config error' }, { status: 500 })
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: client } = await supabase
    .from('clients')
    .select('id, email, user_id, name')
    .eq('client_token', client_token)
    .maybeSingle()

  if (!client) {
    return NextResponse.json({ error: 'Link inválido' }, { status: 404 })
  }
  if (!client.email) {
    return NextResponse.json(
      { error: 'No hay email asociado a este cliente' },
      { status: 400 },
    )
  }

  // Ya tiene cuenta vinculada → devolver email para que el cliente inicie sesión
  if (client.user_id) {
    return NextResponse.json({ ok: true, already_exists: true, email: client.email })
  }

  const email = client.email.trim().toLowerCase()

  const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { client_token, full_name: client.name ?? '' },
  })

  if (createError) {
    console.error('[setup-account] createUser error:', createError.message)

    const alreadyExists =
      createError.message.toLowerCase().includes('already') ||
      (createError as { code?: string }).code === 'email_exists'

    if (alreadyExists) {
      // Usuario existe en auth pero no vinculado a este cliente → linkear
      const { error: linkError } = await supabase.rpc('link_client_by_email_and_token', {
        p_email: email,
        p_token: client_token,
      })
      if (linkError) {
        console.error('[setup-account] link error:', linkError.message)
        return NextResponse.json(
          { error: 'Ya existe una cuenta con este email. Usá "Olvidé mi contraseña" para acceder.' },
          { status: 409 },
        )
      }
      return NextResponse.json({ ok: true, already_exists: true, email: client.email })
    }

    return NextResponse.json({ error: createError.message }, { status: 500 })
  }

  // Vincular usuario recién creado al cliente
  const { error: updateError } = await supabase
    .from('clients')
    .update({ user_id: newUser.user.id })
    .eq('client_token', client_token)

  if (updateError) {
    console.error('[setup-account] update clients error:', updateError.message)
    await supabase.auth.admin.deleteUser(newUser.user.id)
    return NextResponse.json({ error: 'Error al configurar la cuenta' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, email: client.email })
}
