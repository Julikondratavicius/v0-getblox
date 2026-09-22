/**
 * GET  /api/blox-admin/groups/[id]/collaborators  — lista colaboradores del grupo
 * POST /api/blox-admin/groups/[id]/collaborators  — invita un colaborador
 *
 * Feature superadmin-only por ahora.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'
import { randomUUID } from 'crypto'
import { athleteLinkOrigin } from '@/lib/brand'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function requireSuperadminOwner(supabase: any, req: NextRequest, groupId: string) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return { error: 'No autorizado', status: 401 as const }
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return { error: 'No autorizado', status: 401 as const }

  // Feature superadmin-only
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin, name').eq('id', user.id).maybeSingle()
  if (!trainer?.is_superadmin) return { error: 'No disponible', status: 403 as const }

  // El grupo debe ser del PF
  const { data: group } = await supabase
    .from('client_groups').select('id, name').eq('id', groupId).eq('trainer_id', user.id).maybeSingle()
  if (!group) return { error: 'Grupo no encontrado', status: 404 as const }

  return { userId: user.id as string, coachName: (trainer.name as string) || '', group }
}

// ── GET ─────────────────────────────────────────────────────────────────────
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = getAdminClient()
  const auth = await requireSuperadminOwner(supabase, req, id)
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })

  const { data, error } = await supabase
    .from('group_collaborators')
    .select('id, email, role, status, created_at, accepted_at')
    .eq('group_id', id)
    .neq('status', 'revoked')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ collaborators: data ?? [] })
}

// ── POST ────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = getAdminClient()
  const auth = await requireSuperadminOwner(supabase, req, id)
  if ('error' in auth) return NextResponse.json({ error: auth.error }, { status: auth.status })

  const body = await req.json() as { email?: string; role?: string }
  const email = body.email?.trim().toLowerCase()
  const role = body.role === 'commenter' ? 'commenter' : 'viewer'
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return NextResponse.json({ error: 'Email inválido' }, { status: 400 })
  }

  const inviteToken = randomUUID()

  // Upsert: si ya estaba invitado al grupo, refresca rol/token
  const { error: upErr } = await supabase
    .from('group_collaborators')
    .upsert(
      { group_id: id, email, role, status: 'invited', invited_by: auth.userId, invite_token: inviteToken },
      { onConflict: 'group_id,email' },
    )
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 })

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? athleteLinkOrigin()
  const acceptUrl = `${origin}/equipo/aceptar?token=${inviteToken}`

  // Invitar vía Supabase Auth (manda email con magic link → /equipo/aceptar)
  const { error: inviteError } = await supabase.auth.admin.inviteUserByEmail(email, {
    data: { collab_token: inviteToken },
    redirectTo: acceptUrl,
  })

  if (inviteError) {
    const exists = inviteError.message.toLowerCase().includes('already')
      || inviteError.code === 'email_exists'
    if (!exists) {
      console.error('[collaborators POST] invite error:', inviteError)
      return NextResponse.json({ error: inviteError.message }, { status: 500 })
    }

    // Usuario ya existe → vincular directo + email propio con el link
    await supabase.rpc('link_collaborator_by_email_and_token', { p_email: email, p_token: inviteToken })

    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY)
        await resend.emails.send({
          from: 'Blox <noreply@getblox.io>',
          to: [email],
          subject: `Te invitaron a colaborar en ${auth.group.name} · BLOX`,
          html: buildCollabEmail({ groupName: auth.group.name, coachName: auth.coachName, url: `${origin}/equipo` }),
        })
      } catch (e) { console.error('[collaborators POST] resend error:', e) }
    }
    return NextResponse.json({ success: true, already_exists: true })
  }

  return NextResponse.json({ success: true })
}

function buildCollabEmail({ groupName, coachName, url }: { groupName: string; coachName: string; url: string }): string {
  const f = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const who = coachName.trim() || 'Un entrenador'
  return `<!DOCTYPE html><html lang="es"><body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;"><tr><td align="center">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
      <tr><td style="background:#2a6b4a;padding:32px 40px;">
        <p style="margin:0;color:#a8d8bc;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Blox · Colaboración</p>
        <h1 style="margin:8px 0 0;color:#fff;font-size:23px;font-weight:700;line-height:1.3;">Te sumaron a un equipo 🤝</h1>
      </td></tr>
      <tr><td style="padding:32px 40px;">
        <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;"><strong>${f(who)}</strong> te invitó a colaborar en <strong>${f(groupName)}</strong>.</p>
        <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">Ya tenés cuenta en BLOX. Entrá para ver el equipo.</p>
        <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;"><tr><td style="background:#2a6b4a;border-radius:12px;">
          <a href="${f(url)}" style="display:inline-block;padding:14px 32px;color:#fff;font-size:15px;font-weight:700;text-decoration:none;">Entrar al equipo →</a>
        </td></tr></table>
      </td></tr>
    </table>
  </td></tr></table></body></html>`
}
