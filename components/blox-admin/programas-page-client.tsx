'use client'

import * as React from 'react'
import { IconLock, IconLoader2, IconDatabaseOff } from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import {
  ProgramsSchemaMissingError,
  createCoachEvent,
  createProgram,
  createProgramSummaryReport,
  getProgramDetail,
  listProgramsOverview,
  listUpcomingEvents,
  resolveAlert,
  type ProgramDetail,
  type ProgramEventRow,
  type ProgramOverview,
} from '@/lib/supabase/programsRepo'
import { ProgramasHome } from '@/components/blox-admin/programas/programas-home'
import { ProgramaWizard, type WizardPrefill, type WizardResult } from '@/components/blox-admin/programas/programa-wizard'
import { ProgramaDetalle } from '@/components/blox-admin/programas/programa-detalle'
import { font } from '@/components/blox-admin/programas/ui'

type View = 'home' | 'create' | 'detail'

export function ProgramasPageClient() {
  const { trainerId, supabase, is_superadmin } = useCoach()

  const [view, setView] = React.useState<View>('home')
  const [loading, setLoading] = React.useState(true)
  const [schemaMissing, setSchemaMissing] = React.useState(false)

  const [programs, setPrograms] = React.useState<ProgramOverview[]>([])
  const [events, setEvents] = React.useState<ProgramEventRow[]>([])
  const [clients, setClients] = React.useState<ClientRow[]>([])

  const [prefill, setPrefill] = React.useState<WizardPrefill | undefined>(undefined)
  const [submitting, setSubmitting] = React.useState(false)

  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [detail, setDetail] = React.useState<ProgramDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [generatingReport, setGeneratingReport] = React.useState(false)

  const refreshOverview = React.useCallback(async () => {
    try {
      const [progs, evs] = await Promise.all([
        listProgramsOverview(supabase, trainerId),
        listUpcomingEvents(supabase),
      ])
      setPrograms(progs)
      setEvents(evs)
    } catch (err) {
      if (err instanceof ProgramsSchemaMissingError) setSchemaMissing(true)
      else console.error('[programas] refresh', err)
    }
  }, [supabase, trainerId])

  React.useEffect(() => {
    if (!is_superadmin) {
      setLoading(false)
      return
    }
    let alive = true
    ;(async () => {
      setLoading(true)
      try {
        const [progs, evs, cls] = await Promise.all([
          listProgramsOverview(supabase, trainerId),
          listUpcomingEvents(supabase),
          listClientsByTrainer(supabase, trainerId).catch(() => [] as ClientRow[]),
        ])
        if (!alive) return
        setPrograms(progs)
        setEvents(evs)
        setClients(cls)
      } catch (err) {
        if (!alive) return
        if (err instanceof ProgramsSchemaMissingError) setSchemaMissing(true)
        else console.error('[programas] load', err)
      } finally {
        if (alive) setLoading(false)
      }
    })()
    return () => {
      alive = false
    }
  }, [is_superadmin, supabase, trainerId])

  const loadDetail = React.useCallback(
    async (id: string) => {
      setDetailLoading(true)
      try {
        const d = await getProgramDetail(supabase, id)
        setDetail(d)
      } catch (err) {
        console.error('[programas] detail', err)
        setDetail(null)
      } finally {
        setDetailLoading(false)
      }
    },
    [supabase],
  )

  function openProgram(id: string) {
    setSelectedId(id)
    setDetail(null)
    setView('detail')
    void loadDetail(id)
  }

  function openCreate(nextPrefill?: WizardPrefill) {
    setPrefill(nextPrefill)
    setView('create')
  }

  function backToHome() {
    setView('home')
    setSelectedId(null)
    setDetail(null)
    void refreshOverview()
  }

  async function handleCreate(result: WizardResult) {
    setSubmitting(true)
    try {
      let eventId: string | null = null
      let eventDate: string | null = null
      if (result.event.kind === 'catalog') {
        eventId = result.event.id
        eventDate = result.event.date
      } else if (result.event.kind === 'custom') {
        const created = await createCoachEvent(supabase, {
          trainerId,
          name: result.event.name,
          vertical: result.vertical,
          eventDate: result.event.date,
          city: result.event.city || null,
        })
        eventId = created.id
        eventDate = created.event_date
      }

      const newId = await createProgram(supabase, {
        trainerId,
        name: result.name,
        vertical: result.vertical,
        objective: result.objective,
        durationWeeks: result.durationWeeks,
        startDate: result.startDate,
        eventId,
        eventDate,
        athleteIds: result.athleteIds,
        generateSkeleton: result.generateSkeleton,
      })

      await refreshOverview()
      openProgram(newId)
    } catch (err) {
      console.error('[programas] create', err)
      alert('No se pudo crear el programa. Revisá que la migración esté aplicada.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResolveAlert(alertId: string) {
    try {
      await resolveAlert(supabase, alertId)
      if (selectedId) await loadDetail(selectedId)
    } catch (err) {
      console.error('[programas] resolve alert', err)
    }
  }

  async function handleGenerateReport() {
    if (!detail) return
    setGeneratingReport(true)
    try {
      await createProgramSummaryReport(supabase, detail.id, {
        athletes: detail.athleteCount,
        weeks: detail.duration_weeks,
        sessions: detail.sessions.length,
        alertsResolved: detail.alerts.filter((a) => a.status === 'resolved').length,
        generatedAt: new Date().toISOString(),
      })
      await loadDetail(detail.id)
    } catch (err) {
      console.error('[programas] report', err)
    } finally {
      setGeneratingReport(false)
    }
  }

  // ── Gates ────────────────────────────────────────────────────────────────────

  if (!is_superadmin) {
    return (
      <Centered>
        <IconLock className="mx-auto size-8 text-[#2a6b4a]" strokeWidth={1.75} />
        <h1 className="mt-3 text-[18px] font-bold text-[#0C0E0C]">Programas está en testing</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
          Por ahora solo el superadmin puede probar esta capa antes de abrirla por plan.
        </p>
      </Centered>
    )
  }

  if (schemaMissing) {
    return (
      <Centered>
        <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.75} />
        <h1 className="mt-3 text-[18px] font-bold text-[#0C0E0C]">Falta correr la migración</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
          El esquema de Programas todavía no existe en esta base. Corré{' '}
          <code className="rounded bg-[#FAFBF8] px-1 py-0.5 text-[12px] text-[#0C0E0C]">
            20260714120000_programs_cohorts_foundation.sql
          </code>{' '}
          y el seed de eventos en Supabase.
        </p>
      </Centered>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center gap-2 text-[14px] text-[#8A928C]" style={font}>
        <IconLoader2 className="size-5 animate-spin" /> Cargando programas
      </div>
    )
  }

  if (view === 'create') {
    return (
      <ProgramaWizard
        clients={clients}
        events={events}
        prefill={prefill}
        submitting={submitting}
        onCancel={backToHome}
        onSubmit={handleCreate}
      />
    )
  }

  if (view === 'detail') {
    return (
      <ProgramaDetalle
        detail={detail}
        loading={detailLoading}
        generatingReport={generatingReport}
        onBack={backToHome}
        onResolveAlert={handleResolveAlert}
        onGenerateReport={handleGenerateReport}
      />
    )
  }

  return (
    <ProgramasHome
      programs={programs}
      events={events}
      onOpenProgram={openProgram}
      onCreate={() => openCreate()}
      onCreateFromEvent={(event) => openCreate({ vertical: event.vertical, event })}
    />
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4" style={font}>
      <div className="max-w-sm rounded-lg border border-[#E7EAE6] bg-white p-6 text-center">{children}</div>
    </div>
  )
}
