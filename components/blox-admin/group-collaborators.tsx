'use client'

/**
 * GroupCollaborators — sección de colaboradores dentro del detalle de un grupo.
 *
 * El PF invita colaboradores (head coach, kine, etc.) scopeados a ESE grupo,
 * con rol de Vista o Comentarios. Feature superadmin-only (gateada en GruposTab).
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'
import { IconEye as Eye, IconMessage as MessageSquare, IconPlus as Plus, IconTrash as Trash2, IconUserPlus as UserPlus, IconX as X, IconMail as Mail, IconSend as Send, IconClock as Clock, IconCheck as Check } from '@tabler/icons-react'
type Role = 'viewer' | 'commenter'
type Status = 'invited' | 'active'

type Collaborator = {
  id: string
  email: string
  role: Role
  status: Status
  created_at: string
  accepted_at: string | null
}

const ROLE_LABEL: Record<Role, string> = { viewer: 'Vista', commenter: 'Comentarios' }

function emailInitial(email: string) {
  return (email.trim()[0] ?? '?').toUpperCase()
}

export function GroupCollaborators({
  groupId,
  groupName,
  getToken,
}: {
  groupId: string
  groupName: string
  getToken: () => Promise<string | null>
}) {
  const [collabs, setCollabs] = React.useState<Collaborator[] | null>(null)
  const [inviteOpen, setInviteOpen] = React.useState(false)
  const [removing, setRemoving] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    try {
      const t = await getToken()
      const res = await fetch(`/api/blox-admin/groups/${groupId}/collaborators`, {
        headers: { Authorization: `Bearer ${t ?? ''}` },
      })
      if (!res.ok) throw new Error()
      const json = await res.json() as { collaborators: Collaborator[] }
      setCollabs(json.collaborators)
    } catch {
      setCollabs([])
    }
  }, [groupId, getToken])

  React.useEffect(() => { void load() }, [load])

  async function handleRemove(c: Collaborator) {
    if (!confirm(`¿Quitar a ${c.email} de ${groupName}?`)) return
    setRemoving(c.id)
    try {
      const t = await getToken()
      const res = await fetch(`/api/blox-admin/groups/${groupId}/collaborators/${c.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${t ?? ''}` },
      })
      if (!res.ok) throw new Error()
      setCollabs((prev) => (prev ?? []).filter((x) => x.id !== c.id))
      toast.success('Colaborador quitado')
    } catch {
      toast.error('No se pudo quitar')
    } finally {
      setRemoving(null)
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-[#D4D4D4] bg-[#FAFAFA] p-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <UserPlus className="size-4 text-[#2a6b4a]" strokeWidth={2} />
          <span className="text-[13px] font-bold text-[#0A0A0A]">Colaboradores</span>
          {collabs && collabs.length > 0 && (
            <span className="rounded-full bg-[#eef0ee] px-1.5 py-0.5 text-[11px] font-bold text-[#525252]">
              {collabs.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
        >
          <Plus className="size-3.5" strokeWidth={2.5} />
          Invitar
        </button>
      </div>

      {/* Lista */}
      {collabs === null ? (
        <div className="flex justify-center py-5">
          <div className="size-5 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#2a6b4a]" />
        </div>
      ) : collabs.length === 0 ? (
        <p className="px-1 py-4 text-[12px] leading-relaxed text-[#525252]">
          Sumá a tu head coach, kinesiólogo o quien quieras. Solo van a ver a los atletas de{' '}
          <span className="font-semibold text-[#525252]">{groupName}</span>.
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {collabs.map((c) => (
            <li
              key={c.id}
              className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[13px] font-black text-[#2a6b4a]">
                {emailInitial(c.email)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#0A0A0A]">{c.email}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f9f4] px-1.5 py-0.5 text-[10px] font-bold text-[#2a6b4a]">
                    {c.role === 'viewer' ? <Eye className="size-2.5" /> : <MessageSquare className="size-2.5" />}
                    {ROLE_LABEL[c.role]}
                  </span>
                  {c.status === 'active' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-1.5 py-0.5 text-[10px] font-bold text-[#16a34a]">
                      <Check className="size-2.5" strokeWidth={3} /> Activo
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fffbeb] px-1.5 py-0.5 text-[10px] font-bold text-[#b45309]">
                      <Clock className="size-2.5" /> Invitado
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(c)}
                disabled={removing === c.id}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#737373] transition-colors hover:bg-[#fef2f2] hover:text-[#dc2626] disabled:opacity-40"
                aria-label="Quitar colaborador"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {inviteOpen && (
        <InviteModal
          groupId={groupId}
          groupName={groupName}
          getToken={getToken}
          onClose={() => setInviteOpen(false)}
          onInvited={() => { setInviteOpen(false); void load() }}
        />
      )}
    </div>
  )
}

// ── Modal de invitación ───────────────────────────────────────────────────────

function InviteModal({
  groupId,
  groupName,
  getToken,
  onClose,
  onInvited,
}: {
  groupId: string
  groupName: string
  getToken: () => Promise<string | null>
  onClose: () => void
  onInvited: () => void
}) {
  const [email, setEmail] = React.useState('')
  const [role, setRole] = React.useState<Role>('viewer')
  const [sending, setSending] = React.useState(false)

  React.useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  if (typeof document === 'undefined') return null

  async function handleSend() {
    const e = email.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || sending) return
    setSending(true)
    try {
      const t = await getToken()
      const res = await fetch(`/api/blox-admin/groups/${groupId}/collaborators`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t ?? ''}` },
        body: JSON.stringify({ email: e, role }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json?.error ?? 'Error')
      toast.success('Invitación enviada')
      onInvited()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo invitar')
      setSending(false)
    }
  }

  const ROLES: { value: Role; label: string; desc: string; icon: typeof Eye }[] = [
    { value: 'viewer',    label: 'Vista',       desc: 'Ve los atletas del grupo y su progreso', icon: Eye },
    { value: 'commenter', label: 'Comentarios', desc: 'Además puede comentar en cada atleta',    icon: MessageSquare },
  ]

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#f0f9f4]">
            <UserPlus className="size-5 text-[#2a6b4a]" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-black leading-none text-[#0A0A0A]">Invitar colaborador</h2>
            <p className="mt-1 truncate text-[12px] text-[#525252]">a {groupName}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="flex size-8 items-center justify-center rounded-full text-[#737373] hover:bg-[#F5F5F5]">
            <X className="size-4" />
          </button>
        </div>

        <div className="px-5 py-5">
          {/* Email */}
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#525252]">Email</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#a8a7a3]" />
            <input
              type="email"
              value={email}
              onChange={(ev) => setEmail(ev.target.value)}
              placeholder="colega@email.com"
              autoComplete="email"
              autoFocus
              className="h-11 w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] pl-10 pr-4 text-[14px] text-[#0A0A0A] placeholder:text-[#a8a7a3] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
          </div>

          {/* Rol */}
          <label className="mb-1.5 mt-5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[#525252]">Permiso</label>
          <div className="space-y-2">
            {ROLES.map((r) => {
              const active = role === r.value
              const Icon = r.icon
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${
                    active ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E5E5E5] bg-white hover:border-[#c8eeda]'
                  }`}
                >
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'bg-[#f4f9f4] text-[#2a6b4a]'}`}>
                    <Icon className="size-4" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-bold text-[#0A0A0A]">{r.label}</span>
                    <span className="block text-[12px] text-[#525252]">{r.desc}</span>
                  </span>
                  <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? 'border-[#2a6b4a] bg-[var(--admin-btn)]' : 'border-[#d6d5d0]'}`}>
                    {active && <Check className="size-3 text-[var(--admin-btn-fg)]" strokeWidth={3} />}
                  </span>
                </button>
              )
            })}
          </div>

          <button
            onClick={handleSend}
            disabled={sending || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] text-[15px] font-bold text-[var(--admin-btn-fg)] transition-all hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending
              ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              : <>Enviar invitación <Send className="size-4" strokeWidth={2} /></>}
          </button>
          <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[#a8a7a3]">
            Le mandamos un email para que cree su acceso. Solo va a ver este grupo.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
