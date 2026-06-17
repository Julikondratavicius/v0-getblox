/**
 * POST /api/club/signup
 *
 * Crea el usuario server-side con email_confirm:true (bypasea la verificación
 * de Supabase). El cliente luego hace signInWithPassword.
 *
 * Casos:
 * - Usuario nuevo         → createUser con password → { ok:true, is_coach:false }
 * - Usuario magic-link    → updateUserById con password → { ok:true, is_coach:false }
 * - Coach activo de BLOX  → NO tocar su contraseña → { ok:true, is_coach:true }
 *   (el cliente le muestra un error claro si entró la contraseña equivocada)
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

    const { data: inv } = await supabase
      .from('club_invitations')
      .select('email, status')
      .eq('token', token)
      .maybeSingle()

    if (!inv) {
      return NextResponse.json({ error: 'Invitación inválida.' }, { status: 400 })
    }

    const { error: createErr } = await supabase.auth.admin.createUser({
      email:         inv.email,
      password,
      email_confirm: true,
    })

    if (createErr) {
      if (!createErr.message.toLowerCase().includes('already')) {
        return NextResponse.json({ error: createErr.message }, { status: 400 })
      }

      // Usuario ya existe — buscar por email
      const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 })
      const existing = users.find(u => u.email?.toLowerCase() === inv.email.toLowerCase())

      if (existing) {
        // ¿Es un coach activo de BLOX? → no tocar su contraseña
        const { data: trainerRow } = await supabase
          .from('trainers')
          .select('id')
          .eq('id', existing.id)
          .maybeSingle()

        if (trainerRow) {
          return NextResponse.json({ ok: true, is_coach: true })
        }

        // Usuario sin contraseña (viejo magic-link) → actualizar contraseña
        const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
          password,
          email_confirm: true,
        })
        if (updateErr) {
          return NextResponse.json({ error: updateErr.message }, { status: 500 })
        }
      }
    }

    return NextResponse.json({ ok: true, is_coach: false })
  } catch (err) {
    console.error('[club/signup]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
