'use client'

/**
 * Orquestador de Planificaciones (/blox/admin/programas).
 *
 * La vista se deriva de la URL (searchParams), no de estado interno: así los
 * deep-links y el refresh funcionan, y las flechas atrás/adelante del header
 * (PanelNavProvider) registran cada paso del flujo.
 *
 *   /blox/admin/programas                 → home
 *   ?vista=nueva                          → chooser (blanco / Blox AI / testeo)
 *   ?vista=manual                         → tipo de planificación manual
 *   ?vista=galeria                        → galería de bases de Blox AI
 *   ?vista=editor[&tipo=<v>|base=<v>]     → editor único (blanco o pre-cargado)
 *   ?vista=programas                      → listado de programas
 *   ?vista=testeos[&modo=nuevo]           → testeos
 *   ?programa=<id>                        → detalle
 */

import * as React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { IconLock, IconLoader2, IconDatabaseOff } from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import type { BloxClient } from '@/lib/blox-admin/types'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { VERTICALS, addDaysISO, type ProgramVertical } from '@/lib/blox-admin/program-templates'
import {
  ProgramsSchemaMissingError,
  addProgramMembers,
  addProgramSession,
  addProgramWeek,
  createCoachEvent,
  createProgramWithPlan,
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
import { ProgramaEditor, type EditorResult } from '@/components/blox-admin/programas/programa-editor'
import { ProgramasGaleria } from '@/components/blox-admin/programas/programas-galeria'
import { ProgramaDetalle, type DetailActions } from '@/components/blox-admin/programas/programa-detalle'
import { TesteosView } from '@/components/blox-admin/programas/testeos/testeos-view'
import { PlanificacionChooser } from '@/components/blox-admin/programas/planificacion-chooser'
import { PlanificacionManualTipo } from '@/components/blox-admin/programas/planificacion-manual-tipo'
import { listTesteos, type TesteoListItem } from '@/lib/supabase/testeosRepo'
import { font } from '@/components/blox-admin/programas/ui'

type View = 'home' | 'choose' | 'manual' | 'galeria' | 'editor' | 'detail' | 'testeos' | 'programs'

function isVertical(value: string | null): value is ProgramVertical {
  return Boolean(value) && VERTICALS.some((v) => v.id === value)
}

export function ProgramasPageClient() {
  const { trainerId, supabase, is_superadmin } = useCoach()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // ── Vista derivada de la URL ────────────────────────────────────────────────
  const vistaParam = searchParams.get('vista')
  const programId = searchParams.get('programa')
  const baseParam = searchParams.get('base')
  const typeParam = searchParams.get('tipo')
  const semParam = searchParams.get('sem')

  const view: View = programId
    ? 'detail'
    : vistaParam === 'nueva'
      ? 'choose'
      : vistaParam === 'manual'
        ? 'manual'
        : vistaParam === 'galeria'
          ? 'galeria'
          : vistaParam === 'editor'
            ? 'editor'
            : vistaParam === 'testeos'
              ? 'testeos'
              : vistaParam === 'programas'
                ? 'programs'
                : 'home'

  const editorBase: ProgramVertical | null = isVertical(baseParam) ? baseParam : null
  const editorType: ProgramVertical | null = isVertical(typeParam) ? typeParam : null
  const editorWeeks = semParam && Number.isFinite(Number(semParam)) ? Number(semParam) : null

  const navigate = React.useCallback(
    (params: Record<string, string | null>, opts?: { replace?: boolean }) => {
      const sp = new URLSearchParams()
      for (const [k, v] of Object.entries(params)) {
        if (v != null && v !== '') sp.set(k, v)
      }
      const qs = sp.toString()
      const url = qs ? `${pathname}?${qs}` : pathname
      if (opts?.replace) router.replace(url, { scroll: false })
      else router.push(url, { scroll: false })
    },
    [router, pathname],
  )

  // ── Datos ───────────────────────────────────────────────────────────────────
  const [loading, setLoading] = React.useState(true)
  const [schemaMissing, setSchemaMissing] = React.useState(false)

  const [programs, setPrograms] = React.useState<ProgramOverview[]>([])
  const [events, setEvents] = React.useState<ProgramEventRow[]>([])
  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [routines, setRoutines] = React.useState<RoutineRow[]>([])

  const [submitting, setSubmitting] = React.useState(false)

  const [testeos, setTesteos] = React.useState<TesteoListItem[]>([])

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

  const refreshClients = React.useCallback(async () => {
    try {
      setClients(await listClientsByTrainer(supabase, trainerId))
    } catch {
      /* sin permiso o sin tabla: la lista queda como estaba */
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

  // ── Detalle por deep-link (?programa=<id>) ──────────────────────────────────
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

  React.useEffect(() => {
    if (!is_superadmin) return
    if (programId) void loadDetail(programId)
    else setDetail(null)
  }, [programId, is_superadmin, loadDetail])

  // ── Breadcrumbs del topbar (navegación por href, sin back links inline) ─────
  const { setItems: setBreadcrumb } = useBreadcrumb()
  const detailName = detail?.name
  React.useEffect(() => () => setBreadcrumb([]), [setBreadcrumb])
  React.useEffect(() => {
    if (view === 'testeos') return // TesteosView setea los suyos
    const base = { label: 'Planificaciones', href: pathname }
    const nueva = { label: 'Nueva planificación', href: `${pathname}?vista=nueva` }
    if (view === 'choose') setBreadcrumb([base, { label: 'Nueva planificación' }])
    else if (view === 'manual') setBreadcrumb([base, nueva, { label: 'Planificación manual' }])
    else if (view === 'galeria') setBreadcrumb([base, nueva, { label: 'Programas de Blox AI' }])
    else if (view === 'editor') setBreadcrumb([base, nueva, { label: 'Nuevo programa' }])
    else if (view === 'programs') setBreadcrumb([base, { label: 'Programas' }])
    else if (view === 'detail')
      setBreadcrumb([
        base,
        { label: 'Programas', href: `${pathname}?vista=programas` },
        ...(detailName ? [{ label: detailName }] : []),
      ])
    else setBreadcrumb([])
  }, [view, detailName, pathname, setBreadcrumb])

  // ── Crear programa desde el editor ──────────────────────────────────────────
  async function handleCreate(result: EditorResult) {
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

      const newId = await createProgramWithPlan(
        supabase,
        {
          trainerId,
          name: result.name,
          vertical: result.vertical,
          objective: result.objective,
          durationWeeks: result.durationWeeks,
          startDate: result.startDate,
          eventId,
          eventDate,
          athleteIds: result.athleteIds,
        },
        result.plan,
      )

      await refreshOverview()
      // replace: la flecha atrás no debe volver a un editor ya consumido.
      navigate({ programa: newId }, { replace: true })
    } catch (err) {
      console.error('[programas] create', err)
      // Nada de alert(): el diálogo del navegador dice "coach.getblox.io
      // dice…" y se ve como una alerta de sistema, no como Blox.
      toast.error('No se pudo crear el programa. Revisá que la migración esté aplicada.')
    } finally {
      setSubmitting(false)
    }
  }

  // Alta desde NewClientDrawer (canónico): sumamos optimista y refrescamos.
  const handleClientCreated = React.useCallback(
    (client: BloxClient) => {
      setClients((cur) =>
        cur.some((c) => c.id === client.id)
          ? cur
          : [
              {
                id: client.id,
                name: client.name,
                email: client.email,
                trainer_id: trainerId,
                training_days: null,
                training_days_per_week: client.trainingDaysPerWeek,
                whatsapp: client.whatsapp,
                notes: client.notes,
                avatar_url: null,
                current_routine_name: null,
                client_token: client.clientToken ?? null,
                created_at: new Date().toISOString(),
                archived_at: null,
              } satisfies ClientRow,
              ...cur,
            ],
      )
      void refreshClients()
    },
    [trainerId, refreshClients],
  )

  const reloadDetail = React.useCallback(async () => {
    if (programId) await loadDetail(programId)
    await refreshOverview()
  }, [programId, loadDetail, refreshOverview])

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
      addSession: async (weekId, day) => {
        if (!detail) return
        const inDay = detail.sessions.filter(
          (s) => s.week_id === weekId && (day == null || s.day_of_week === day),
        )
        await addProgramSession(supabase, detail.id, weekId, {
          title: 'Nueva sesión',
          session_type: 'strength',
          order_index: inDay.length,
          day_of_week: day,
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
        setDetail(null)
        void refreshOverview()
        navigate({}, { replace: true })
      },
    }),
    [detail, supabase, reloadDetail, refreshOverview, navigate],
  )

  const availableClients = React.useMemo(() => {
    if (!detail) return clients
    const memberIds = new Set(detail.members.map((m) => m.client_id))
    return clients.filter((c) => !memberIds.has(c.id))
  }, [clients, detail])

  async function handleResolveAlert(alertId: string) {
    try {
      await resolveAlert(supabase, alertId)
      if (programId) await loadDetail(programId)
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
        <h1 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Programas está en testing</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
          Por ahora solo el superadmin puede probar esta capa antes de abrirla por plan.
        </p>
      </Centered>
    )
  }

  // Estas rutas no necesitan datos de Programas. Renderizarlas antes de los
  // gates de carga evita que `?vista=nueva` quede bloqueada por Supabase.
  if (view === 'choose') return <PlanificacionChooser />

  if (view === 'manual' || (view === 'editor' && !editorBase && !editorType)) {
    return <PlanificacionManualTipo />
  }

  if (view === 'galeria') {
    return (
      <ProgramasGaleria
        onUse={(vertical, weeks) => navigate({ vista: 'editor', base: vertical, sem: String(weeks) })}
      />
    )
  }

  if (view === 'testeos') {
    return (
      <TesteosView
        onExit={() => {
          void refreshOverview()
          navigate({})
        }}
        initialView={searchParams.get('modo') === 'nuevo' ? 'create' : 'list'}
      />
    )
  }

  if (schemaMissing) {
    return (
      <Centered>
        <IconDatabaseOff className="mx-auto size-8 text-[#c2410c]" strokeWidth={1.75} />
        <h1 className="mt-3 text-[18px] font-bold text-[#0A0A0A]">Falta correr la migración</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
          El esquema de Programas todavía no existe en esta base. Corré{' '}
          <code className="rounded bg-[#FAFAFA] px-1 py-0.5 text-[12px] text-[#0A0A0A]">
            20260714120000_programs_cohorts_foundation.sql
          </code>{' '}
          y el seed de eventos en Supabase.
        </p>
      </Centered>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center gap-2 text-[14px] text-[#737373]" style={font}>
        <IconLoader2 className="size-5 animate-spin" /> Cargando programas
      </div>
    )
  }

  if (view === 'editor') {
    return (
      <ProgramaEditor
        key={`${editorBase ?? editorType ?? 'blanco'}-${editorWeeks ?? 'def'}`}
        base={editorBase}
        initialVertical={editorType}
        initialWeeks={editorWeeks}
        clients={clients}
        events={events}
        routines={routines}
        submitting={submitting}
        onSubmit={handleCreate}
        onChangeBase={() => navigate({ vista: editorBase ? 'galeria' : 'manual' })}
        onClientCreated={handleClientCreated}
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

  if (view === 'programs') {
    return <ProgramasListView programs={programs} onOpenProgram={(id) => navigate({ programa: id })} />
  }

  return (
    <ProgramasHome
      programs={programs}
      testeos={testeos}
      onOpenTesteos={() => navigate({ vista: 'testeos' })}
      onOpenProgramas={() => navigate({ vista: 'programas' })}
    />
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4" style={font}>
      <div className="max-w-sm rounded-lg border border-[#E5E5E5] bg-white p-6 text-center">{children}</div>
    </div>
  )
}
