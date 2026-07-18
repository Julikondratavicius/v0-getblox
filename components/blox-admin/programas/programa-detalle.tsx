'use client'

import * as React from 'react'
import {
  IconAlertTriangle,
  IconCalendarStats,
  IconCheck,
  IconClipboardCheck,
  IconDotsVertical,
  IconExternalLink,
  IconLink,
  IconLoader2,
  IconPencil,
  IconPlus,
  IconSparkles,
  IconTrash,
  IconUserPlus,
  IconUsers,
  IconX,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { Avatar, avatarInitials } from '@/components/shared/avatar'
import {
  dateLabel,
  daysUntil,
  phaseLabel,
  sessionTypeLabel,
  statusLabel,
  verticalFor,
  type Phase,
  type SessionType,
  type Intensity,
} from '@/lib/blox-admin/program-templates'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import type { RoutineRow } from '@/lib/supabase/routinesRepo'
import type {
  ProgramDetail,
  ProgramAlertRow,
  ProgramMemberRow,
  ProgramSessionRow,
  SessionPatch,
} from '@/lib/supabase/programsRepo'
import { IntensityDot, Pill, ProgressBar, SessionTypeIcon, font, phaseMeta, readinessMeta } from './ui'

type Tab = 'atletas' | 'plan' | 'alertas' | 'reporte'

export type DetailActions = {
  addWeek: () => Promise<void>
  updateWeekFocus: (weekId: string, focus: string) => Promise<void>
  deleteWeek: (weekId: string) => Promise<void>
  addSession: (weekId: string, orderIndex: number) => Promise<void>
  updateSession: (sessionId: string, patch: SessionPatch) => Promise<void>
  deleteSession: (sessionId: string) => Promise<void>
  linkRoutine: (sessionId: string, routineId: string | null) => Promise<void>
  addMembers: (clientIds: string[]) => Promise<void>
  removeMember: (memberId: string) => Promise<void>
  rename: (name: string) => Promise<void>
  toggleArchive: () => Promise<void>
  deleteProgram: () => Promise<void>
}

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'atletas', label: 'Atletas', icon: IconUsers },
  { id: 'plan', label: 'Plan semanal', icon: IconCalendarStats },
  { id: 'alertas', label: 'Alertas', icon: IconAlertTriangle },
  { id: 'reporte', label: 'Reporte', icon: IconClipboardCheck },
]

const SESSION_TYPES: SessionType[] = [
  'strength',
  'running',
  'hybrid',
  'skill',
  'recovery',
  'test',
  'competition',
  'rest',
]
const INTENSITIES: Intensity[] = ['low', 'medium', 'high', 'taper']

export function ProgramaDetalle({
  detail,
  loading,
  generatingReport,
  routines,
  availableClients,
  actions,
  onResolveAlert,
  onGenerateReport,
}: {
  detail: ProgramDetail | null
  loading: boolean
  generatingReport: boolean
  routines: RoutineRow[]
  availableClients: ClientRow[]
  actions: DetailActions
  onResolveAlert: (alertId: string) => void
  onGenerateReport: () => void
}) {
  const [tab, setTab] = React.useState<Tab>('atletas')
  const [editing, setEditing] = React.useState(false)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [renaming, setRenaming] = React.useState(false)
  const [renameValue, setRenameValue] = React.useState('')
  const [confirmDelete, setConfirmDelete] = React.useState(false)

  if (loading || !detail) {
    return (
      <div className="flex w-full flex-col p-5 md:p-6" style={font}>
        <div className="mt-10 flex items-center justify-center gap-2 text-[14px] text-[#8A928C]">
          <IconLoader2 className="size-5 animate-spin" /> Cargando programa
        </div>
      </div>
    )
  }

  const readiness = readinessMeta(detail.readiness)
  const closing = detail.target_date ? daysUntil(detail.target_date) : null
  const pct = detail.duration_weeks > 0 ? (detail.currentWeek / detail.duration_weeks) * 100 : 0
  const openAlerts = detail.alerts.filter((a) => a.status !== 'resolved')

  return (
    <div className="flex w-full flex-col gap-4 p-5 pb-12 md:p-6" style={font}>
      {/* Header */}
      <div className="rounded-2xl border border-[#E7EAE6] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[12px] font-bold uppercase text-[#8A928C]">
                {verticalFor(detail.vertical).label}
              </p>
              <Pill className="bg-[#FAFBF8] text-[#667069]">{statusLabel(detail.status)}</Pill>
            </div>
            <h1 className="mt-1 text-[22px] font-bold leading-tight text-[#0C0E0C]">{detail.name}</h1>
            <p className="mt-1 text-[13px] text-[#667069]">
              {detail.event
                ? `${detail.event.name} · ${dateLabel(detail.event.event_date)}${detail.event.city ? ` · ${detail.event.city}` : ''}`
                : 'Programa por bloques'}
            </p>
            {detail.objective && (
              <p className="mt-1 text-[13px] font-semibold text-[#2a6b4a]">{detail.objective}</p>
            )}
          </div>
          <div className="flex shrink-0 items-start gap-3">
            <div className="text-left sm:text-right">
              {closing != null && closing >= 0 ? (
                <>
                  <p className="text-[28px] font-bold leading-none text-[#0C0E0C]">{closing}</p>
                  <p className="text-[12px] font-semibold text-[#8A928C]">
                    {detail.event ? 'días al evento' : 'días al cierre'}
                  </p>
                </>
              ) : (
                <p className="text-[13px] font-semibold text-[#8A928C]">Sin fecha objetivo</p>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Más acciones"
                className="flex size-9 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#667069] transition-colors hover:bg-[#FAFBFA]"
              >
                <IconDotsVertical className="size-5" strokeWidth={2} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-[#E7EAE6] bg-white py-1 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        setRenameValue(detail.name)
                        setRenaming(true)
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBFA]"
                    >
                      <IconPencil className="size-4 text-[#667069]" strokeWidth={2} /> Renombrar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        void actions.toggleArchive()
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBFA]"
                    >
                      <IconClipboardCheck className="size-4 text-[#667069]" strokeWidth={2} />
                      {detail.status === 'archived' ? 'Desarchivar' : 'Archivar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        setConfirmDelete(true)
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
                    >
                      <IconTrash className="size-4" strokeWidth={2} /> Eliminar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#667069]">
            <span>Semana {Math.max(1, detail.currentWeek)} de {detail.duration_weeks}</span>
            <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', readiness.className)}>
              Readiness {readiness.label}
            </span>
          </div>
          <ProgressBar value={pct} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id
            const count = id === 'alertas' ? openAlerts.length : id === 'atletas' ? detail.members.length : 0
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition-[background,color]',
                  active ? 'bg-[#123528] text-white' : 'bg-[#FAFBF8] text-[#667069] hover:bg-[#eef1ec]',
                )}
              >
                <Icon className="size-4" strokeWidth={2} />
                {label}
                {count > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 text-[11px] font-bold',
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#667069]',
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {tab === 'plan' && (
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-colors',
              editing ? 'bg-[#2a6b4a] text-white' : 'border border-[#E7EAE6] bg-white text-[#2a6b4a] hover:bg-[#f0f9f4]',
            )}
          >
            {editing ? <IconCheck className="size-4" strokeWidth={2.5} /> : <IconPencil className="size-4" strokeWidth={2} />}
            {editing ? 'Listo' : 'Editar'}
          </button>
        )}
      </div>

      {tab === 'atletas' && (
        <AtletasTab
          members={detail.members}
          availableClients={availableClients}
          onAddMembers={actions.addMembers}
          onRemoveMember={actions.removeMember}
        />
      )}
      {tab === 'plan' && (
        <PlanTab detail={detail} editing={editing} routines={routines} actions={actions} />
      )}
      {tab === 'alertas' && <AlertasTab alerts={openAlerts} onResolve={onResolveAlert} />}
      {tab === 'reporte' && (
        <ReporteTab detail={detail} generating={generatingReport} onGenerate={onGenerateReport} />
      )}

      {/* Modal: renombrar */}
      {renaming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setRenaming(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="text-[17px] font-bold text-[#0C0E0C]">Renombrar programa</h2>
            <input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="mt-4 w-full rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!renameValue.trim()}
                onClick={async () => {
                  await actions.rename(renameValue.trim())
                  setRenaming(false)
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: confirmar eliminación */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmDelete(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5 sm:p-6">
            <h2 className="text-[17px] font-bold text-[#0C0E0C]">¿Eliminar este programa?</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#667069]">
              Se elimina “{detail.name}” con sus semanas, sesiones y miembros. Esta acción no se
              puede deshacer.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void actions.deleteProgram()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#991b1b]"
              >
                <IconTrash className="size-4" strokeWidth={2.25} /> Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Atletas ─────────────────────────────────────────────────────────────────────

function AtletasTab({
  members,
  availableClients,
  onAddMembers,
  onRemoveMember,
}: {
  members: ProgramMemberRow[]
  availableClients: ClientRow[]
  onAddMembers: (ids: string[]) => Promise<void>
  onRemoveMember: (memberId: string) => Promise<void>
}) {
  const [picking, setPicking] = React.useState(false)
  const [picked, setPicked] = React.useState<string[]>([])
  const [busy, setBusy] = React.useState(false)

  async function confirmAdd() {
    if (picked.length === 0) return
    setBusy(true)
    try {
      await onAddMembers(picked)
      setPicked([])
      setPicking(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      {picking ? (
        <div className="rounded-xl border border-[#2a6b4a] bg-[#f0f9f4] p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[13px] font-bold text-[#0C0E0C]">Sumar atletas de tu cartera</p>
            <button type="button" onClick={() => setPicking(false)} className="text-[#8A928C] hover:text-[#0C0E0C]">
              <IconX className="size-4" strokeWidth={2} />
            </button>
          </div>
          {availableClients.length === 0 ? (
            <p className="text-[12px] text-[#667069]">
              Todos tus atletas ya están en el programa. Podés invitar nuevos desde el wizard.
            </p>
          ) : (
            <div className="max-h-[240px] space-y-1 overflow-auto">
              {availableClients.map((c) => {
                const checked = picked.includes(c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setPicked((cur) => (checked ? cur.filter((x) => x !== c.id) : [...cur, c.id]))}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-[border-color]',
                      checked ? 'border-[#2a6b4a] bg-white' : 'border-[#E7EAE6] bg-white hover:border-[#cfd8cf]',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0C0E0C]">{c.name}</span>
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-md border',
                        checked ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D5DAD2] text-transparent',
                      )}
                    >
                      <IconCheck className="size-3.5" strokeWidth={3} />
                    </span>
                  </button>
                )
              })}
            </div>
          )}
          {availableClients.length > 0 && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                disabled={picked.length === 0 || busy}
                onClick={confirmAdd}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3.5 text-[13px] font-bold text-[var(--admin-btn-fg)] disabled:opacity-40"
              >
                {busy ? <IconLoader2 className="size-4 animate-spin" /> : <IconPlus className="size-4" strokeWidth={2.5} />}
                Sumar {picked.length > 0 ? picked.length : ''}
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="flex w-full items-center gap-2 rounded-xl border border-dashed border-[#D5DAD2] bg-white p-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
        >
          <IconUserPlus className="size-4" strokeWidth={2} />
          Agregar atleta al programa
        </button>
      )}

      {members.length === 0 ? (
        <EmptyTab text="Todavía no hay atletas en esta cohorte." />
      ) : (
        members.map((m) => {
          const readiness = m.readiness ? readinessMeta(m.readiness) : null
          return (
            <div key={m.id} className="flex items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white p-3">
              <Avatar
                src={m.avatar_url}
                alt={m.name}
                className="size-10 rounded-full bg-[#f0f9f4] text-[13px] font-bold text-[#2a6b4a]"
              >
                {avatarInitials(m.name)}
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{m.name}</p>
                <p className="text-[12px] text-[#8A928C]">
                  {m.lastCheckinDate ? `Último check-in ${dateLabel(m.lastCheckinDate)}` : 'Sin check-in aún'}
                  {m.target_category ? ` · ${m.target_category}` : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {m.openAlerts > 0 && <Pill className="bg-[#fff7ed] text-[#c2410c]">{m.openAlerts}</Pill>}
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: readiness ? readiness.dot : '#D5DAD2' }}
                />
                <button
                  type="button"
                  onClick={() => onRemoveMember(m.id)}
                  title="Sacar del programa"
                  className="flex size-7 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                >
                  <IconX className="size-4" strokeWidth={2} />
                </button>
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}

// ── Plan semanal ─────────────────────────────────────────────────────────────────

function PlanTab({
  detail,
  editing,
  routines,
  actions,
}: {
  detail: ProgramDetail
  editing: boolean
  routines: RoutineRow[]
  actions: DetailActions
}) {
  const sessionsByWeek = React.useMemo(() => {
    const map = new Map<string, ProgramSessionRow[]>()
    for (const s of detail.sessions) {
      if (!s.week_id) continue
      const arr = map.get(s.week_id) ?? []
      arr.push(s)
      map.set(s.week_id, arr)
    }
    return map
  }, [detail.sessions])

  if (detail.weeks.length === 0 && !editing) {
    return (
      <EmptyTab text="Este programa arrancó vacío. Tocá “Editar” para armar las semanas y sesiones." />
    )
  }

  return (
    <div className="space-y-2.5">
      {detail.weeks.map((week) => {
        const sessions = (sessionsByWeek.get(week.id) ?? []).sort((a, b) => a.order_index - b.order_index)
        const isCurrent = week.week_index === detail.currentWeek
        const phase = (week as { metadata?: { phase?: Phase } }).metadata?.phase
        return (
          <div
            key={week.id}
            className={cn(
              'rounded-xl border p-3.5',
              isCurrent ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <p className="text-[14px] font-bold text-[#0C0E0C]">Semana {week.week_index}</p>
                {isCurrent && (
                  <span className="rounded-full bg-[#2a6b4a] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    En curso
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {phase && (
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', phaseMeta(phase).className)}>
                    {phaseLabel(phase)}
                  </span>
                )}
                {editing && (
                  <button
                    type="button"
                    onClick={() => actions.deleteWeek(week.id)}
                    title="Borrar semana"
                    className="flex size-7 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c]"
                  >
                    <IconTrash className="size-4" strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>

            {editing ? (
              <input
                key={`focus-${week.id}`}
                defaultValue={week.focus ?? ''}
                onBlur={(e) => {
                  if (e.target.value !== (week.focus ?? '')) actions.updateWeekFocus(week.id, e.target.value)
                }}
                placeholder="Foco de la semana…"
                className="mt-2 h-9 w-full rounded-lg border border-[#E7EAE6] bg-white px-2.5 text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            ) : (
              week.focus && <p className="mt-1 text-[12px] text-[#667069]">{week.focus}</p>
            )}

            <div className="mt-2.5 grid gap-1.5">
              {sessions.length === 0 && !editing ? (
                <p className="text-[12px] italic text-[#8A928C]">Sin sesiones.</p>
              ) : (
                sessions.map((s) =>
                  editing ? (
                    <SessionEditor key={s.id} session={s} routines={routines} actions={actions} />
                  ) : (
                    <SessionRow key={s.id} session={s} routines={routines} />
                  ),
                )
              )}
              {editing && (
                <button
                  type="button"
                  onClick={() => actions.addSession(week.id, sessions.length)}
                  className="flex items-center gap-1.5 rounded-lg border border-dashed border-[#D5DAD2] px-3 py-2 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
                >
                  <IconPlus className="size-3.5" strokeWidth={2.5} /> Agregar sesión
                </button>
              )}
            </div>
          </div>
        )
      })}

      {editing && (
        <button
          type="button"
          onClick={() => actions.addWeek()}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D5DAD2] bg-white p-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
        >
          <IconPlus className="size-4" strokeWidth={2.5} /> Agregar semana {detail.weeks.length + 1}
        </button>
      )}
    </div>
  )
}

function routineName(routines: RoutineRow[], id: string | null): string | null {
  if (!id) return null
  return routines.find((r) => r.id === id)?.name ?? null
}

function SessionRow({ session, routines }: { session: ProgramSessionRow; routines: RoutineRow[] }) {
  const linked = routineName(routines, session.routine_id)
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-[#FAFBF8] px-3 py-2 ring-1 ring-[#E7EAE6]">
      <SessionTypeIcon type={session.session_type} className="size-4 text-[#2a6b4a]" />
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0C0E0C]">{session.title}</span>
      {linked ? (
        <a
          href={`/blox/admin/rutinas/${session.routine_id}`}
          className="inline-flex items-center gap-1 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a] hover:underline"
        >
          <IconLink className="size-3" strokeWidth={2} />
          <span className="max-w-[120px] truncate">{linked}</span>
          <IconExternalLink className="size-3" strokeWidth={2} />
        </a>
      ) : (
        <span className="hidden text-[11px] font-semibold text-[#8A928C] sm:inline">
          {sessionTypeLabel(session.session_type)}
        </span>
      )}
      <IntensityDot intensity={session.intensity} />
    </div>
  )
}

function SessionEditor({
  session,
  routines,
  actions,
}: {
  session: ProgramSessionRow
  routines: RoutineRow[]
  actions: DetailActions
}) {
  const selectCls =
    'h-8 rounded-lg border border-[#E7EAE6] bg-white px-2 text-[12px] font-semibold text-[#0C0E0C] outline-none focus:border-[#2a6b4a]'
  return (
    <div className="rounded-lg border border-[#E7EAE6] bg-white p-2.5">
      <div className="flex items-center gap-2">
        <input
          key={`title-${session.id}`}
          defaultValue={session.title}
          onBlur={(e) => {
            if (e.target.value.trim() && e.target.value !== session.title)
              actions.updateSession(session.id, { title: e.target.value.trim() })
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-[#E7EAE6] bg-white px-2.5 text-[13px] font-semibold text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
        />
        <button
          type="button"
          onClick={() => actions.deleteSession(session.id)}
          title="Borrar sesión"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c]"
        >
          <IconTrash className="size-4" strokeWidth={2} />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select
          value={session.session_type}
          onChange={(e) => actions.updateSession(session.id, { session_type: e.target.value as SessionType })}
          className={selectCls}
        >
          {SESSION_TYPES.map((t) => (
            <option key={t} value={t}>
              {sessionTypeLabel(t)}
            </option>
          ))}
        </select>
        <select
          value={session.intensity ?? ''}
          onChange={(e) =>
            actions.updateSession(session.id, {
              intensity: (e.target.value || null) as Intensity | null,
            })
          }
          className={selectCls}
        >
          <option value="">Intensidad</option>
          {INTENSITIES.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
        <select
          value={session.routine_id ?? ''}
          onChange={(e) => actions.linkRoutine(session.id, e.target.value || null)}
          className={cn(selectCls, 'min-w-0 max-w-[180px]')}
        >
          <option value="">Sin rutina</option>
          {routines.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        {session.routine_id && (
          <a
            href={`/blox/admin/rutinas/${session.routine_id}`}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2a6b4a] hover:underline"
          >
            ver ejercicios <IconExternalLink className="size-3" strokeWidth={2} />
          </a>
        )}
      </div>
    </div>
  )
}

// ── Alertas ──────────────────────────────────────────────────────────────────────

const alertLabels: Record<ProgramAlertRow['alert_type'], string> = {
  missed_checkin: 'No respondió el check-in',
  low_adherence: 'Baja adherencia',
  high_fatigue: 'Fatiga alta',
  pain: 'Dolor reportado',
  taper: 'Ajuste de taper',
  payment: 'Pago pendiente',
  coach_note: 'Nota del coach',
}

function AlertasTab({
  alerts,
  onResolve,
}: {
  alerts: ProgramAlertRow[]
  onResolve: (id: string) => void
}) {
  if (alerts.length === 0) {
    return <EmptyTab text="Sin alertas abiertas. La cohorte viene en verde." />
  }
  const sevStyle = {
    high: 'bg-[#fef2f2] text-[#b91c1c]',
    medium: 'bg-[#fff7ed] text-[#c2410c]',
    low: 'bg-[#f1f5f9] text-[#475569]',
  } as const
  return (
    <div className="space-y-2">
      {alerts.map((a) => (
        <div key={a.id} className="flex items-start gap-3 rounded-xl border border-[#E7EAE6] bg-white p-3">
          <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg', sevStyle[a.severity])}>
            <IconAlertTriangle className="size-4" strokeWidth={2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-[#0C0E0C]">{a.title}</p>
            <p className="text-[12px] text-[#667069]">
              {alertLabels[a.alert_type]} · {dateLabel(a.created_at.slice(0, 10))}
            </p>
            {a.body && <p className="mt-1 text-[12px] text-[#667069]">{a.body}</p>}
          </div>
          <button
            type="button"
            onClick={() => onResolve(a.id)}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#E7EAE6] bg-white px-2.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            <IconCheck className="size-3.5" strokeWidth={2.5} /> Resolver
          </button>
        </div>
      ))}
    </div>
  )
}

// ── Reporte ──────────────────────────────────────────────────────────────────────

function ReporteTab({
  detail,
  generating,
  onGenerate,
}: {
  detail: ProgramDetail
  generating: boolean
  onGenerate: () => void
}) {
  const resolved = detail.alerts.filter((a) => a.status === 'resolved').length
  const finished = detail.currentWeek >= detail.duration_weeks

  if (detail.hasFinalReport) {
    return (
      <div className="rounded-2xl border border-[#E7EAE6] bg-white p-5">
        <div className="flex items-center gap-2 text-[#2a6b4a]">
          <IconCheck className="size-5" strokeWidth={2.5} />
          <p className="text-[15px] font-bold text-[#0C0E0C]">Reporte de cierre generado</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <RecapTile label="Atletas" value={String(detail.athleteCount)} />
          <RecapTile label="Semanas" value={String(detail.duration_weeks)} />
          <RecapTile label="Alertas resueltas" value={String(resolved)} />
          <RecapTile label="Sesiones" value={String(detail.sessions.length)} />
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] p-6 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
        <IconSparkles className="size-6" strokeWidth={1.75} />
      </div>
      <h3 className="mt-3 text-[16px] font-bold text-[#0C0E0C]">Recap de cierre</h3>
      <p className="mx-auto mt-1 max-w-md text-[13px] leading-relaxed text-[#667069]">
        {finished
          ? 'El programa llegó al final. Generá el recap para cerrar el ciclo con la cohorte.'
          : 'Cuando el programa termine vas a poder generar el recap. Ya podés adelantarlo si querés.'}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <RecapTile label="Atletas" value={String(detail.athleteCount)} />
        <RecapTile label="Semanas" value={String(detail.duration_weeks)} />
        <RecapTile label="Alertas resueltas" value={String(resolved)} />
        <RecapTile label="Sesiones" value={String(detail.sessions.length)} />
      </div>
      <button
        type="button"
        onClick={onGenerate}
        disabled={generating}
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
      >
        {generating ? <IconLoader2 className="size-4 animate-spin" /> : <IconClipboardCheck className="size-4" strokeWidth={2} />}
        Generar recap de cierre
      </button>
    </div>
  )
}

function RecapTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E7EAE6] bg-white p-3 text-left">
      <p className="text-[20px] font-bold leading-none text-[#0C0E0C]">{value}</p>
      <p className="mt-1 text-[11px] font-semibold uppercase text-[#8A928C]">{label}</p>
    </div>
  )
}

// ── Compartido ───────────────────────────────────────────────────────────────────

function EmptyTab({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] p-8 text-center text-[13px] text-[#667069]">
      {text}
    </div>
  )
}
