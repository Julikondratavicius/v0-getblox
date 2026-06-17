/**
 * POST /api/club/signup
 *
 * Crea el usuario de forma server-side usando la service_role key,
 * con email_confirm: true. Así bypaseamos el "Confirm email" de Supabase.
 * El cliente luego hace signInWithPassword con la misma contraseña.
 *
 * Si el usuario ya existe (cuenta previa), no hacemos nada — el cliente
 * intentará signInWithPassword con su contraseña actual.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function POST(req: NextRequest) {
  try {
    const { token, password } = await req.json() as { token?: string; password?: string }

    if (!token || !password || password.length < 6) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 })
    }

    const supabase = getAdmin()

    // Buscar la invitación para obtener el email
    const { data: inv } = await supabase
      .from('club_invitations')
      .select('email, status')
      .eq('token', token)
      .maybeSingle()

    if (!inv) {
      return NextResponse.json({ error: 'Invitación inválida.' }, { status: 400 })
    }

    // Crear usuario con email confirmado (sin enviar email de verificación)
    const { error: createErr } = await supabase.auth.admin.createUser({
      email:         inv.email,
      password,
      email_confirm: true,
    })

    if (createErr) {
      if (!createErr.message.toLowerCase().includes('already')) {
        return NextResponse.json({ error: createErr.message }, { status: 400 })
      }
      // Usuario ya existía (quizás creado por magic link sin contraseña).
      // Actualizamos su contraseña para que signInWithPassword funcione.
      const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 })
      const existing = users.find(u => u.email?.toLowerCase() === inv.email.toLowerCase())
      if (existing) {
        const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
          password,
          email_confirm: true,
        })
        if (updateErr) {
          return NextResponse.json({ error: updateErr.message }, { status: 500 })
        }
      }
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[club/signup]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
