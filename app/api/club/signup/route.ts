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

function invitedNameMetadata(firstName: string | null, lastName: string | null) {
  const first = firstName?.trim() ?? ''
  const last = lastName?.trim() ?? ''
  const fullName = [first, last].filter(Boolean).join(' ')

  return {
    first_name: first,
    last_name: last,
    full_name: fullName,
  }
}

function seedNameMetadata(
  currentMetadata: Record<string, unknown>,
  invitedMetadata: ReturnType<typeof invitedNameMetadata>,
) {
  const alreadyHasName = ['full_name', 'name', 'first_name'].some((key) => (
    typeof currentMetadata[key] === 'string' && currentMetadata[key].trim().length > 0
  ))

  return alreadyHasName
    ? currentMetadata
    : { ...currentMetadata, ...invitedMetadata }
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
      .select('email, status, first_name, last_name')
      .eq('token', token)
      .maybeSingle()

    if (!inv) {
      return NextResponse.json({ error: 'Invitación inválida.' }, { status: 400 })
    }

    const metadata = invitedNameMetadata(inv.first_name, inv.last_name)

    const { error: createErr } = await supabase.auth.admin.createUser({
      email:         inv.email,
      password,
      email_confirm: true,
      user_metadata: metadata,
    })

    if (createErr) {
      if (!createErr.message.toLowerCase().includes('already')) {
        return NextResponse.json({ error: createErr.message }, { status: 400 })
      }

      // Usuario ya existe — buscar por email
      const { data: { users } } = await supabase.auth.admin.listUsers({ perPage: 1000 })
      const existing = users.find(u => u.email?.toLowerCase() === inv.email.toLowerCase())

      if (existing) {
        const userMetadata = seedNameMetadata(
          (existing.user_metadata ?? {}) as Record<string, unknown>,
          metadata,
        )

        // ¿Es un coach activo de BLOX? → no tocar su contraseña
        const { data: trainerRow } = await supabase
          .from('trainers')
          .select('id, name')
          .eq('id', existing.id)
          .maybeSingle()

        if (trainerRow) {
          const trainerNameParts = trainerRow.name.trim().split(/\s+/).filter(Boolean)
          const trainerMetadata = invitedNameMetadata(
            trainerNameParts[0] ?? '',
            trainerNameParts.slice(1).join(' '),
          )
          const { error: metadataErr } = await supabase.auth.admin.updateUserById(existing.id, {
            user_metadata: seedNameMetadata(
              (existing.user_metadata ?? {}) as Record<string, unknown>,
              trainerRow.name.trim() ? trainerMetadata : metadata,
            ),
          })
          if (metadataErr) {
            return NextResponse.json({ error: metadataErr.message }, { status: 500 })
          }
          return NextResponse.json({ ok: true, is_coach: true })
        }

        // Usuario sin contraseña (viejo magic-link) → actualizar contraseña
        const { error: updateErr } = await supabase.auth.admin.updateUserById(existing.id, {
          password,
          email_confirm: true,
          user_metadata: userMetadata,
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
