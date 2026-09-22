'use client'

/**
 * ClubsManager — Panel de superadmin para gestionar clubs deportivos.
 *
 * Features:
 *  - Listado de clubs con stats (staff, invitaciones, jugadores)
 *  - Crear nuevo club (nombre, slug, deporte)
 *  - Por cada club: expandir → ver invitaciones + invitar staff
 *  - Invitar staff: email + rol + permisos preconfigurados por rol (editables)
 */

import * as React from 'react'
import { IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconLoader2 as Loader2, IconPlus as Plus, IconSend as Send, IconCheck as Check, IconX as X, IconUsers as Users, IconShieldCheck as ShieldCheck, IconBuilding as Building2, IconCopy as Copy, IconChecks as CheckCheck, IconPencil as Pencil, IconTrash as Trash2, IconAlertTriangle as AlertTriangle, IconLayoutDashboard as LayoutDashboard, IconCalendarMonth as CalendarDays } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { clubPanelHref } from '@/lib/club/panel-href'
import { clubPanelUrl } from '@/lib/club/panel-href'

// ── Tipos ────────────────────────────────────────────────────────────────────

type Club = {
  id:         string
  name:       string
  slug:       string
  sport:      string[]
  created_at: string
}

type Invitation = {
  id:          string
  first_name:  string | null
  last_name:   string | null
  email:       string
  role:        string
  status:      string
  created_at:  string
  accepted_at: string | null
  can_view_tactical:              boolean
  can_edit_roster:                boolean
  can_invite_staff:               boolean
  can_create_match_events:        boolean
  can_create_training_events:     boolean
  can_create_gym_events:          boolean
  can_create_travel_events:       boolean
  can_create_institutional_events:boolean
}

type StaffRole =
  | 'head_coach' | 'assistant_coach' | 'strength_coach'
  | 'physio' | 'nutritionist' | 'doctor' | 'club_admin'

type Perms = {
  can_view_tactical:              boolean
  can_edit_roster:                boolean
  can_invite_staff:               boolean
  can_create_match_events:        boolean
  can_create_training_events:     boolean
  can_create_gym_events:          boolean
  can_create_travel_events:       boolean
  can_create_institutional_events:boolean
}

// ── Constantes ───────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<StaffRole, string> = {
  head_coach:      'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach:  'Preparador Físico',
  physio:          'Kinesiólogo',
  nutritionist:    'Nutricionista',
  doctor:          'Médico',
  club_admin:      'Admin del Club',
}

const PERM_LABELS: Record<keyof Perms, string> = {
  can_view_tactical:              'Ver plantillas tácticas',
  can_edit_roster:                'Editar plantel',
  can_invite_staff:               'Invitar staff',
  can_create_match_events:        'Crear partido',
  can_create_training_events:     'Crear entrenamiento',
  can_create_gym_events:          'Crear sesión gym',
  can_create_travel_events:       'Crear viaje',
  can_create_institutional_events:'Crear evento institucional',
}

const ROLE_DEFAULTS: Record<StaffRole, Perms> = {
  head_coach:      { can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: false, can_create_travel_events: true,  can_create_institutional_events: true  },
  assistant_coach: { can_view_tactical: true,  can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  strength_coach:  { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: true,  can_create_travel_events: false, can_create_institutional_events: false },
  physio:          { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  nutritionist:    { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  doctor:          { can_view_tactical: false, can_edit_roster: false, can_invite_staff: false, can_create_match_events: false, can_create_training_events: false, can_create_gym_events: false, can_create_travel_events: false, can_create_institutional_events: false },
  club_admin:      { can_view_tactical: true,  can_edit_roster: true,  can_invite_staff: true,  can_create_match_events: true,  can_create_training_events: true,  can_create_gym_events: true,  can_create_travel_events: true,  can_create_institutional_events: true  },
}

const STATUS_BADGE: Record<string, { label: string; color: string; bg: string }> = {
  pending:  { label: 'Pendiente', color: '#92400e', bg: '#fef3c7' },
  accepted: { label: 'Aceptada',  color: '#166534', bg: '#dcfce7' },
  revoked:  { label: 'Revocada',  color: '#9ca3af', bg: '#f3f4f6' },
}

const SPORTS = ['Rugby', 'Fútbol', 'Hockey', 'Básquet', 'Vóley', 'Natación', 'Atletismo', 'Otro']

// ── Helpers ──────────────────────────────────────────────────────────────────

function slugify(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 30)
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ── Manager principal ────────────────────────────────────────────────────────

export function ClubsManager() {
  const [supabase] = React.useState(() => createBrowserSupabase())
  const [clubs, setClubs]         = React.useState<Club[] | null>(null)
  const [showCreate, setShowCreate] = React.useState(false)
  const [expanded, setExpanded]   = React.useState<string | null>(null)

  async function load() {
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token ?? ''
    const res  = await fetch('/api/blox-admin/clubs', {
      headers: { Authorization: `Bearer ${token}` },
    })
    const json = await res.json() as { clubs?: Club[]; error?: string }
    setClubs(json.clubs ?? [])
  }

  React.useEffect(() => { void load() }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  if (clubs === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="size-7 animate-spin text-[#2a6b4a]" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-black text-[#0A0A0A]">Clubs deportivos</h1>
          <p className="mt-0.5 text-[13px] text-[#525252]">{clubs.length} {clubs.length === 1 ? 'club' : 'clubs'} registrados</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)] transition-colors"
        >
          <Plus className="size-4" />
          Nuevo club
        </button>
      </div>

      {showCreate && (
        <CreateClubForm
          supabase={supabase}
          onClose={() => setShowCreate(false)}
          onCreated={() => { void load(); setShowCreate(false) }}
        />
      )}

      {clubs.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#c8ecd8] bg-[#f0f9f4] py-14 text-center">
          <Building2 className="mx-auto mb-3 size-9 text-[#c8ecd8]" strokeWidth={1.5} />
          <p className="font-bold text-[#2a6b4a]">Todavía no hay clubs</p>
          <p className="mt-1 text-[13px] text-[#4b7a60]">Creá el primero con el botón de arriba.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {clubs.map((club) => (
            <ClubRow
              key={club.id}
              club={club}
              supabase={supabase}
              isExpanded={expanded === club.id}
              onToggle={() => setExpanded(expanded === club.id ? null : club.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Fila de club expandible ──────────────────────────────────────────────────

function ClubRow({
  club, supabase, isExpanded, onToggle,
}: {
  club: Club
  supabase: ReturnType<typeof createBrowserSupabase>
  isExpanded: boolean
  onToggle: () => void
}) {
  const [invitations, setInvitations] = React.useState<Invitation[] | null>(null)
  const [invErr, setInvErr]           = React.useState<string | null>(null)
  const [showInvite, setShowInvite]   = React.useState(false)
  const [editingInv, setEditingInv]   = React.useState<Invitation | null>(null)

  async function loadInvitations() {
    setInvErr(null)
    const { data, error } = await supabase.rpc('get_club_invitations', { p_club_id: club.id })
    if (error) {
      console.error('[get_club_invitations]', error.code, error.message, error.hint, error.details)
      setInvErr(`Error ${error.code}: ${error.message}`)
      setInvitations([])
      return
    }
    setInvitations(((data as Invitation[] | null) ?? []).filter((invitation) => invitation.status !== 'revoked'))
  }

  React.useEffect(() => {
    if (isExpanded) void loadInvitations()
  }, [isExpanded]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
      {/* Header */}
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-[#FAFAFA] transition-colors"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
          <Building2 className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-black text-[#0A0A0A]">{club.name}</p>
          <p className="mt-0.5 text-[12px] text-[#525252]">
            /{club.slug} · {club.sport?.join(', ') ?? '—'} · creado {fmtDate(club.created_at)}
          </p>
        </div>
        {isExpanded
          ? <ChevronUp className="size-4 shrink-0 text-[#737373]" />
          : <ChevronDown className="size-4 shrink-0 text-[#737373]" />}
      </button>

      {/* Entrar al panel del club — siempre visible, sin tener que desplegar. */}
      <div className="border-t border-[#f5f4f0] px-5 py-3">
        <ClubPanelLinks slug={club.slug} />
      </div>

      {/* Expanded */}
      {isExpanded && (
        <div className="border-t border-[#f5f4f0] px-5 pb-5 pt-4">

          {/* Invitaciones existentes */}
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#737373]">Staff invitado</p>
              <button
                onClick={() => setShowInvite(!showInvite)}
                className="flex items-center gap-1.5 rounded-lg bg-[#f0f9f4] px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a] hover:bg-[#e8f5ee] transition-colors"
              >
                <Plus className="size-3.5" />
                Invitar
              </button>
            </div>

            {invErr ? (
              <div className="rounded-xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 text-[12px] text-[#991b1b]">
                {invErr}
              </div>
            ) : invitations === null ? (
              <div className="py-4 text-center"><Loader2 className="mx-auto size-4 animate-spin text-[#737373]" /></div>
            ) : invitations.length === 0 && !showInvite ? (
              <div className="rounded-xl border border-dashed border-[#e5e7eb] bg-[#FAFAFA] py-6 text-center">
                <Users className="mx-auto mb-2 size-6 text-[#737373]" strokeWidth={1.5} />
                <p className="text-[12px] text-[#737373]">Todavía no se invitó a nadie.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {invitations.map((inv) => (
                  <InvitationRow
                    key={inv.id}
                    inv={inv}
                    onEdit={() => setEditingInv(inv)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Form de invitar */}
          {showInvite && (
            <InviteStaffForm
              clubId={club.id}
              clubName={club.name}
              supabase={supabase}
              onClose={() => setShowInvite(false)}
              onSent={() => { setShowInvite(false); void loadInvitations() }}
            />
          )}
        </div>
      )}

      {/* Modal de editar staff */}
      {editingInv && (
        <EditStaffModal
          inv={editingInv}
          supabase={supabase}
          onClose={() => setEditingInv(null)}
          onSaved={() => { setEditingInv(null); void loadInvitations() }}
        />
      )}
    </div>
  )
}

// ── Entrada al panel del club ────────────────────────────────────────────────

/**
 * El superadmin necesita poder ENTRAR al panel de cada club, no solo copiar su
 * URL: el calendario, las convocatorias y el plantel viven ahí adentro. Los links
 * salen de clubPanelHref, que resuelve el subdominio en prod y la ruta en local.
 */
function ClubPanelLinks({ slug }: { slug: string }) {
  const url = clubPanelUrl(slug, 'plantel')
  const [copied, setCopied] = React.useState(false)

  function copy() {
    void navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const sections: { key: string; label: string; icon: typeof Building2 }[] = [
    { key: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
    { key: 'plantel',    label: 'Plantel',    icon: Users },
    { key: 'calendario', label: 'Calendario', icon: CalendarDays },
  ]

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        {sections.map(({ key, label, icon: Icon }) => (
          <a
            key={key}
            href={clubPanelHref(slug, key)}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#c8ecd8] bg-[#f0f9f4] px-3 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#e8f5ee]"
          >
            <Icon className="size-3.5 shrink-0" />
            {label}
          </a>
        ))}
      </div>
      <button
        onClick={copy}
        title="Copiar link del panel"
        className="flex w-full items-center gap-2 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-2 text-left text-[11px] font-mono text-[#525252] transition-colors hover:bg-[#f0efea]"
      >
        {copied ? <CheckCheck className="size-3.5 shrink-0 text-[#2a6b4a]" /> : <Copy className="size-3.5 shrink-0 text-[#737373]" />}
        <span className="flex-1 truncate">{url}</span>
      </button>
    </div>
  )
}

// ── Fila de invitación ────────────────────────────────────────────────────────

function InvitationRow({ inv, onEdit }: { inv: Invitation; onEdit: () => void }) {
  const cfg = STATUS_BADGE[inv.status] ?? STATUS_BADGE.pending
  const fullName = [inv.first_name, inv.last_name].filter(Boolean).join(' ')
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-[#0A0A0A]">{fullName || inv.email}</p>
        {fullName && <p className="truncate text-[11px] text-[#525252]">{inv.email}</p>}
        <p className="text-[11px] text-[#525252]">
          {ROLE_LABELS[inv.role as StaffRole] ?? inv.role} · {fmtDate(inv.created_at)}
          {inv.accepted_at ? ` · aceptada ${fmtDate(inv.accepted_at)}` : ''}
        </p>
      </div>
      <span
        className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
        style={{ color: cfg.color, background: cfg.bg }}
      >
        {cfg.label}
      </span>
      <button
        onClick={onEdit}
        title="Editar o eliminar"
        className="shrink-0 rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-[#f0f9f4] hover:text-[#2a6b4a]"
      >
        <Pencil className="size-3.5" />
      </button>
    </div>
  )
}

// ── Modal: editar staff ───────────────────────────────────────────────────────

function EditStaffModal({
  inv, supabase, onClose, onSaved,
}: {
  inv: Invitation
  supabase: ReturnType<typeof createBrowserSupabase>
  onClose: () => void
  onSaved: () => void
}) {
  const [role, setRole]     = React.useState<StaffRole>(inv.role as StaffRole)
  const [perms, setPerms]   = React.useState<Perms>({
    can_view_tactical:              inv.can_view_tactical,
    can_edit_roster:                inv.can_edit_roster,
    can_invite_staff:               inv.can_invite_staff,
    can_create_match_events:        inv.can_create_match_events,
    can_create_training_events:     inv.can_create_training_events,
    can_create_gym_events:          inv.can_create_gym_events,
    can_create_travel_events:       inv.can_create_travel_events,
    can_create_institutional_events:inv.can_create_institutional_events,
  })
  const [status, setStatus]   = React.useState<'idle' | 'saving' | 'revoking' | 'done'>('idle')
  const [confirmRevoke, setConfirmRevoke] = React.useState(false)
  const [err, setErr]         = React.useState('')

  function handleRoleChange(r: StaffRole) {
    setRole(r)
    setPerms(ROLE_DEFAULTS[r])
  }

  function togglePerm(key: keyof Perms) {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  async function handleSave() {
    setStatus('saving')
    setErr('')
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token ?? ''

    const res = await fetch('/api/club/invitations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ invitation_id: inv.id, role, permissions: perms }),
    })
    const json = (await res.json()) as { success?: boolean; error?: string }
    if (!res.ok || !json.success) {
      setErr(json.error ?? 'Error al guardar.')
      setStatus('idle')
      return
    }
    onSaved()
  }

  async function handleRevoke() {
    setStatus('revoking')
    setErr('')
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token ?? ''

    const res = await fetch('/api/club/invitations', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ invitation_id: inv.id }),
    })
    const json = (await res.json()) as { success?: boolean; error?: string }
    if (!res.ok || !json.success) {
      setErr(json.error ?? 'Error al revocar.')
      setStatus('idle')
      setConfirmRevoke(false)
      return
    }
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.45)' }}>
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-[#E5E5E5] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f5f4f0] px-5 py-4">
          <div>
            <p className="text-[15px] font-black text-[#0A0A0A]">Editar miembro del staff</p>
            <p className="text-[12px] text-[#525252]">{inv.email}</p>
          </div>
          <button onClick={onClose} className="text-[#737373] hover:text-[#525252]">
            <X className="size-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          {/* Rol */}
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Rol</label>
          <select
            value={role}
            onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
            className="mb-4 w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] focus:border-[#2a6b4a] focus:outline-none"
          >
            {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </select>

          {/* Permisos */}
          <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Permisos</label>
          <div className="mb-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {(Object.keys(PERM_LABELS) as (keyof Perms)[]).map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-[12px] text-[#0A0A0A] hover:bg-[#f0f9f4] transition-colors"
              >
                <input
                  type="checkbox"
                  checked={perms[key]}
                  onChange={() => togglePerm(key)}
                  className="accent-[#2a6b4a]"
                />
                <span>{PERM_LABELS[key]}</span>
              </label>
            ))}
          </div>

          {err && <p className="mb-3 rounded-lg bg-[#fee2e2] px-3 py-2 text-[12px] text-[#991b1b]">{err}</p>}

          {/* Confirmar revocación */}
          {confirmRevoke && (
            <div className="mb-4 rounded-xl border border-[#fecaca] bg-[#fff5f5] p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#dc2626]" />
                <div>
                  <p className="text-[12px] font-bold text-[#991b1b]">
                    {inv.status === 'accepted'
                      ? '¿Eliminar a este miembro del club? Se le quitará el acceso.'
                      : '¿Revocar esta invitación? El link dejará de funcionar.'}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={handleRevoke}
                      disabled={status === 'revoking'}
                      className="rounded-lg bg-[#dc2626] px-3 py-1.5 text-[12px] font-bold text-white disabled:opacity-60 hover:bg-[#b91c1c]"
                    >
                      {status === 'revoking' ? 'Eliminando…' : 'Sí, eliminar'}
                    </button>
                    <button
                      onClick={() => setConfirmRevoke(false)}
                      className="rounded-lg border border-[#E5E5E5] px-3 py-1.5 text-[12px] font-semibold text-[#525252] hover:bg-[#FAFAFA]"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2 border-t border-[#f5f4f0] px-5 py-4">
          <button
            onClick={() => setConfirmRevoke(true)}
            disabled={status !== 'idle' || confirmRevoke}
            className="flex items-center gap-1.5 rounded-xl border border-[#fecaca] bg-white px-3 py-2.5 text-[12px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fff5f5] disabled:opacity-50"
          >
            <Trash2 className="size-3.5" />
            {inv.status === 'accepted' ? 'Eliminar del club' : 'Revocar invitación'}
          </button>
          <div className="flex-1" />
          <button
            onClick={onClose}
            className="rounded-xl border border-[#E5E5E5] px-4 py-2.5 text-[13px] font-semibold text-[#525252] hover:bg-[#FAFAFA]"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={status === 'saving'}
            className="flex items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)] disabled:opacity-60"
          >
            {status === 'saving' ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Guardar cambios
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Form: invitar staff ───────────────────────────────────────────────────────

function InviteStaffForm({
  clubId, clubName, supabase, onClose, onSent,
}: {
  clubId: string
  clubName: string
  supabase: ReturnType<typeof createBrowserSupabase>
  onClose: () => void
  onSent: () => void
}) {
  const [firstName, setFirstName] = React.useState('')
  const [lastName, setLastName] = React.useState('')
  const [email, setEmail]   = React.useState('')
  const [role, setRole]     = React.useState<StaffRole>('assistant_coach')
  const [perms, setPerms]   = React.useState<Perms>(ROLE_DEFAULTS.assistant_coach)
  const [status, setStatus] = React.useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errMsg, setErrMsg] = React.useState('')

  function handleRoleChange(r: StaffRole) {
    setRole(r)
    setPerms(ROLE_DEFAULTS[r])
  }

  function togglePerm(key: keyof Perms) {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  async function handleSend() {
    const trimmedFirstName = firstName.trim()
    const trimmedLastName = lastName.trim()
    const trimmed = email.trim().toLowerCase()
    if (!trimmedFirstName) { setErrMsg('El nombre es obligatorio.'); return }
    if (!trimmedLastName) { setErrMsg('El apellido es obligatorio.'); return }
    if (!trimmed || !trimmed.includes('@')) { setErrMsg('Email inválido.'); return }
    setStatus('sending')
    setErrMsg('')

    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token ?? ''

    const res = await fetch('/api/club/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        club_id: clubId,
        first_name: trimmedFirstName,
        last_name: trimmedLastName,
        email: trimmed,
        role,
        permissions: perms,
      }),
    })
    const json = (await res.json()) as { success?: boolean; error?: string }

    if (!res.ok || !json.success) {
      setErrMsg(json.error ?? 'Error al enviar.')
      setStatus('error')
      return
    }

    setStatus('sent')
    setTimeout(() => { onSent() }, 900)
  }

  if (status === 'sent') {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#c8ecd8] bg-[#f0f9f4] px-4 py-3">
        <Check className="size-4 text-[#2a6b4a]" />
        <p className="text-[13px] font-semibold text-[#2a6b4a]">Invitación enviada a {email}</p>
      </div>
    )
  }

  return (
    <div className="mt-4 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[13px] font-black text-[#0A0A0A]">Invitar al cuerpo técnico</p>
          <p className="text-[11px] text-[#525252]">{clubName}</p>
        </div>
        <button onClick={onClose} className="text-[#737373] hover:text-[#525252]"><X className="size-4" /></button>
      </div>

      {/* Datos personales */}
      <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Nombre</label>
          <input
            type="text"
            autoComplete="given-name"
            placeholder="Martina"
            value={firstName}
            onChange={(e) => { setFirstName(e.target.value); setErrMsg('') }}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Apellido</label>
          <input
            type="text"
            autoComplete="family-name"
            placeholder="Pereyra"
            value={lastName}
            onChange={(e) => { setLastName(e.target.value); setErrMsg('') }}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
      </div>

      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Email</label>
      <input
        type="email"
        autoComplete="email"
        placeholder="staff@clubejemplo.com"
        value={email}
        onChange={(e) => { setEmail(e.target.value); setErrMsg('') }}
        className="mb-3 w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
      />

      {/* Rol */}
      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Rol</label>
      <select
        value={role}
        onChange={(e) => handleRoleChange(e.target.value as StaffRole)}
        className="mb-4 w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] focus:border-[#2a6b4a] focus:outline-none"
      >
        {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => (
          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
        ))}
      </select>

      {/* Permisos */}
      <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#737373]">Permisos</label>
      <div className="mb-4 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {(Object.keys(PERM_LABELS) as (keyof Perms)[]).map((key) => (
          <label
            key={key}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-[12px] text-[#0A0A0A] hover:bg-[#f0f9f4] transition-colors"
          >
            <input
              type="checkbox"
              checked={perms[key]}
              onChange={() => togglePerm(key)}
              className="accent-[#2a6b4a]"
            />
            <span>{PERM_LABELS[key]}</span>
          </label>
        ))}
      </div>

      {errMsg && <p className="mb-3 rounded-lg bg-[#fee2e2] px-3 py-2 text-[12px] text-[#991b1b]">{errMsg}</p>}

      <button
        onClick={handleSend}
        disabled={status === 'sending'}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)] transition-colors disabled:opacity-60"
      >
        {status === 'sending' ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        {status === 'sending' ? 'Enviando…' : 'Enviar invitación'}
      </button>
    </div>
  )
}

// ── Form: crear club ──────────────────────────────────────────────────────────

function CreateClubForm({
  supabase, onClose, onCreated,
}: {
  supabase: ReturnType<typeof createBrowserSupabase>
  onClose: () => void
  onCreated: () => void
}) {
  const [name, setName]     = React.useState('')
  const [slug, setSlug]     = React.useState('')
  const [sport, setSport]   = React.useState('Rugby')
  const [saving, setSaving] = React.useState(false)
  const [err, setErr]       = React.useState('')

  function handleNameChange(v: string) {
    setName(v)
    setSlug(slugify(v))
  }

  async function handleCreate() {
    const n = name.trim()
    const s = slug.trim()
    if (!n) { setErr('El nombre del club es obligatorio.'); return }
    if (!s) { setErr('El slug es obligatorio.'); return }
    if (!/^[a-z0-9]+$/.test(s)) { setErr('El slug solo puede contener letras minúsculas y números, sin espacios.'); return }

    setSaving(true)
    setErr('')

    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token ?? ''
    const res  = await fetch('/api/blox-admin/clubs', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body:    JSON.stringify({ name: n, slug: s, sport: [sport] }),
    })
    const json = await res.json() as { club?: Club; error?: string }

    if (!res.ok || !json.club) {
      setErr(res.status === 409 ? 'Ese slug ya está en uso. Elegí otro.' : (json.error ?? 'Error al crear el club.'))
      setSaving(false)
      return
    }

    onCreated()
  }

  return (
    <div className="mb-4 rounded-lg border border-[#c8ecd8] bg-[#f0f9f4] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
          <p className="text-[14px] font-black text-[#0A0A0A]">Nuevo club deportivo</p>
        </div>
        <button onClick={onClose} className="text-[#737373] hover:text-[#525252]"><X className="size-4" /></button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Nombre del club</label>
          <input
            type="text"
            placeholder="Los Caranchos"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] placeholder:text-[#737373] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Slug (URL)</label>
          <div className="flex items-center overflow-hidden rounded-xl border border-[#E5E5E5] bg-white focus-within:border-[#2a6b4a]">
            <span className="border-r border-[#E5E5E5] bg-[#f5f4f0] px-3 py-2.5 text-[12px] text-[#737373]">/club/</span>
            <input
              type="text"
              placeholder="loscaranchos"
              value={slug}
              onChange={(e) => setSlug(slugify(e.target.value))}
              className="flex-1 bg-transparent px-3 py-2.5 text-[13px] text-[#0A0A0A] focus:outline-none"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Deporte principal</label>
          <select
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className="w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 text-[13px] text-[#0A0A0A] focus:border-[#2a6b4a] focus:outline-none"
          >
            {SPORTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {err && <p className="mt-3 rounded-lg bg-[#fee2e2] px-3 py-2 text-[12px] text-[#991b1b]">{err}</p>}

      <div className="mt-4 flex gap-2">
        <button
          onClick={handleCreate}
          disabled={saving}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)] transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          {saving ? 'Creando…' : 'Crear club'}
        </button>
        <button
          onClick={onClose}
          className="rounded-xl border border-[#E5E5E5] px-4 py-2.5 text-[13px] font-semibold text-[#525252] hover:bg-[#f5f4f0] transition-colors"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
