'use client'

/**
 * Home de Planificaciones.
 *
 * Pantalla simple: si no hay ninguna planificación → empty state. Si hay,
 * una carta por tipo (Testeos / Programas) que abre el listado de ese tipo.
 * Los listados viven en sus propias vistas — acá no se lista nada.
 */

import * as React from 'react'
import {
  IconAlertTriangle,
  IconCalendarStats,
  IconChevronRight,
  IconClipboardCheck,
  IconPlus,
  IconSparkles,
  IconTargetArrow,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { daysUntil, statusLabel, verticalFor } from '@/lib/blox-admin/program-templates'
import type { ProgramOverview } from '@/lib/supabase/programsRepo'
import type { TesteoListItem } from '@/lib/supabase/testeosRepo'
import { Pill, ProgressBar, font, readinessMeta } from './ui'
import { PlanPathCard, planPathOptions, type PlanPath } from './planificacion-chooser'

// ═══════════════════════════════════════════════════════════════════════════
// Home: cartas por tipo
// ═══════════════════════════════════════════════════════════════════════════

export function ProgramasHome({
  programs,
  testeos,
  onCreate,
  onPickPath,
  onOpenTesteos,
  onOpenProgramas,
}: {
  programs: ProgramOverview[]
  testeos: TesteoListItem[]
  onCreate: () => void
  onPickPath: (path: PlanPath) => void
  onOpenTesteos: () => void
  onOpenProgramas: () => void
}) {
  const hasAny = programs.length > 0 || testeos.length > 0

  return (
    <div className="flex w-full flex-col gap-5 p-5 pb-12 md:p-6" style={font}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-bold text-[#0C0E0C]">Planificaciones</h1>
            <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-bold uppercase text-[#2a6b4a]">
              Superadmin
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#667069]">
            Programas y testeos de tus atletas, en un solo lugar.
          </p>
        </div>
        {hasAny && (
          <button
            type="button"
            onClick={onCreate}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
          >
            <IconPlus className="size-4" strokeWidth={2.5} />
            Nueva planificación
          </button>
        )}
      </div>

      {!hasAny ? (
        <EmptyState onPickPath={onPickPath} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {testeos.length > 0 && (
            <CategoryCard
              icon={IconTargetArrow}
              label="Testeos"
              count={testeos.length}
              desc="Jornadas de evaluación y marcas de tus grupos."
              onClick={onOpenTesteos}
            />
          )}
          {programs.length > 0 && (
            <CategoryCard
              icon={IconCalendarStats}
              label="Programas"
              count={programs.length}
              desc="Preparaciones hacia un objetivo con fecha."
              onClick={onOpenProgramas}
            />
          )}
        </div>
      )}
    </div>
  )
}

function CategoryCard({
  icon: Icon,
  label,
  count,
  desc,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  label: string
  count: number
  desc: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-4 rounded-xl border border-[#E7EAE6] bg-white p-5 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
        <Icon className="size-6" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[16px] font-bold text-[#0C0E0C]">
          {label}
          <span className="rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[12px] font-bold text-[#2a6b4a]">
            {count}
          </span>
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-[#8A928C]">{desc}</p>
      </div>
      <IconChevronRight className="size-5 shrink-0 self-center text-[#B4BBB2]" />
    </button>
  )
}

function EmptyState({ onPickPath }: { onPickPath: (path: PlanPath) => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] p-6 sm:p-8">
      <div className="text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
          <IconSparkles className="size-6" strokeWidth={1.75} />
        </div>
        <h2 className="mt-4 text-[18px] font-bold text-[#0C0E0C]">Tu primera planificación</h2>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-[#667069]">
          Elegí cómo empezar: un programa desde cero, una base de Blox AI o un testeo para medir
          a tu grupo.
        </p>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {planPathOptions().map((o) => (
          <PlanPathCard key={o.key} option={o} onClick={() => onPickPath(o.key)} />
        ))}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// Listado de programas (vista propia, se entra desde la carta "Programas")
// ═══════════════════════════════════════════════════════════════════════════

export function ProgramasListView({
  programs,
  onOpenProgram,
}: {
  programs: ProgramOverview[]
  onOpenProgram: (id: string) => void
}) {
  const queue = React.useMemo(() => buildAttentionQueue(programs), [programs])

  return (
    <div className="flex w-full flex-col gap-5 p-5 pb-12 md:p-6" style={font}>
      <div>
        <h1 className="text-[24px] font-bold text-[#0C0E0C]">Programas</h1>
        <p className="mt-1 text-[14px] text-[#8A928C]">
          {programs.length} {programs.length === 1 ? 'programa' : 'programas'}
        </p>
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

      <div className="grid gap-3 sm:grid-cols-2">
        {programs.map((program) => (
          <ProgramCard key={program.id} program={program} onSelect={() => onOpenProgram(program.id)} />
        ))}
      </div>
    </div>
  )
}

// ── Cola de atención ─────────────────────────────────────────────────────────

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
