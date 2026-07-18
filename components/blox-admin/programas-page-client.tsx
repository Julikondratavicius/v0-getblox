'use client'

import * as React from 'react'
import { IconLock, IconLoader2, IconDatabaseOff } from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'
import { listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { addDaysISO } from '@/lib/blox-admin/program-templates'
import {
  ProgramsSchemaMissingError,
  addProgramMembers,
  addProgramSession,
  addProgramWeek,
  createCoachEvent,
  createProgram,
  createProgramSummaryReport,
  deleteProgramSession,
  deleteProgramWeek,
  getProgramDetail,
  linkRoutineToSession,
  listProgramsOverview,
  listUpcomingEvents,
  removeProgramMember,
  resolveAlert,
  updateProgramName,
  updateProgramSession,
  updateProgramStatus,
  updateProgramWeek,
  deleteProgram,
  type ProgramDetail,
  type ProgramEventRow,
  type ProgramOverview,
} from '@/lib/supabase/programsRepo'
import { ProgramasHome, ProgramasListView } from '@/components/blox-admin/programas/programas-home'
import {
  ProgramaWizard,
  type NewAthleteInput,
  type WizardPrefill,
  type WizardResult,
} from '@/components/blox-admin/programas/programa-wizard'
import { ProgramaDetalle, type DetailActions } from '@/components/blox-admin/programas/programa-detalle'
import { TesteosView } from '@/components/blox-admin/programas/testeos/testeos-view'
import { PlanificacionChooser } from '@/components/blox-admin/programas/planificacion-chooser'
import { listTesteos, type TesteoListItem } from '@/lib/supabase/testeosRepo'
import { font } from '@/components/blox-admin/programas/ui'

type View = 'home' | 'choose' | 'create' | 'detail' | 'testeos' | 'programs'

export function ProgramasPageClient() {
  const { trainerId, supabase, is_superadmin } = useCoach()

  const [view, setView] = React.useState<View>('home')
  const [loading, setLoading] = React.useState(true)
  const [schemaMissing, setSchemaMissing] = React.useState(false)

  const [programs, setPrograms] = React.useState<ProgramOverview[]>([])
  const [events, setEvents] = React.useState<ProgramEventRow[]>([])
  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [routines, setRoutines] = React.useState<RoutineRow[]>([])

  const [prefill, setPrefill] = React.useState<WizardPrefill | undefined>(undefined)
  const [submitting, setSubmitting] = React.useState(false)

  const [testeos, setTesteos] = React.useState<TesteoListItem[]>([])
  const [testeosEntry, setTesteosEntry] = React.useState<{ view: 'list' | 'create'; id?: string }>({
    view: 'list',
  })

  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [detail, setDetail] = React.useState<ProgramDetail | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [generatingReport, setGeneratingReport] = React.useState(false)

  const refreshTesteos = React.useCallback(async () => {
    try {
      setTesteos(await listTesteos(supabase, trainerId))
    } catch {
      /* tablas de testeos sin crear todavía: la home no se rompe */
    }
  }, [supabase, trainerId])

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
    void refreshTesteos()
  }, [supabase, trainerId, refreshTesteos])

  React.useEffect(() => {
    if (!is_superadmin) {
      setLoading(false)
      return
    }
    let alive = true
    ;(async () => {
      setLoading(true)
      try {
        const [progs, evs, cls, rts] = await Promise.all([
          listProgramsOverview(supabase, trainerId),
          listUpcomingEvents(supabase),
          listClientsByTrainer(supabase, trainerId).catch(() => [] as ClientRow[]),
          listRoutinesByTrainer(supabase, trainerId).catch(() => [] as RoutineRow[]),
        ])
        if (!alive) return
        setPrograms(progs)
        setEvents(evs)
        setClients(cls)
        setRoutines(rts)
        void refreshTesteos()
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
  }, [is_superadmin, supabase, trainerId, refreshTesteos])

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

  function openTesteoCreate() {
    setTesteosEntry({ view: 'create' })
    setView('testeos')
  }

  function exitTesteos() {
    setView('home')
    void refreshOverview()
  }

  function backToHome() {
    setView('home')
    setSelectedId(null)
    setDetail(null)
    void refreshOverview()
  }

  // ── Breadcrumbs del topbar (única navegación; sin back links inline) ────────
  // La vista 'testeos' setea los suyos adentro de TesteosView.
  const { setItems: setBreadcrumb } = useBreadcrumb()
  const detailName = detail?.name
  React.useEffect(() => () => setBreadcrumb([]), [setBreadcrumb])
  React.useEffect(() => {
    if (view === 'testeos') return
    const base = { label: 'Planificaciones', onClick: backToHome }
    if (view === 'choose') setBreadcrumb([base, { label: 'Nueva planificación' }])
    else if (view === 'create') setBreadcrumb([base, { label: 'Nuevo programa' }])
    else if (view === 'programs') setBreadcrumb([base, { label: 'Programas' }])
    else if (view === 'detail')
      setBreadcrumb([
        base,
        { label: 'Programas', onClick: () => setView('programs') },
        ...(detailName ? [{ label: detailName }] : []),
      ])
    else setBreadcrumb([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, detailName])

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

  async function handleCreateAthlete(input: NewAthleteInput): Promise<ClientRow | null> {
    try {
      const row: Record<string, unknown> = {
        name: input.name.trim(),
        email: input.email.trim(),
        trainer_id: trainerId,
      }
      if (input.whatsapp.trim()) row.whatsapp = input.whatsapp.trim()
      const { data, error } = await insertClientAdaptive(supabase, row)
      if (error) throw error
      const created = (Array.isArray(data) ? data[0] : data) as ClientRow | undefined
      if (!created) return null
      setClients((cur) => [created, ...cur])
      return created
    } catch (err) {
      console.error('[programas] create athlete', err)
      return null
    }
  }

  const reloadDetail = React.useCallback(async () => {
    if (selectedId) await loadDetail(selectedId)
    await refreshOverview()
  }, [selectedId, loadDetail, refreshOverview])

  const detailActions: DetailActions = React.useMemo(
    () => ({
      addWeek: async () => {
        if (!detail) return
        const nextIndex = detail.weeks.length
          ? Math.max(...detail.weeks.map((w) => w.week_index)) + 1
          : 1
        const startsOn = detail.start_date ? addDaysISO(detail.start_date, (nextIndex - 1) * 7) : null
        await addProgramWeek(supabase, detail.id, nextIndex, startsOn)
        await reloadDetail()
      },
      updateWeekFocus: async (weekId, focus) => {
        await updateProgramWeek(supabase, weekId, { focus: focus.trim() || null })
        await reloadDetail()
      },
      deleteWeek: async (weekId) => {
        await deleteProgramWeek(supabase, weekId)
        await reloadDetail()
      },
      addSession: async (weekId, orderIndex) => {
        if (!detail) return
        await addProgramSession(supabase, detail.id, weekId, {
          title: 'Nueva sesión',
          session_type: 'strength',
          order_index: orderIndex,
        })
        await reloadDetail()
      },
      updateSession: async (sessionId, patch) => {
        await updateProgramSession(supabase, sessionId, patch)
        await reloadDetail()
      },
      deleteSession: async (sessionId) => {
        await deleteProgramSession(supabase, sessionId)
        await reloadDetail()
      },
      linkRoutine: async (sessionId, routineId) => {
        await linkRoutineToSession(supabase, sessionId, routineId)
        await reloadDetail()
      },
      addMembers: async (clientIds) => {
        if (!detail) return
        await addProgramMembers(supabase, detail.id, clientIds)
        await reloadDetail()
      },
      removeMember: async (memberId) => {
        await removeProgramMember(supabase, memberId)
        await reloadDetail()
      },
      rename: async (name) => {
        if (!detail) return
        await updateProgramName(supabase, detail.id, { name })
        await reloadDetail()
      },
      toggleArchive: async () => {
        if (!detail) return
        await updateProgramStatus(supabase, detail.id, detail.status === 'archived' ? 'active' : 'archived')
        await reloadDetail()
      },
      deleteProgram: async () => {
        if (!detail) return
        await deleteProgram(supabase, detail.id)
        setView('home')
        setSelectedId(null)
        setDetail(null)
        void refreshOverview()
      },
    }),
    [detail, supabase, reloadDetail, refreshOverview],
  )

  const availableClients = React.useMemo(() => {
    if (!detail) return clients
    const memberIds = new Set(detail.members.map((m) => m.client_id))
    return clients.filter((c) => !memberIds.has(c.id))
  }, [clients, detail])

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
        onCreateAthlete={handleCreateAthlete}
      />
    )
  }

  if (view === 'detail') {
    return (
      <ProgramaDetalle
        detail={detail}
        loading={detailLoading}
        generatingReport={generatingReport}
        routines={routines}
        availableClients={availableClients}
        actions={detailActions}
        onResolveAlert={handleResolveAlert}
        onGenerateReport={handleGenerateReport}
      />
    )
  }

  if (view === 'choose') {
    return (
      <PlanificacionChooser
        onPickTesteo={openTesteoCreate}
        onPickPrograma={() => openCreate()}
      />
    )
  }

  if (view === 'testeos') {
    return (
      <TesteosView
        onExit={exitTesteos}
        initialView={testeosEntry.view}
        initialTesteoId={testeosEntry.id}
      />
    )
  }

  if (view === 'programs') {
    return (
      <ProgramasListView programs={programs} onOpenProgram={openProgram} />
    )
  }

  return (
    <ProgramasHome
      programs={programs}
      testeos={testeos}
      onCreate={() => setView('choose')}
      onOpenTesteos={() => {
        setTesteosEntry({ view: 'list' })
        setView('testeos')
      }}
      onOpenProgramas={() => setView('programs')}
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
