'use client'

import * as React from 'react'
import {
  IconAlertTriangle,
  IconCalendarStats,
  IconCheck,
  IconClipboardCheck,
  IconDotsVertical,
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
import { useCoach } from '@/components/blox-admin/coach-context'
import {
  dateLabel,
  daysUntil,
  statusLabel,
  verticalFor,
  type Phase,
} from '@/lib/blox-admin/program-templates'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import { getFullRoutine, type RoutineRow } from '@/lib/supabase/routinesRepo'
import type {
  ProgramDetail,
  ProgramAlertRow,
  ProgramMemberRow,
  SessionPatch,
} from '@/lib/supabase/programsRepo'
import { Pill, ProgressBar, font, readinessMeta } from './ui'
import { ProgramaAgenda, type AgendaSession, type AgendaWeek } from './programa-agenda'
import { SessionSheet } from './session-sheet'

type Tab = 'agenda' | 'atletas' | 'alertas' | 'reporte'

export type DetailActions = {
  addWeek: () => Promise<void>
  updateWeekFocus: (weekId: string, focus: string) => Promise<void>
  deleteWeek: (weekId: string) => Promise<void>
  addSession: (weekId: string, day: number | null) => Promise<void>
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
  { id: 'agenda', label: 'Agenda', icon: IconCalendarStats },
  { id: 'atletas', label: 'Atletas', icon: IconUsers },
  { id: 'alertas', label: 'Alertas', icon: IconAlertTriangle },
  { id: 'reporte', label: 'Reporte', icon: IconClipboardCheck },
]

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
  const [tab, setTab] = React.useState<Tab>('agenda')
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
                className="flex size-11 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#667069] transition-colors hover:bg-[#FAFBFA]"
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
                      className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBFA]"
                    >
                      <IconPencil className="size-4 text-[#667069]" strokeWidth={2} /> Renombrar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        void actions.toggleArchive()
                      }}
                      className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBFA]"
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
                      className="flex min-h-11 w-full items-center gap-2.5 px-4 py-2.5 text-left text-[14px] font-semibold text-[#b91c1c] hover:bg-[#fef2f2]"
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
                  'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold transition-[background,color]',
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
      </div>

      {tab === 'atletas' && (
        <AtletasTab
          members={detail.members}
          availableClients={availableClients}
          onAddMembers={actions.addMembers}
          onRemoveMember={actions.removeMember}
        />
      )}
      {tab === 'agenda' && <AgendaTab detail={detail} routines={routines} actions={actions} />}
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
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA]"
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
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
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
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBFA]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void actions.deleteProgram()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#991b1b]"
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
            <button
              type="button"
              onClick={() => setPicking(false)}
              aria-label="Cerrar selector de atletas"
              className="flex size-11 items-center justify-center rounded-xl text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
            >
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
                      'flex min-h-11 w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-[border-color]',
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
                className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3.5 text-[13px] font-bold text-[var(--admin-btn-fg)] disabled:opacity-40"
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
                  aria-label={`Sacar a ${m.name} del programa`}
                  className="flex size-11 items-center justify-center rounded-lg text-[#8A928C] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c]"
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

// ── Agenda semana × día ──────────────────────────────────────────────────────────

function AgendaTab({
  detail,
  routines,
  actions,
}: {
  detail: ProgramDetail
  routines: RoutineRow[]
  actions: DetailActions
}) {
  const { supabase } = useCoach()
  const [openSessionId, setOpenSessionId] = React.useState<string | null>(null)

  const weeks: AgendaWeek[] = React.useMemo(
    () =>
      detail.weeks.map((w) => ({
        id: w.id,
        week_index: w.week_index,
        starts_on: w.starts_on,
        focus: w.focus,
        phase: (w as { metadata?: { phase?: Phase } }).metadata?.phase ?? null,
      })),
    [detail.weeks],
  )

  const sessions: AgendaSession[] = React.useMemo(
    () =>
      detail.sessions
        .filter((s) => s.week_id)
        .map((s) => ({
          id: s.id,
          week_id: s.week_id as string,
          title: s.title,
          session_type: s.session_type,
          intensity: s.intensity,
          day_of_week: s.day_of_week ?? null,
          order_index: s.order_index,
          routine_id: s.routine_id,
          notes: s.notes,
        })),
    [detail.sessions],
  )

  const openSession = sessions.find((s) => s.id === openSessionId) ?? null
  const openSessionWeek = openSession
    ? weeks.find((w) => w.id === openSession.week_id) ?? null
    : null

  const callbacks = React.useMemo(
    () => ({
      onOpenSession: (s: AgendaSession) => setOpenSessionId(s.id),
      onAddSession: (weekId: string, day: number) => {
        void actions.addSession(weekId, day)
      },
      onAddWeek: () => {
        void actions.addWeek()
      },
      onDeleteWeek: (weekId: string) => {
        void actions.deleteWeek(weekId)
      },
      onWeekFocus: (weekId: string, focus: string) => {
        void actions.updateWeekFocus(weekId, focus)
      },
    }),
    [actions],
  )

  return (
    <>
      {weeks.length === 0 ? (
        <EmptyTab text="Este programa arranca vacío: agregá la primera semana y armá la agenda." />
      ) : null}
      <ProgramaAgenda
        weeks={weeks}
        sessions={sessions}
        currentWeek={detail.currentWeek}
        routines={routines}
        callbacks={callbacks}
      />
      {openSession && (
        <SessionSheet
          session={openSession}
          week={openSessionWeek}
          routines={routines}
          loadFullRoutine={(id) => getFullRoutine(supabase, id)}
          onClose={() => setOpenSessionId(null)}
          onPatch={(patch) => void actions.updateSession(openSession.id, patch)}
          onDelete={() => {
            setOpenSessionId(null)
            void actions.deleteSession(openSession.id)
          }}
          onLinkRoutine={(routineId) => void actions.linkRoutine(openSession.id, routineId)}
        />
      )}
    </>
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
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg border border-[#E7EAE6] bg-white px-2.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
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
