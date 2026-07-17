'use client'

import * as React from 'react'
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCalendarEvent,
  IconCalendarStats,
  IconChevronRight,
  IconClipboardCheck,
  IconFlag,
  IconPlus,
  IconSparkles,
  IconTargetArrow,
  IconUsers,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { dateLabel, daysUntil, statusLabel, verticalFor } from '@/lib/blox-admin/program-templates'
import type { ProgramEventRow, ProgramOverview } from '@/lib/supabase/programsRepo'
import type { TesteoListItem } from '@/lib/supabase/testeosRepo'
import { MetricCard, Pill, ProgressBar, font, readinessMeta } from './ui'

function fmtShortDate(iso: string): string {
  try {
    return new Date(`${iso}T00:00:00`).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  } catch {
    return iso
  }
}

type AttentionItem = {
  id: string
  programId: string
  tone: 'red' | 'amber' | 'blue'
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  subtitle: string
}

/** Deriva la cola de atención desde los agregados de cada programa. */
function buildAttentionQueue(programs: ProgramOverview[]): AttentionItem[] {
  const items: AttentionItem[] = []
  for (const p of programs) {
    if (p.status !== 'active') continue

    if (p.highAlertCount > 0) {
      items.push({
        id: `${p.id}-alert`,
        programId: p.id,
        tone: 'red',
        icon: IconAlertTriangle,
        title: `${p.highAlertCount} ${p.highAlertCount === 1 ? 'atleta' : 'atletas'} en rojo`,
        subtitle: p.name,
      })
    }

    const closing = daysUntil(p.target_date)
    if (p.currentWeek >= p.duration_weeks - 1 && closing <= 14 && closing >= 0 && !p.hasFinalReport) {
      items.push({
        id: `${p.id}-report`,
        programId: p.id,
        tone: 'amber',
        icon: IconClipboardCheck,
        title: 'Por cerrar sin reporte final',
        subtitle: `${p.name} · cierra ${closing === 0 ? 'hoy' : `en ${closing} días`}`,
      })
    }

    const nextWeek = p.currentWeek + 1
    if (nextWeek <= p.duration_weeks && p.weeksPlanned < nextWeek) {
      items.push({
        id: `${p.id}-planning`,
        programId: p.id,
        tone: 'blue',
        icon: IconCalendarStats,
        title: `Semana ${nextWeek} sin sesiones`,
        subtitle: `${p.name} · planificá antes de que arranque`,
      })
    }
  }
  const order = { red: 0, amber: 1, blue: 2 } as const
  return items.sort((a, b) => order[a.tone] - order[b.tone])
}

const toneStyles = {
  red: 'bg-[#fef2f2] text-[#b91c1c]',
  amber: 'bg-[#fff7ed] text-[#c2410c]',
  blue: 'bg-[#eff6ff] text-[#1d4ed8]',
} as const

function AttentionRow({ item, onClick }: { item: AttentionItem; onClick: () => void }) {
  const Icon = item.icon
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg border border-[#E7EAE6] bg-white p-3 text-left transition-[border-color,transform] hover:border-[#cfd8cf] active:scale-[0.99]"
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', toneStyles[item.tone])}>
        <Icon className="size-4" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold text-[#0C0E0C]">{item.title}</span>
        <span className="block truncate text-[12px] text-[#667069]">{item.subtitle}</span>
      </span>
      <IconChevronRight className="size-5 shrink-0 text-[#8A928C]" />
    </button>
  )
}

function ProgramCard({ program, onSelect }: { program: ProgramOverview; onSelect: () => void }) {
  const readiness = readinessMeta(program.readiness)
  const pct = program.duration_weeks > 0 ? (program.currentWeek / program.duration_weeks) * 100 : 0
  const closing = program.target_date ? daysUntil(program.target_date) : null

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full rounded-xl border border-[#E7EAE6] bg-white p-4 text-left transition-[border-color,transform] hover:border-[#cfd8cf] active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{program.name}</p>
          <p className="mt-1 text-[12px] text-[#667069]">
            {verticalFor(program.vertical).label}
            {program.event ? ` · ${program.event.city ?? program.event.name}` : ' · Por bloques'}
          </p>
        </div>
        <IconChevronRight className="size-5 shrink-0 text-[#8A928C]" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
        <div>
          <p className="font-bold text-[#0C0E0C]">{program.athleteCount}</p>
          <p className="text-[#8A928C]">atletas</p>
        </div>
        <div>
          <p className="font-bold text-[#0C0E0C]">Sem. {Math.max(1, program.currentWeek)}</p>
          <p className="text-[#8A928C]">de {program.duration_weeks}</p>
        </div>
        <div>
          <p className="font-bold text-[#0C0E0C]">
            {closing != null && closing >= 0 ? `${closing}d` : '—'}
          </p>
          <p className="text-[#8A928C]">al cierre</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <ProgressBar value={pct} />
        <div className="flex flex-wrap items-center gap-2">
          <Pill className={readiness.className}>{readiness.label}</Pill>
          <Pill className="bg-[#FAFBF8] text-[#667069]">{statusLabel(program.status)}</Pill>
          {program.openAlertCount > 0 && (
            <Pill className="bg-[#fff7ed] text-[#c2410c]">{program.openAlertCount} alertas</Pill>
          )}
        </div>
      </div>
    </button>
  )
}

function EventCard({ event, onSelect }: { event: ProgramEventRow; onSelect: () => void }) {
  const d = daysUntil(event.event_date)
  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full rounded-lg border border-[#E7EAE6] bg-white p-3 text-left transition-[border-color,transform] hover:border-[#cfd8cf] active:scale-[0.99]"
    >
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a]">
          <IconCalendarEvent className="size-4" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{event.name}</p>
          <p className="mt-0.5 truncate text-[12px] text-[#667069]">
            {dateLabel(event.event_date)}
            {event.city ? ` · ${event.city}` : ''}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#8A928C]">
            {d <= 0 ? 'Esta semana' : `En ${d} días`}
          </p>
        </div>
      </div>
    </button>
  )
}

export function ProgramasHome({
  programs,
  events,
  onOpenProgram,
  onCreate,
  onCreateFromEvent,
  testeos,
  onOpenTesteo,
}: {
  programs: ProgramOverview[]
  events: ProgramEventRow[]
  onOpenProgram: (id: string) => void
  onCreate: () => void
  onCreateFromEvent: (event: ProgramEventRow) => void
  testeos: TesteoListItem[]
  onOpenTesteo: (id: string) => void
}) {
  const queue = React.useMemo(() => buildAttentionQueue(programs), [programs])

  const activeCount = programs.filter((p) => p.status === 'active').length
  const athleteTotal = programs.reduce((t, p) => t + p.athleteCount, 0)
  const alertTotal = programs.reduce((t, p) => t + p.openAlertCount, 0)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-5 sm:px-6" style={font}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-bold text-[#0C0E0C]">Planificaciones</h1>
            <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-bold uppercase text-[#2a6b4a]">
              Superadmin
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#667069]">
            Armás testeos y programas para tus grupos de atletas, con seguimiento real.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
        >
          <IconPlus className="size-4" strokeWidth={2.5} />
          Nueva planificación
        </button>
      </div>

      {programs.length === 0 && testeos.length === 0 ? (
        <EmptyState onCreate={onCreate} />
      ) : (
        <>
          {programs.length > 0 && (
          <>
          <div className="grid grid-cols-3 gap-3">
            <MetricCard label="Activos" value={String(activeCount)} icon={IconCalendarStats} />
            <MetricCard label="Atletas" value={String(athleteTotal)} icon={IconUsers} />
            <MetricCard label="Alertas" value={String(alertTotal)} icon={IconAlertTriangle} />
          </div>

          {queue.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-bold text-[#0C0E0C]">Requiere atención</h2>
                <span className="rounded-full bg-[#fef2f2] px-2 py-0.5 text-[11px] font-bold text-[#b91c1c]">
                  {queue.length}
                </span>
              </div>
              <div className="grid gap-2">
                {queue.map((item) => (
                  <AttentionRow key={item.id} item={item} onClick={() => onOpenProgram(item.programId)} />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-[16px] font-bold text-[#0C0E0C]">Mis programas</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {programs.map((program) => (
                <ProgramCard key={program.id} program={program} onSelect={() => onOpenProgram(program.id)} />
              ))}
            </div>
          </section>
          </>
          )}

          {testeos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-[16px] font-bold text-[#0C0E0C]">Testeos</h2>
              <div className="grid gap-2.5">
                {testeos.map((t) => (
                  <TesteoRow key={t.id} testeo={t} onClick={() => onOpenTesteo(t.id)} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {events.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-[16px] font-bold text-[#0C0E0C]">
              <IconFlag className="size-4 text-[#2a6b4a]" strokeWidth={2} /> Próximos eventos
            </h2>
            <span className="text-[12px] font-semibold text-[#8A928C]">tocá para preparar</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {events.slice(0, 6).map((event) => (
              <EventCard key={event.id} event={event} onSelect={() => onCreateFromEvent(event)} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

const TESTEO_DISCIPLINE_LABEL: Record<string, string> = {
  strength: 'Fuerza',
  benchmark: 'CrossFit',
  hyrox: 'HYROX',
  endurance: 'Resistencia',
  campo: 'Físico',
}

function TesteoRow({ testeo, onClick }: { testeo: TesteoListItem; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-xl border border-[#E7EAE6] bg-white px-5 py-4 text-left transition-colors hover:border-[#c9d3cc] hover:bg-[#FAFBFA]"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
        <IconTargetArrow className="size-5" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{testeo.name}</p>
          {testeo.discipline && (
            <span className="shrink-0 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[11px] font-bold text-[#2a6b4a]">
              {TESTEO_DISCIPLINE_LABEL[testeo.discipline] ?? 'Testeo'}
            </span>
          )}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-[#8A928C]">
          <IconCalendarEvent className="size-3.5" /> {fmtShortDate(testeo.scheduled_date)}
          <span className="text-[#C4CBC2]">·</span>
          {testeo.movementCount} ej.
          <span className="text-[#C4CBC2]">·</span>
          {testeo.athleteCount} {testeo.athleteCount === 1 ? 'atleta' : 'atletas'}
        </p>
      </div>
      <IconChevronRight className="size-5 shrink-0 text-[#B4BBB2]" />
    </button>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] p-8 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
        <IconSparkles className="size-6" strokeWidth={1.75} />
      </div>
      <h2 className="mt-4 text-[18px] font-bold text-[#0C0E0C]">Creá tu primer programa</h2>
      <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-[#667069]">
        Elegí una vertical, un objetivo con o sin evento, sumá a tus atletas y Blox arma el esqueleto de semanas y
        sesiones. Vos ajustás lo que quieras.
      </p>
      <button
        type="button"
        onClick={onCreate}
        className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
      >
        Empezar
        <IconArrowRight className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  )
}
