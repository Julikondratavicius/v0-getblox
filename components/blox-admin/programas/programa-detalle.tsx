'use client'

import * as React from 'react'
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCalendarStats,
  IconCheck,
  IconClipboardCheck,
  IconLink,
  IconLoader2,
  IconSparkles,
  IconUsers,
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
} from '@/lib/blox-admin/program-templates'
import type { ProgramDetail, ProgramAlertRow, ProgramMemberRow } from '@/lib/supabase/programsRepo'
import { IntensityDot, Pill, ProgressBar, SessionTypeIcon, font, phaseMeta, readinessMeta } from './ui'

type Tab = 'atletas' | 'plan' | 'alertas' | 'reporte'

const TABS: { id: Tab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'atletas', label: 'Atletas', icon: IconUsers },
  { id: 'plan', label: 'Plan semanal', icon: IconCalendarStats },
  { id: 'alertas', label: 'Alertas', icon: IconAlertTriangle },
  { id: 'reporte', label: 'Reporte', icon: IconClipboardCheck },
]

export function ProgramaDetalle({
  detail,
  loading,
  generatingReport,
  onBack,
  onResolveAlert,
  onGenerateReport,
}: {
  detail: ProgramDetail | null
  loading: boolean
  generatingReport: boolean
  onBack: () => void
  onResolveAlert: (alertId: string) => void
  onGenerateReport: () => void
}) {
  const [tab, setTab] = React.useState<Tab>('atletas')

  if (loading || !detail) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6" style={font}>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-bold text-[#667069] hover:text-[#0C0E0C]"
        >
          <IconArrowLeft className="size-4" strokeWidth={2.5} /> Volver
        </button>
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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-5 sm:px-6" style={font}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex h-9 w-fit items-center gap-1.5 rounded-lg px-2 text-[13px] font-bold text-[#667069] transition-colors hover:text-[#0C0E0C]"
      >
        <IconArrowLeft className="size-4" strokeWidth={2.5} /> Programas
      </button>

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
          <div className="shrink-0 text-left sm:text-right">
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

      {tab === 'atletas' && <AtletasTab members={detail.members} />}
      {tab === 'plan' && <PlanTab detail={detail} />}
      {tab === 'alertas' && <AlertasTab alerts={openAlerts} onResolve={onResolveAlert} />}
      {tab === 'reporte' && (
        <ReporteTab
          detail={detail}
          generating={generatingReport}
          onGenerate={onGenerateReport}
        />
      )}
    </div>
  )
}

// ── Atletas ─────────────────────────────────────────────────────────────────────

function AtletasTab({ members }: { members: ProgramMemberRow[] }) {
  if (members.length === 0) {
    return <EmptyTab text="Todavía no hay atletas en esta cohorte." />
  }
  return (
    <div className="space-y-2">
      {members.map((m) => {
        const readiness = m.readiness ? readinessMeta(m.readiness) : null
        return (
          <div
            key={m.id}
            className="flex items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white p-3"
          >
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
              {m.openAlerts > 0 && (
                <Pill className="bg-[#fff7ed] text-[#c2410c]">{m.openAlerts}</Pill>
              )}
              {readiness ? (
                <span className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full" style={{ backgroundColor: readiness.dot }} />
                </span>
              ) : (
                <span className="size-2.5 rounded-full bg-[#D5DAD2]" />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── Plan semanal ─────────────────────────────────────────────────────────────────

function PlanTab({ detail }: { detail: ProgramDetail }) {
  if (detail.weeks.length === 0) {
    return <EmptyTab text="Este programa arrancó vacío. Todavía no hay semanas planificadas." />
  }
  const sessionsByWeek = React.useMemo(() => {
    const map = new Map<string, typeof detail.sessions>()
    for (const s of detail.sessions) {
      if (!s.week_id) continue
      const arr = map.get(s.week_id) ?? []
      arr.push(s)
      map.set(s.week_id, arr)
    }
    return map
  }, [detail.sessions])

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
              {phase && (
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', phaseMeta(phase).className)}>
                  {phaseLabel(phase)}
                </span>
              )}
            </div>
            {week.focus && <p className="mt-1 text-[12px] text-[#667069]">{week.focus}</p>}
            <div className="mt-2.5 grid gap-1.5">
              {sessions.length === 0 ? (
                <p className="text-[12px] italic text-[#8A928C]">Sin sesiones. Planificá esta semana.</p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center gap-2.5 rounded-lg bg-[#FAFBF8] px-3 py-2 ring-1 ring-[#E7EAE6]"
                  >
                    <SessionTypeIcon type={s.session_type} className="size-4 text-[#2a6b4a]" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0C0E0C]">
                      {s.title}
                    </span>
                    <span className="hidden text-[11px] font-semibold text-[#8A928C] sm:inline">
                      {sessionTypeLabel(s.session_type)}
                    </span>
                    <IntensityDot intensity={s.intensity} />
                    {s.routine_id ? (
                      <IconLink className="size-3.5 text-[#2a6b4a]" strokeWidth={2} />
                    ) : (
                      <IconLink className="size-3.5 text-[#D5DAD2]" strokeWidth={2} />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )
      })}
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
