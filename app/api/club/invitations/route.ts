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
  head_coach:      { can_view_medical: true,  can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: false, can_create_travel_events: true,  can_create_institutional_events: true  },
  assistant_coach: { can_view_medical: false, can_view_tactical: true,  can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  strength_coach:  { can_view_medical: false, can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: true,  can_create_travel_events: false, can_create_institutional_events: false },
  physio:          { can_view_medical: true,  can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  nutritionist:    { can_view_medical: false, can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  doctor:          { can_view_medical: true,  can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  club_admin:      { can_view_medical: true,  can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: true,  can_create_travel_events: true,  can_create_institutional_events: true  },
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

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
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
      email:       string
      role:        string
      permissions?: Record<string, boolean>
    }

    const email   = body.email?.trim().toLowerCase()
    const role    = body.role
    const clubId  = body.club_id

    if (!email || !role || !clubId) {
      return NextResponse.json({ error: 'Faltan datos: club_id, email, role' }, { status: 400 })
    }
    if (!ROLE_DEFAULTS[role]) {
      return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
    }

    // Verificar que el club existe
    const { data: club } = await supabase
      .from('clubs').select('id, name, slug').eq('id', clubId).maybeSingle()
    if (!club) return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 })

    // Permisos: defaults del rol + overrides opcionales del body
    const perms = { ...ROLE_DEFAULTS[role], ...(body.permissions ?? {}) }

    // ── Upsert invitación ─────────────────────────────────────────────────
    const inviteToken = randomBytes(32).toString('hex')

    const { error: upsertErr } = await supabase
      .from('club_invitations')
      .upsert(
        {
          club_id: clubId,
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

    // ── Generar link de accept ────────────────────────────────────────────
    const origin    = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
    const acceptUrl = `${origin}/club/unirse?token=${inviteToken}`  // → redirect final a /plantel

    // Intentar invite (crea usuario si no existe) → si ya existe, magic link
    const { data: inviteData, error: inviteErr } =
      await supabase.auth.admin.generateLink({
        type: 'invite',
        email,
        options: { redirectTo: acceptUrl, data: { club_invite_token: inviteToken } },
      })

    let actionLink = inviteData?.properties?.action_link ?? acceptUrl
    let isNew = !inviteErr

    if (inviteErr) {
      // Usuario ya existe → magic link
      isNew = false
      const { data: magicData } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email,
        options: { redirectTo: acceptUrl },
      })
      actionLink = magicData?.properties?.action_link ?? acceptUrl
    }

    // ── Email via Resend ──────────────────────────────────────────────────
    if (process.env.RESEND_API_KEY) {
      const resend    = new Resend(process.env.RESEND_API_KEY)
      const clubName  = esc(club.name)
      const roleLabel = esc(ROLE_LABELS[role] ?? role)
      const inviterName = esc(trainer.name?.trim() || 'El equipo de BLOX')
      const safeLink  = esc(actionLink)

      const ctaLabel  = isNew ? 'Crear cuenta y unirme →' : 'Unirme al equipo →'
      const bodyText  = isNew
        ? `Primero necesitás crear tu cuenta en BLOX. Solo te lleva un minuto.`
        : `Ya tenés cuenta en BLOX. Hacé clic para unirte directamente.`
      const expireNote = isNew
        ? `<p style="margin:12px 0 0;color:#9ca3af;font-size:12px;">Este link es válido por 24 horas.</p>`
        : ''

      await resend.emails.send({
        from:    'Blox <noreply@getblox.io>',
        to:      [email],
        subject: `Te invitaron como ${ROLE_LABELS[role] ?? role} de ${club.name} · BLOX`,
        html: `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;">
  <tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.07);">
      <tr><td style="background:linear-gradient(135deg,#1a3829,#2a6b4a);padding:32px 40px;">
        <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">BLOX · Panel de Club</p>
        <h1 style="margin:8px 0 0;color:#fff;font-size:24px;font-weight:700;line-height:1.3;">¡Te sumaron al cuerpo técnico! 🏉</h1>
      </td></tr>
      <tr><td style="padding:32px 40px;">
        <p style="margin:0 0 8px;color:#302f2b;font-size:16px;line-height:1.6;">
          <strong>${inviterName}</strong> te invitó como <strong>${roleLabel}</strong> de <strong>${clubName}</strong> en BLOX.
        </p>
        <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">${bodyText}</p>
        <table cellpadding="0" cellspacing="0" style="margin-bottom:8px;">
          <tr><td style="background:#2a6b4a;border-radius:12px;">
            <a href="${safeLink}" style="display:inline-block;padding:14px 32px;color:#fff;font-size:15px;font-weight:700;text-decoration:none;">${ctaLabel}</a>
          </td></tr>
        </table>
        ${expireNote}
      </td></tr>
      <tr><td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
        <p style="margin:0;color:#9ca3af;font-size:12px;">Recibiste este mensaje porque ${inviterName} te agregó al panel del club en BLOX. Si no lo conocés, ignorá este email.</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`,
      })
    }

    return NextResponse.json({ success: true, is_new_user: isNew })
  } catch (err) {
    console.error('[club/invitations POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 })
}
