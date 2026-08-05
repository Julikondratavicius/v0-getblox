/**
 * POST /api/club/invitations
 *
 * Crea una invitación de staff para un club y envía el email via Resend.
 * Solo superadmin. Si el usuario ya tiene cuenta en Supabase Auth, se le
 * manda un magic link con Resend. Si es nuevo, se usa inviteUserByEmail
 * para que cree su cuenta al mismo tiempo que acepta.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { randomBytes } from 'crypto'

// Permisos por defecto para cada rol (alineado con la tabla del spec)
const ROLE_DEFAULTS: Record<string, Record<string, boolean>> = {
  head_coach:      { can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: false, can_create_travel_events: true,  can_create_institutional_events: true  },
  assistant_coach: { can_view_tactical: true,  can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  strength_coach:  { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: true,  can_create_travel_events: false, can_create_institutional_events: false },
  physio:          { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  nutritionist:    { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  doctor:          { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  club_admin:      { can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: true,  can_create_travel_events: true,  can_create_institutional_events: true  },
}

const ROLE_LABELS: Record<string, string> = {
  head_coach:      'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach:  'Preparador Físico',
  physio:          'Kinesiólogo',
  nutritionist:    'Nutricionista',
  doctor:          'Médico',
  club_admin:      'Admin del Club',
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Service role para operaciones directas en tablas (bypasa RLS)
function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

// Cliente con JWT del usuario: los RPCs que usan auth.uid() necesitan este contexto.
// El service role NO propaga auth.uid(), por eso update_club_staff/revoke_club_staff
// siempre devolvían access_denied cuando se llamaban desde el route handler.
function getUserClient(userToken: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${userToken}` } },
    },
  )
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()

    // ── Auth: solo superadmin ─────────────────────────────────────────────
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin, name').eq('id', user.id).maybeSingle()
    if (!trainer?.is_superadmin) return NextResponse.json({ error: 'No disponible' }, { status: 403 })

    // ── Body ──────────────────────────────────────────────────────────────
    const body = await req.json() as {
      club_id:     string
      first_name:  string
      last_name:   string
      email:       string
      role:        string
      permissions?: Record<string, boolean>
    }

    const firstName = body.first_name?.trim()
    const lastName = body.last_name?.trim()
    const email = body.email?.trim().toLowerCase()
    const role = body.role
    const clubId = body.club_id

    if (!firstName || !lastName || !email || !role || !clubId) {
      return NextResponse.json({ error: 'Completá nombre, apellido, email y rol.' }, { status: 400 })
    }
    if (firstName.length > 80 || lastName.length > 80) {
      return NextResponse.json({ error: 'El nombre y el apellido deben tener menos de 80 caracteres.' }, { status: 400 })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Ingresá un email válido.' }, { status: 400 })
    }
    if (!ROLE_DEFAULTS[role]) {
      return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
    }

    // Verificar que el club existe
    const { data: club } = await supabase
      .from('clubs').select('id, name, slug').eq('id', clubId).maybeSingle()
    if (!club) return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 })

    // Permisos: defaults del rol + overrides opcionales del body
    const perms = { ...ROLE_DEFAULTS[role], ...(body.permissions ?? {}), can_view_medical: false }

    // ── Upsert invitación ─────────────────────────────────────────────────
    const inviteToken = randomBytes(32).toString('hex')

    const { error: upsertErr } = await supabase
      .from('club_invitations')
      .upsert(
        {
          club_id: clubId,
          first_name: firstName,
          last_name: lastName,
          email,
          role,
          ...perms,
          token:      inviteToken,
          status:     'pending',
          invited_by: user.id,
        },
        { onConflict: 'club_id,email' },
      )

    if (upsertErr) return NextResponse.json({ error: upsertErr.message }, { status: 500 })

    // ── Link de aceptación — siempre usa getblox.io como base ──────────
    // NUNCA usar NEXT_PUBLIC_APP_URL acá porque apunta a coach.getblox.io.
    // El club panel vive en getblox.io/club/* (y en club.getblox.io una vez
    // que se configure DNS + Vercel). Ajustar con NEXT_PUBLIC_CLUB_ORIGIN
    // cuando el subdominio esté activo.
    // club.getblox.io → /unirse (sin /club/ porque el middleware lo agrega)
    // getblox.io/club/unirse sería el fallback si el subdominio no está activo
    const clubOrigin = process.env.NEXT_PUBLIC_CLUB_ORIGIN ?? 'https://club.getblox.io'
    const acceptUrl  = clubOrigin.includes('club.getblox.io')
      ? `${clubOrigin}/unirse?token=${inviteToken}`
      : `${clubOrigin}/club/unirse?token=${inviteToken}`

    // ── Email via Resend ──────────────────────────────────────────────────
    if (process.env.RESEND_API_KEY) {
      const resend      = new Resend(process.env.RESEND_API_KEY)
      const clubName    = esc(club.name)
      const roleLabel   = esc(ROLE_LABELS[role] ?? role)
      const inviterName = esc(trainer.name?.trim() || 'El equipo de BLOX')
      const inviteeName = esc(firstName)
      const safeLink    = esc(acceptUrl)

      await resend.emails.send({
        from:    'Blox <noreply@getblox.io>',
        to:      [email],
        subject: `${inviterName} te invitó al cuerpo técnico de ${club.name} · BLOX`,
        html: `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f0f9f4;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f9f4;padding:40px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #c8ecd8;">
      <tr><td style="background:#0c1e14;padding:28px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">BLOX · Panel de Club</p>
        <p style="margin:10px 0 0;color:#ffffff;font-size:22px;font-weight:800;line-height:1.3;">Invitación al cuerpo técnico</p>
      </td></tr>
      <tr><td style="padding:32px 40px;">
        <p style="margin:0 0 12px;color:#302f2b;font-size:16px;line-height:1.6;">
          Hola <strong>${inviteeName}</strong>,
        </p>
        <p style="margin:0 0 6px;color:#302f2b;font-size:16px;line-height:1.6;">
          <strong>${inviterName}</strong> te invitó como <strong>${roleLabel}</strong> de <strong>${clubName}</strong> en BLOX.
        </p>
        <p style="margin:0 0 28px;color:#5e5d5c;font-size:14px;line-height:1.6;">
          Hacé clic en el botón para ver los detalles y unirte al equipo.
        </p>
        <table cellpadding="0" cellspacing="0">
          <tr><td style="background:#2a6b4a;border-radius:12px;">
            <a href="${safeLink}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Unirme al equipo &rarr;</a>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:16px 40px 24px;border-top:1px solid #f0f9f4;">
        <p style="margin:0;color:#9ca3af;font-size:12px;">Recibiste este mensaje porque ${inviterName} te agregó al panel de ${clubName} en BLOX. Si no lo conocés, ignorá este email.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[club/invitations POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}

export async function PATCH(req: NextRequest) {
  try {
    const supabase = getAdmin()

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
    if (!trainer?.is_superadmin) return NextResponse.json({ error: 'No disponible' }, { status: 403 })

    const body = await req.json() as {
      invitation_id: string
      role: string
      permissions: Record<string, boolean>
    }

    if (!body.invitation_id || !body.role) {
      return NextResponse.json({ error: 'Faltan datos' }, { status: 400 })
    }

    const userClient = getUserClient(token)
    const { data, error } = await userClient.rpc('update_club_staff', {
      p_invitation_id:                   body.invitation_id,
      p_role:                            body.role,
      p_can_view_medical:                false,
      p_can_view_tactical:               body.permissions.can_view_tactical               ?? false,
      p_can_edit_roster:                 body.permissions.can_edit_roster                 ?? false,
      p_can_invite_staff:                body.permissions.can_invite_staff                ?? false,
      p_can_create_match_events:         body.permissions.can_create_match_events         ?? false,
      p_can_create_training_events:      body.permissions.can_create_training_events      ?? false,
      p_can_create_gym_events:           body.permissions.can_create_gym_events           ?? false,
      p_can_create_travel_events:        body.permissions.can_create_travel_events        ?? false,
      p_can_create_institutional_events: body.permissions.can_create_institutional_events ?? false,
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const result = data as { ok: boolean; reason?: string }
    if (!result.ok) return NextResponse.json({ error: result.reason ?? 'error' }, { status: 400 })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[club/invitations PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = getAdmin()

    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
    if (!trainer?.is_superadmin) return NextResponse.json({ error: 'No disponible' }, { status: 403 })

    const body = await req.json() as { invitation_id: string }
    if (!body.invitation_id) return NextResponse.json({ error: 'Falta invitation_id' }, { status: 400 })

    const userClient = getUserClient(token)
    const { data, error } = await userClient.rpc('revoke_club_staff', {
      p_invitation_id: body.invitation_id,
    })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    const result = data as { ok: boolean; reason?: string }
    if (!result.ok) return NextResponse.json({ error: result.reason ?? 'error' }, { status: 400 })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[club/invitations DELETE]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
