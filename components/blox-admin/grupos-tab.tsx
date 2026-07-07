'use client'

/**
 * GruposTab — tab "Grupos" dentro de /blox/admin/clientes
 *
 * Permite al coach:
 * - Ver sus grupos con conteo de miembros
 * - Crear, editar y eliminar grupos
 * - Agregar / quitar clientes de un grupo
 *
 * Gateado por features.gruposClientes (solo superadmin durante testing).
 */

import * as React from 'react'
import { toast } from 'sonner'
import { IconChevronDown as ChevronDown, IconChevronRight as ChevronRight, IconPencil as Pencil, IconPlus as Plus, IconTrash as Trash2, IconUserMinus as UserMinus, IconUserPlus as UserPlus, IconX as X, IconFolders } from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useFeatures } from '@/hooks/useFeatures'
import { GroupCollaborators } from '@/components/blox-admin/group-collaborators'
import { CoachGroupActivity } from '@/components/blox-admin/coach-group-activity'
import { listClientsByTrainer } from '@/lib/supabase/clientsRepo'

// ── Tipos ────────────────────────────────────────────────────────────────────

type Group = {
  id:           string
  name:         string
  color:        string
  description:  string | null
  created_at:   string
  member_count: number
}

type GroupMember = {
  client_id:           string
  client_name:         string
  client_email:        string | null
  client_avatar_url:   string | null
  client_routine_name: string | null
  added_at:            string
}

type ClientOption = {
  id:    string
  name:  string
  email: string
}

// ── Colores disponibles para grupos ──────────────────────────────────────────

const GROUP_COLORS = [
  { value: '#2a6b4a', label: 'Verde' },
  { value: '#1d4ed8', label: 'Azul' },
  { value: '#7e22ce', label: 'Violeta' },
  { value: '#be123c', label: 'Rosa' },
  { value: '#9a3412', label: 'Naranja' },
  { value: '#0f766e', label: 'Teal' },
  { value: '#334155', label: 'Gris' },
  { value: '#92400e', label: 'Ámbar' },
]

// ── Helper: iniciales ─────────────────────────────────────────────────────────

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1]?.[0] ?? '' : '')).toUpperCase() || '?'
}

// ── Fetchers ──────────────────────────────────────────────────────────────────

async function fetchGroups(token: string): Promise<Group[]> {
  const res = await fetch('/api/blox-admin/groups', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('No se pudieron cargar los grupos')
  const json = await res.json() as { groups: Group[] }
  return json.groups
}

async function fetchMembers(groupId: string, token: string): Promise<GroupMember[]> {
  const res = await fetch(`/api/blox-admin/groups/${groupId}/members`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('No se pudieron cargar los miembros')
  const json = await res.json() as { members: GroupMember[] }
  return json.members
}

// ── Componente principal ──────────────────────────────────────────────────────

export function GruposTab() {
  const { supabase, trainerId } = useCoach()
  const features = useFeatures()

  const [groups, setGroups]         = React.useState<Group[]>([])
  const [loading, setLoading]       = React.useState(true)

  // Estado de expansión por grupo
  const [expanded, setExpanded]     = React.useState<Record<string, boolean>>({})
  // Miembros cargados por grupo (lazy)
  const [membersMap, setMembersMap] = React.useState<Record<string, GroupMember[]>>({})
  const [loadingMembers, setLoadingMembers] = React.useState<Record<string, boolean>>({})

  // Modal crear/editar grupo
  const [groupModal, setGroupModal] = React.useState<
    | { kind: 'create' }
    | { kind: 'edit'; group: Group }
    | null
  >(null)

  // Modal agregar miembro
  const [addMemberModal, setAddMemberModal] = React.useState<Group | null>(null)

  // Todos los clientes del coach (para el picker de agregar miembro)
  const [allClients, setAllClients] = React.useState<ClientOption[]>([])
  const [loadingClients, setLoadingClients] = React.useState(false)

  // Confirmación de borrar grupo
  const [deleteConfirm, setDeleteConfirm] = React.useState<Group | null>(null)

  // Token fresco por operación. Si el token expira en menos de 60 s (o ya expiró),
  // forzamos refreshSession() para evitar 401 — ocurre en PWAs después de background.
  const getToken = React.useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return null
    const nowSeconds = Math.floor(Date.now() / 1000)
    const expiresAt = session.expires_at ?? 0
    if (expiresAt - nowSeconds < 60) {
      const { data: { session: fresh } } = await supabase.auth.refreshSession()
      return fresh?.access_token ?? null
    }
    return session.access_token
  }, [supabase])

  // ── Carga inicial ───────────────────────────────────────────────────────────

  React.useEffect(() => {
    let cancelled = false

    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token || cancelled) return
      const t = session.access_token
      try {
        const gs = await fetchGroups(t)
        if (!cancelled) setGroups(gs)
      } catch {
        if (!cancelled) toast.error('No se pudieron cargar los grupos')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void init()
    return () => { cancelled = true }
  }, [supabase])

  // ── Toggle expansión de grupo ───────────────────────────────────────────────

  async function toggleGroup(group: Group) {
    const isOpen = expanded[group.id]
    setExpanded((prev) => ({ ...prev, [group.id]: !isOpen }))

    // Lazy-load de miembros la primera vez
    if (!isOpen && !membersMap[group.id]) {
      setLoadingMembers((prev) => ({ ...prev, [group.id]: true }))
      try {
        const t = await getToken()
        const members = await fetchMembers(group.id, t ?? '')
        setMembersMap((prev) => ({ ...prev, [group.id]: members }))
      } catch {
        toast.error('No se pudieron cargar los miembros')
      } finally {
        setLoadingMembers((prev) => ({ ...prev, [group.id]: false }))
      }
    }
  }

  // ── Crear / editar grupo ────────────────────────────────────────────────────

  async function handleSaveGroup(name: string, color: string, description: string) {
    const t = await getToken()
    if (!t) return
    if (groupModal?.kind === 'edit') {
      const res = await fetch(`/api/blox-admin/groups/${groupModal.group.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ name, color, description }),
      })
      if (!res.ok) { toast.error('No se pudo guardar el grupo'); return }
      const { group: updated } = await res.json() as { group: Group }
      setGroups((prev) => prev.map((g) =>
        g.id === updated.id ? { ...g, ...updated } : g,
      ))
      toast.success('Grupo actualizado')
    } else {
      const res = await fetch('/api/blox-admin/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ name, color, description }),
      })
      if (!res.ok) { toast.error('No se pudo crear el grupo'); return }
      const { group: created } = await res.json() as { group: Group }
      setGroups((prev) => [created, ...prev])
      toast.success(`Grupo "${name}" creado`)
    }
    setGroupModal(null)
  }

  // ── Eliminar grupo ──────────────────────────────────────────────────────────

  async function handleDeleteGroup(group: Group) {
    const t = await getToken()
    if (!t) return
    const res = await fetch(`/api/blox-admin/groups/${group.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${t}` },
    })
    if (!res.ok) { toast.error('No se pudo eliminar el grupo'); return }
    setGroups((prev) => prev.filter((g) => g.id !== group.id))
    setMembersMap((prev) => { const n = { ...prev }; delete n[group.id]; return n })
    setDeleteConfirm(null)
    toast.success(`Grupo "${group.name}" eliminado`)
  }

  // ── Abrir modal de agregar miembro ──────────────────────────────────────────

  async function openAddMember(group: Group) {
    setAddMemberModal(group)
    if (allClients.length === 0) {
      setLoadingClients(true)
      try {
        const rows = await listClientsByTrainer(supabase, trainerId)
        setAllClients(rows.map((r) => ({ id: r.id, name: r.name, email: r.email ?? '' })))
      } catch {
        toast.error('No se pudieron cargar los clientes')
      } finally {
        setLoadingClients(false)
      }
    }
  }

  // ── Agregar miembro ─────────────────────────────────────────────────────────

  async function handleAddMember(group: Group, clientId: string) {
    const t = await getToken()
    if (!t) return
    const res = await fetch(`/api/blox-admin/groups/${group.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: JSON.stringify({ client_id: clientId }),
    })
    if (res.status === 409) { toast.error('El cliente ya está en este grupo'); return }
    if (!res.ok) { toast.error('No se pudo agregar el cliente'); return }

    // Refrescar miembros del grupo
    const members = await fetchMembers(group.id, t)
    setMembersMap((prev) => ({ ...prev, [group.id]: members }))
    // Actualizar contador
    setGroups((prev) => prev.map((g) =>
      g.id === group.id ? { ...g, member_count: g.member_count + 1 } : g,
    ))
    setAddMemberModal(null)
    const client = allClients.find((c) => c.id === clientId)
    toast.success(`${client?.name ?? 'Cliente'} agregado al grupo`)
  }

  // ── Quitar miembro ──────────────────────────────────────────────────────────

  async function handleRemoveMember(group: Group, clientId: string) {
    const t = await getToken()
    if (!t) return
    const res = await fetch(`/api/blox-admin/groups/${group.id}/members/${clientId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${t}` },
    })
    if (!res.ok) { toast.error('No se pudo quitar el cliente'); return }

    setMembersMap((prev) => ({
      ...prev,
      [group.id]: (prev[group.id] ?? []).filter((m) => m.client_id !== clientId),
    }))
    setGroups((prev) => prev.map((g) =>
      g.id === group.id ? { ...g, member_count: Math.max(0, g.member_count - 1) } : g,
    ))
    toast.success('Cliente quitado del grupo')
  }

  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  // ── Loading ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32" style={font}>
        <p className="text-[14px] text-[#9ca3af]">Cargando grupos…</p>
      </div>
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div style={font}>
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-[13px] text-[#9ca3af]">
            {groups.length} {groups.length === 1 ? 'grupo' : 'grupos'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setGroupModal({ kind: 'create' })}
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
        >
          <Plus className="size-4" strokeWidth={2.5} />
          Nuevo grupo
        </button>
      </div>

      {/* Empty state */}
      {groups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="mb-4 flex size-16 items-center justify-center rounded-lg bg-[#f0f9f4]">
            <IconFolders className="size-7 text-[#2a6b4a]" stroke={1.5} />
          </div>
          <p className="text-[17px] font-semibold text-[#0C0E0C]">
            Todavía no creaste grupos
          </p>
          <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[#6b7280]">
            Segmentá tus clientes en grupos para organizar mejor tu trabajo.
            Ejemplo: "Avanzados", "Online", "Embarazadas", etc.
          </p>
          <button
            type="button"
            onClick={() => setGroupModal({ kind: 'create' })}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Crear primer grupo
          </button>
        </div>
      )}

      {/* Lista de grupos */}
      <div className="flex flex-col gap-3">
        {groups.map((group) => {
          const isOpen    = !!expanded[group.id]
          const members   = membersMap[group.id] ?? []
          const isLoading = loadingMembers[group.id]

          return (
            <div
              key={group.id}
              className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-white"
            >
              {/* Header del grupo */}
              <div
                className="flex cursor-pointer items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFBF8]"
                onClick={() => toggleGroup(group)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') toggleGroup(group) }}
                aria-expanded={isOpen}
              >
                {/* Color dot */}
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: group.color }}
                />

                {/* Nombre + descripción */}
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-[#0C0E0C] leading-5">
                    {group.name}
                  </p>
                  {group.description && (
                    <p className="truncate text-[12px] text-[#9ca3af]">{group.description}</p>
                  )}
                </div>

                {/* Conteo */}
                <span
                  className="shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
                  style={{
                    background: `${group.color}18`,
                    color: group.color,
                  }}
                >
                  {group.member_count} {group.member_count === 1 ? 'alumno' : 'alumnos'}
                </span>

                {/* Acciones */}
                <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => setGroupModal({ kind: 'edit', group })}
                    className="flex size-7 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
                    title="Editar grupo"
                  >
                    <Pencil className="size-3.5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(group)}
                    className="flex size-7 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#fee2e2] hover:text-[#dc2626]"
                    title="Eliminar grupo"
                  >
                    <Trash2 className="size-3.5" strokeWidth={2} />
                  </button>
                </div>

                {/* Chevron */}
                {isOpen
                  ? <ChevronDown className="size-4 shrink-0 text-[#9ca3af]" strokeWidth={2} />
                  : <ChevronRight className="size-4 shrink-0 text-[#9ca3af]" strokeWidth={2} />
                }
              </div>

              {/* Detalle: miembros */}
              {isOpen && (
                <div className="border-t border-[#f3f4f6] px-4 pb-4 pt-3">
                  {isLoading && (
                    <p className="py-4 text-center text-[13px] text-[#9ca3af]">Cargando…</p>
                  )}

                  {!isLoading && members.length === 0 && (
                    <p className="py-3 text-[13px] text-[#9ca3af]">
                      Este grupo está vacío. Agregá clientes con el botón de abajo.
                    </p>
                  )}

                  {!isLoading && members.length > 0 && (
                    <ul className="mb-3 divide-y divide-[#f3f4f6]">
                      {members.map((m) => (
                        <li key={m.client_id} className="flex items-center gap-3 py-2.5">
                          {/* Avatar */}
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[12px] font-bold text-[#2a6b4a]">
                            {initials(m.client_name)}
                          </span>

                          {/* Datos */}
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium text-[#0C0E0C] leading-5">
                              {m.client_name}
                            </p>
                            <p className="truncate text-[12px] text-[#9ca3af]">
                              {m.client_email ?? (m.client_routine_name ? `${m.client_routine_name}` : 'Sin datos')}
                            </p>
                          </div>

                          {/* Quitar */}
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(group, m.client_id)}
                            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#fee2e2] hover:text-[#dc2626]"
                            title="Quitar del grupo"
                          >
                            <UserMinus className="size-3.5" strokeWidth={2} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Botón agregar */}
                  <button
                    type="button"
                    onClick={() => openAddMember(group)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-dashed border-[#2a6b4a] px-3 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                  >
                    <UserPlus className="size-3.5" strokeWidth={2} />
                    Agregar alumno
                  </button>

                  {/* Colaboradores del grupo (superadmin-only por ahora) */}
                  {features.colaboradores && (
                    <>
                      <GroupCollaborators groupId={group.id} groupName={group.name} getToken={getToken} />
                      <CoachGroupActivity supabase={supabase} groupId={group.id} />
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── Modal crear/editar grupo ───────────────────────────────────────── */}
      {groupModal && (
        <GroupFormModal
          mode={groupModal.kind}
          initial={groupModal.kind === 'edit' ? groupModal.group : undefined}
          onSave={handleSaveGroup}
          onClose={() => setGroupModal(null)}
        />
      )}

      {/* ── Modal agregar miembro ──────────────────────────────────────────── */}
      {addMemberModal && (
        <AddMemberModal
          group={addMemberModal}
          clients={allClients}
          loading={loadingClients}
          existingIds={new Set((membersMap[addMemberModal.id] ?? []).map((m) => m.client_id))}
          onAdd={(clientId) => handleAddMember(addMemberModal, clientId)}
          onClose={() => setAddMemberModal(null)}
        />
      )}

      {/* ── Confirmación de borrar grupo ───────────────────────────────────── */}
      {deleteConfirm && (
        <DeleteConfirmModal
          group={deleteConfirm}
          onConfirm={() => handleDeleteGroup(deleteConfirm)}
          onClose={() => setDeleteConfirm(null)}
        />
      )}
    </div>
  )
}

// ── GroupFormModal ─────────────────────────────────────────────────────────────

function GroupFormModal({
  mode,
  initial,
  onSave,
  onClose,
}: {
  mode: 'create' | 'edit'
  initial?: Group
  onSave: (name: string, color: string, description: string) => Promise<void>
  onClose: () => void
}) {
  const [name, setName]           = React.useState(initial?.name ?? '')
  const [color, setColor]         = React.useState(initial?.color ?? '#2a6b4a')
  const [description, setDesc]    = React.useState(initial?.description ?? '')
  const [saving, setSaving]       = React.useState(false)
  const [error, setError]         = React.useState<string | null>(null)
  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  // Escape para cerrar
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('El nombre es obligatorio'); return }
    setSaving(true)
    setError(null)
    try {
      await onSave(name.trim(), color, description.trim())
    } catch {
      setError('Ocurrió un error. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-lg bg-white shadow-2xl"
        style={font}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pb-3 pt-5">
          <h2 className="text-[17px] font-semibold text-[#1a1a1a]">
            {mode === 'create' ? 'Nuevo grupo' : 'Editar grupo'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6]"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 pb-6 pt-2">
          {/* Nombre */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#0C0E0C]">
              Nombre del grupo <span className="text-[#ef4444]">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null) }}
              placeholder="Ej: Avanzados, Online, Mañana…"
              maxLength={80}
              autoFocus
              className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-[#FAFBF8] px-4 text-[14px] text-[#0C0E0C] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/25"
            />
          </div>

          {/* Color */}
          <div>
            <label className="mb-2 block text-[12px] font-semibold text-[#0C0E0C]">
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {GROUP_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => setColor(c.value)}
                  className={`size-8 rounded-full transition-all ${
                    color === c.value
                      ? 'ring-2 ring-offset-2 scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ background: c.value, ringColor: c.value } as React.CSSProperties}
                />
              ))}
            </div>
          </div>

          {/* Descripción (opcional) */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-[#0C0E0C]">
              Descripción <span className="text-[#9ca3af] font-normal">(opcional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Ej: Clientes que entrenan lunes, miércoles y viernes"
              maxLength={200}
              className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-[#FAFBF8] px-4 text-[14px] text-[#0C0E0C] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/25"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#fee2e2] px-4 py-2 text-[13px] text-[#dc2626]">{error}</p>
          )}

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-5 py-2.5 text-[13px] font-medium text-[#6b7280] transition-colors hover:bg-[#f3f4f6] disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="rounded-xl bg-[var(--admin-btn)] px-6 py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Guardando…' : mode === 'create' ? 'Crear grupo' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── AddMemberModal ─────────────────────────────────────────────────────────────

function AddMemberModal({
  group,
  clients,
  loading,
  existingIds,
  onAdd,
  onClose,
}: {
  group:       Group
  clients:     ClientOption[]
  loading:     boolean
  existingIds: Set<string>
  onAdd:       (clientId: string) => void
  onClose:     () => void
}) {
  const [search, setSearch] = React.useState('')
  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const available = React.useMemo(
    () => clients.filter((c) => !existingIds.has(c.id)),
    [clients, existingIds],
  )

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return available
    return available.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q),
    )
  }, [available, search])

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[420px] flex-col rounded-lg bg-white shadow-2xl"
        style={{ ...font, maxHeight: '80vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 pt-5 shrink-0">
          <div>
            <h2 className="text-[16px] font-semibold text-[#1a1a1a]">Agregar alumno</h2>
            <p className="mt-0.5 text-[12px] text-[#9ca3af]">
              Al grupo <span className="font-medium" style={{ color: group.color }}>{group.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6]"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        {/* Búsqueda */}
        <div className="px-5 pb-3 shrink-0">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o email"
            autoFocus
            className="h-9 w-full rounded-xl border border-[#e5e7eb] bg-[#FAFBF8] px-4 text-[13px] text-[#0C0E0C] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>

        {/* Lista */}
        <div className="overflow-y-auto px-5 pb-5" style={{ flexGrow: 1 }}>
          {loading && (
            <p className="py-8 text-center text-[13px] text-[#9ca3af]">Cargando clientes…</p>
          )}

          {!loading && available.length === 0 && (
            <p className="py-8 text-center text-[13px] text-[#9ca3af]">
              Todos tus clientes ya están en este grupo.
            </p>
          )}

          {!loading && available.length > 0 && filtered.length === 0 && (
            <p className="py-6 text-center text-[13px] text-[#9ca3af]">
              Ningún cliente coincide con la búsqueda.
            </p>
          )}

          {!loading && filtered.length > 0 && (
            <ul className="divide-y divide-[#f3f4f6]">
              {filtered.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onAdd(c.id)}
                    className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-[#f0f9f4] -mx-5 px-5"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[12px] font-bold text-[#2a6b4a]">
                      {initials(c.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium text-[#0C0E0C]">{c.name}</p>
                      {c.email && (
                        <p className="truncate text-[12px] text-[#9ca3af]">{c.email}</p>
                      )}
                    </div>
                    <UserPlus className="size-4 shrink-0 text-[#2a6b4a]" strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

// ── DeleteConfirmModal ─────────────────────────────────────────────────────────

function DeleteConfirmModal({
  group,
  onConfirm,
  onClose,
}: {
  group:     Group
  onConfirm: () => void
  onClose:   () => void
}) {
  const [deleting, setDeleting] = React.useState(false)
  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function confirm() {
    setDeleting(true)
    await onConfirm()
    setDeleting(false)
  }

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-lg bg-white p-6 shadow-2xl"
        style={font}
      >
        <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-[#fee2e2]">
          <Trash2 className="size-5 text-[#dc2626]" strokeWidth={2} />
        </div>
        <h2 className="text-[17px] font-semibold text-[#1a1a1a]">
          Eliminar &ldquo;{group.name}&rdquo;
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-[#6b7280]">
          Se eliminará el grupo y todos sus miembros serán desvinculados.
          Los clientes <strong>no se borran</strong> — solo dejan de pertenecer a este grupo.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl px-5 py-2.5 text-[13px] font-medium text-[#6b7280] transition-colors hover:bg-[#f3f4f6] disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={deleting}
            className="rounded-xl bg-[#dc2626] px-5 py-2.5 text-[13px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {deleting ? 'Eliminando…' : 'Eliminar grupo'}
          </button>
        </div>
      </div>
    </div>
  )
}
