/**
 * POST /api/club/players — Alta individual de jugador en el plantel.
 *
 * Requiere que el usuario tenga can_edit_roster:true en workspace_memberships
 * para el club indicado, o que sea superadmin.
 *
 * Si se provee email, genera un invite link vía Supabase Auth y lo envía
 * con Resend para que el jugador cree su contraseña y acceda al club.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const PLAYER_STRIPPABLE = new Set([
  'email',
  'whatsapp',
  'training_days_per_week',
  'goal',
  'notes',
  'client_id',
  'identification_number',
  'document_type',
  'document_number',
])

function missingColumnName(err: { message?: string } | null): string | null {
  if (!err?.message) return null
  const match = err.message.match(/Could not find the '(\w+)' column/i)
  return match?.[1] ?? null
}

async function insertPlayerAdaptive(
  supabase: ReturnType<typeof getAdmin>,
  row: Record<string, unknown>,
) {
  let current = { ...row }
  for (let i = 0; i < 8; i++) {
    const { data, error } = await supabase
      .from('players')
      .insert(current)
      .select()
      .single()

    if (!error) return { data, error: null }

    const col = missingColumnName(error)
    if (col && PLAYER_STRIPPABLE.has(col) && col in current) {
      const next = { ...current }
      delete next[col]
      current = next
      continue
    }

    return { data: null, error }
  }

  return { data: null, error: { message: 'insert_player: demasiados reintentos por columnas faltantes' } }
}

async function ensureTrainerProfile(
  supabase: ReturnType<typeof getAdmin>,
  user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> },
) {
  const displayName =
    typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name :
    typeof user.user_metadata?.name === 'string' ? user.user_metadata.name :
    user.email?.split('@')[0] ||
    'Coach'

  const { error } = await supabase
    .from('trainers')
    .upsert({
      id: user.id,
      name: displayName,
      email: user.email ?? '',
      role: 'coach_solo',
      plan: 'free',
    }, { onConflict: 'id', ignoreDuplicates: true })

  return error
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()

    // Auth
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      club_id:                  string
      full_name:                string
      email?:                   string | null
      whatsapp?:                string | null
      training_days_per_week?:  number | null
      goal?:                    string | null
      notes?:                   string | null
      health_data?:             unknown
      identification_number?:    string | null
      document_type?:            string | null
      document_number?:          string | null
      jersey_number?:           number | null
      playing_position?:        string | null
      current_squad_id:         string
      player_status?:           string
      federation_status?:       string
    }

    const { club_id, full_name, current_squad_id } = body
    if (!club_id || !full_name?.trim() || !current_squad_id) {
      return NextResponse.json({ error: 'Faltan campos obligatorios.' }, { status: 400 })
    }

    const { data: squad } = await supabase
      .from('squads')
      .select('id, club_id')
      .eq('id', current_squad_id)
      .eq('club_id', club_id)
      .maybeSingle()

    if (!squad) {
      return NextResponse.json({ error: 'La división no pertenece a este club.' }, { status: 400 })
    }

    // Verificar permiso: superadmin, o rol con can_edit_roster en este club
    const ROLES_WITH_EDIT = ['head_coach', 'club_admin']

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

    if (!trainer?.is_superadmin) {
      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('role')
        .eq('user_id', user.id)
        .eq('workspace_id', club_id)
        .eq('workspace_type', 'club')
        .maybeSingle()

      const roleOk = ROLES_WITH_EDIT.includes(membership?.role ?? '')

      if (!roleOk) {
        const { data: staff } = await supabase
          .from('squad_staff')
          .select('can_edit_roster, squads!inner(club_id)')
          .eq('user_id', user.id)
          .eq('can_edit_roster', true)
          .eq('squads.club_id', club_id)
          .limit(1)
          .maybeSingle()

        if (!staff) {
          return NextResponse.json({ error: 'Sin permiso para editar el plantel.' }, { status: 403 })
        }
      }
    }

    const email = body.email?.trim().toLowerCase() || null

    const trainerProfileErr = await ensureTrainerProfile(supabase, user)
    if (trainerProfileErr) {
      console.error('[club/players] ensure trainer profile:', trainerProfileErr)
      return NextResponse.json({ error: trainerProfileErr.message }, { status: 500 })
    }

    // ── Vincular con clients (jugador = cliente) ─────────────────────────
    let clientId: string | null = null
    const clientInsert: Record<string, unknown> = {
      name:                   full_name.trim(),
      email,
      trainer_id:             user.id,
      whatsapp:               body.whatsapp?.trim() || null,
      training_days_per_week:  body.training_days_per_week ?? null,
      training_days:           body.training_days_per_week != null ? String(body.training_days_per_week) : null,
      notes:                  body.notes?.trim() || null,
    }
    if (body.health_data && typeof body.health_data === 'object') {
      clientInsert.health_data = body.health_data
    }

    const { data: newClientRows, error: clientErr } = await insertClientAdaptive(supabase, clientInsert)
    const newClient = Array.isArray(newClientRows) ? newClientRows[0] : null
    if (clientErr || !newClient || typeof newClient !== 'object' || !('id' in newClient)) {
      return NextResponse.json({ error: clientErr?.message ?? 'No se pudo crear el perfil del alumno.' }, { status: 500 })
    }
    clientId = String((newClient as { id: unknown }).id)

    const { data: player, error: insertErr } = await insertPlayerAdaptive(supabase, {
      club_id,
      full_name:               full_name.trim(),
      email,
      whatsapp:                body.whatsapp?.trim() || null,
      training_days_per_week:  body.training_days_per_week ?? null,
      goal:                    body.goal?.trim() || null,
      notes:                   body.notes?.trim() || null,
      identification_number:   body.identification_number?.trim() || null,
      document_type:           body.document_type?.trim() || null,
      document_number:         body.document_number?.trim() || null,
      jersey_number:           body.jersey_number ?? null,
      playing_position:        body.playing_position?.trim() || null,
      current_squad_id,
      player_status:           body.player_status    ?? 'disponible',
      federation_status:       body.federation_status ?? 'sin_ficha',
      client_id:               clientId,
    })

    if (insertErr) {
      if (clientId) {
        await supabase.from('clients').delete().eq('id', clientId)
      }
      return NextResponse.json({ error: insertErr.message }, { status: 500 })
    }

    // ── Invitación al portal del atleta ───────────────────────────────────
    if (email && process.env.RESEND_API_KEY) {
      try {
        const { data: club } = await supabase
          .from('clubs').select('name, slug').eq('id', club_id).maybeSingle()

        const clubOrigin = process.env.NEXT_PUBLIC_CLUB_ORIGIN ?? 'https://club.getblox.io'
        const redirectTo = clubOrigin.includes('club.getblox.io')
          ? `${clubOrigin}/${club?.slug ?? ''}`
          : `${clubOrigin}/club/${club?.slug ?? ''}`

        // Crea cuenta (si no existe) y genera link de setup de contraseña
        const { data: linkData } = await supabase.auth.admin.generateLink({
          type: 'invite',
          email,
          options: { redirectTo },
        })

        const actionLink = linkData?.properties?.action_link

        if (actionLink) {
          const resend   = new Resend(process.env.RESEND_API_KEY)
          const clubName = esc(club?.name ?? 'tu club')
          const safeLink = esc(actionLink)
          const safeName = esc(full_name.trim())

          await resend.emails.send({
            from:    'Blox <noreply@getblox.io>',
            to:      [email],
            subject: `${full_name.trim()}, fuiste agregado al plantel de ${club?.name ?? 'tu club'} · BLOX`,
            html: `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f0f9f4;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9f4;padding:40px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #c8ecd8;">
      <tr><td style="background:#0c1e14;padding:28px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">BLOX · Portal del Atleta</p>
        <p style="margin:10px 0 0;color:#ffffff;font-size:22px;font-weight:800;line-height:1.3;">Bienvenido al plantel</p>
      </td></tr>
      <tr><td style="padding:32px 40px;">
        <p style="margin:0 0 6px;color:#302f2b;font-size:16px;line-height:1.6;">
          Hola <strong>${safeName}</strong>,
        </p>
        <p style="margin:0 0 16px;color:#5e5d5c;font-size:14px;line-height:1.6;">
          Te agregaron al plantel de <strong>${clubName}</strong> en BLOX. Creá tu contraseña para acceder al portal del atleta y ver toda tu información.
        </p>
        <table cellpadding="0" cellspacing="0">
          <tr><td style="background:#2a6b4a;border-radius:12px;">
            <a href="${safeLink}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Crear mi contraseña &rarr;</a>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;color:#9ca3af;font-size:12px;">Si el botón no funciona, copiá este link en tu navegador.</p>
      </td></tr>
      <tr><td style="padding:16px 40px 24px;border-top:1px solid #f0f9f4;">
        <p style="margin:0;color:#9ca3af;font-size:12px;">Recibiste este mensaje porque fuiste agregado al plantel de ${clubName} en BLOX.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
          })
        }
      } catch (emailErr) {
        // El jugador fue creado; solo falló el email. No romper el response.
        console.error('[club/players] invite email error:', emailErr)
      }
    }

    return NextResponse.json({ ok: true, player })
  } catch (err) {
    console.error('[club/players POST]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const playerId = req.nextUrl.searchParams.get('player_id')
    if (!playerId) return NextResponse.json({ error: 'player_id requerido' }, { status: 400 })

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: player } = await supabase
      .from('players')
      .select('id, club_id')
      .eq('id', playerId)
      .maybeSingle()

    if (!player) return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

    if (!trainer?.is_superadmin) {
      const ROLES_WITH_EDIT = ['head_coach', 'club_admin']

      const { data: membership } = await supabase
        .from('workspace_memberships')
        .select('role')
        .eq('user_id', user.id)
        .eq('workspace_type', 'club')
        .eq('workspace_id', player.club_id)
        .maybeSingle()

      const roleOk = ROLES_WITH_EDIT.includes(membership?.role ?? '')

      if (!roleOk) {
        const { data: staff } = await supabase
          .from('squad_staff')
          .select('can_edit_roster, squads!inner(club_id)')
          .eq('user_id', user.id)
          .eq('can_edit_roster', true)
          .eq('squads.club_id', player.club_id)
          .limit(1)
          .maybeSingle()

        if (staff) {
          const { error: delErr } = await supabase.from('players').delete().eq('id', playerId)
          if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 })
          return NextResponse.json({ ok: true })
        }

        return NextResponse.json({ error: 'Sin permiso para eliminar jugadores' }, { status: 403 })
      }
    }

    const { error: delErr } = await supabase.from('players').delete().eq('id', playerId)
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[club/players DELETE]', err)
    return NextResponse.json({ error: 'Error interno.' }, { status: 500 })
  }
}
