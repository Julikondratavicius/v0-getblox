'use client'

import * as React from 'react'
import {
  IconAlertTriangle as AlertTriangle,
  IconArrowRight as ArrowRight,
  IconCalendarEvent as CalendarEvent,
  IconCalendarStats as CalendarStats,
  IconCheck as Check,
  IconChevronRight as ChevronRight,
  IconClock as Clock,
  IconFlag as Flag,
  IconLoader2 as Loader,
  IconLock as Lock,
  IconPlus as Plus,
  IconRun as Run,
  IconUsers as Users,
} from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import { cn } from '@/lib/utils'

const font = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

type ProgramVertical =
  | 'hybrid_performance'
  | 'hyrox'
  | 'crossfit'
  | 'running'
  | 'strength'
  | 'return_to_play'
  | 'gym_challenge'

type ProgramStatus = 'draft' | 'active' | 'completed'
type Readiness = 'green' | 'yellow' | 'red'

type ProgramEvent = {
  id: string
  name: string
  vertical: ProgramVertical
  date: string
  city: string
  country: string
  modality: string
  source: 'blox' | 'coach'
}

type ProgramRow = {
  id: string
  name: string
  vertical: ProgramVertical
  status: ProgramStatus
  eventId: string | null
  startDate: string
  targetDate: string
  durationWeeks: number
  athleteCount: number
  adherence: number
  alertCount: number
  currentWeek: number
  readiness: Readiness
  focus: string
  nextSession: string
  reportStatus: string
}

type VerticalDefinition = {
  id: ProgramVertical
  label: string
  shortLabel: string
  description: string
  defaultWeeks: number
}

const verticals: VerticalDefinition[] = [
  {
    id: 'hybrid_performance',
    label: 'Hybrid Performance',
    shortLabel: 'Hybrid',
    description: 'Fuerza, running y estaciones con foco en cuello de botella.',
    defaultWeeks: 12,
  },
  {
    id: 'hyrox',
    label: 'HYROX',
    shortLabel: 'HYROX',
    description: 'Preparación específica por evento, categoría y pacing.',
    defaultWeeks: 12,
  },
  {
    id: 'crossfit',
    label: 'CrossFit',
    shortLabel: 'CrossFit',
    description: 'Bloques para Open, competencias internas y benchmarks.',
    defaultWeeks: 8,
  },
  {
    id: 'running',
    label: 'Running 10K / 21K',
    shortLabel: 'Running',
    description: 'Volumen, intensidad, taper y estrategia de carrera.',
    defaultWeeks: 10,
  },
  {
    id: 'strength',
    label: 'Fuerza / hipertrofia',
    shortLabel: 'Fuerza',
    description: 'Mesociclos con volumen, cargas y control de adherencia.',
    defaultWeeks: 8,
  },
  {
    id: 'return_to_play',
    label: 'Vuelta de lesión',
    shortLabel: 'Vuelta',
    description: 'Progresión simple con alertas de dolor y tolerancia.',
    defaultWeeks: 6,
  },
  {
    id: 'gym_challenge',
    label: 'Desafío de gimnasio',
    shortLabel: 'Desafío',
    description: 'Cohortes internas para retención y comunidad.',
    defaultWeeks: 4,
  },
]

const eventCatalog: ProgramEvent[] = [
  {
    id: 'event-hyrox-sp-demo',
    name: 'HYROX São Paulo',
    vertical: 'hyrox',
    date: '2026-09-12',
    city: 'São Paulo',
    country: 'Brasil',
    modality: 'Individual / Dobles',
    source: 'blox',
  },
  {
    id: 'event-hybrid-ba-demo',
    name: 'Hybrid Race Buenos Aires',
    vertical: 'hybrid_performance',
    date: '2026-10-04',
    city: 'Buenos Aires',
    country: 'Argentina',
    modality: 'Individual / Equipos',
    source: 'blox',
  },
  {
    id: 'event-crossfit-box-demo',
    name: 'Throwdown interno del box',
    vertical: 'crossfit',
    date: '2026-08-23',
    city: 'Montevideo',
    country: 'Uruguay',
    modality: 'RX / Scaled',
    source: 'coach',
  },
  {
    id: 'event-running-10k-demo',
    name: '10K Ciudad',
    vertical: 'running',
    date: '2026-11-15',
    city: 'Córdoba',
    country: 'Argentina',
    modality: '10K',
    source: 'blox',
  },
]

const initialPrograms: ProgramRow[] = [
  {
    id: 'program-hyrox-sp',
    name: 'HYROX São Paulo - 12 semanas',
    vertical: 'hyrox',
    status: 'active',
    eventId: 'event-hyrox-sp-demo',
    startDate: '2026-06-22',
    targetDate: '2026-09-12',
    durationWeeks: 12,
    athleteCount: 10,
    adherence: 82,
    alertCount: 3,
    currentWeek: 4,
    readiness: 'yellow',
    focus: 'Sostener volumen aeróbico y bajar carga de trineo en atletas con fatiga.',
    nextSession: 'Running Z2 + técnica de estaciones',
    reportStatus: 'Sin reporte final',
  },
  {
    id: 'program-hybrid-ba',
    name: 'Hybrid Race BA - Cohorte Pro',
    vertical: 'hybrid_performance',
    status: 'active',
    eventId: 'event-hybrid-ba-demo',
    startDate: '2026-07-06',
    targetDate: '2026-10-04',
    durationWeeks: 12,
    athleteCount: 14,
    adherence: 76,
    alertCount: 5,
    currentWeek: 2,
    readiness: 'red',
    focus: 'Revisar molestias de rodilla antes del próximo estímulo intenso.',
    nextSession: 'Baseline parcial 50%',
    reportStatus: 'Pendiente',
  },
  {
    id: 'program-running-10k',
    name: '10K Ciudad - Sub 50',
    vertical: 'running',
    status: 'draft',
    eventId: 'event-running-10k-demo',
    startDate: '2026-09-07',
    targetDate: '2026-11-15',
    durationWeeks: 10,
    athleteCount: 6,
    adherence: 0,
    alertCount: 0,
    currentWeek: 0,
    readiness: 'green',
    focus: 'Definir disponibilidad semanal y test de 1K.',
    nextSession: 'Evaluación inicial',
    reportStatus: 'Borrador',
  },
]

function verticalFor(id: ProgramVertical): VerticalDefinition {
  return verticals.find((v) => v.id === id) ?? verticals[0]!
}

function dateLabel(date: string): string {
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(
    new Date(`${date}T12:00:00`),
  )
}

function daysUntil(date: string): number {
  const today = new Date()
  const target = new Date(`${date}T12:00:00`)
  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / 86_400_000))
}

function readinessMeta(readiness: Readiness) {
  if (readiness === 'green') {
    return { label: 'Verde', className: 'bg-[#f0fdf4] text-[#166534]' }
  }
  if (readiness === 'yellow') {
    return { label: 'Amarillo', className: 'bg-[#fffbeb] text-[#92400e]' }
  }
  return { label: 'Rojo', className: 'bg-[#fef2f2] text-[#991b1b]' }
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return (first + last).toUpperCase() || '?'
}

function statusLabel(status: ProgramStatus): string {
  if (status === 'active') return 'Activo'
  if (status === 'completed') return 'Finalizado'
  return 'Borrador'
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#eef1ec]">
      <div className="h-full rounded-full bg-[#3db870]" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

function MetricCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}) {
  return (
    <div className="rounded-lg border border-[#E7EAE6] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase text-[#8A928C]">{label}</p>
        <Icon className="size-4 text-[#2a6b4a]" strokeWidth={2} />
      </div>
      <p className="mt-2 text-[24px] font-bold leading-none text-[#0C0E0C]">{value}</p>
    </div>
  )
}

function ProgramCard({
  program,
  active,
  event,
  onSelect,
}: {
  program: ProgramRow
  active: boolean
  event: ProgramEvent | undefined
  onSelect: () => void
}) {
  const readiness = readinessMeta(program.readiness)

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full rounded-lg border bg-white p-4 text-left transition-[border-color,transform] active:scale-[0.99]',
        active ? 'border-[#2a6b4a]' : 'border-[#E7EAE6] hover:border-[#cfd8cf]',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{program.name}</p>
          <p className="mt-1 text-[12px] text-[#667069]">
            {verticalFor(program.vertical).label}
            {event ? ` · ${event.city}` : ''}
          </p>
        </div>
        <ChevronRight className={cn('size-5 shrink-0', active ? 'text-[#2a6b4a]' : 'text-[#8A928C]')} />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
        <div>
          <p className="font-semibold text-[#0C0E0C]">{program.athleteCount}</p>
          <p className="text-[#8A928C]">atletas</p>
        </div>
        <div>
          <p className="font-semibold text-[#0C0E0C]">Sem. {Math.max(1, program.currentWeek)}</p>
          <p className="text-[#8A928C]">de {program.durationWeeks}</p>
        </div>
        <div>
          <p className="font-semibold text-[#0C0E0C]">{program.adherence}%</p>
          <p className="text-[#8A928C]">adh.</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <ProgressBar value={(program.currentWeek / program.durationWeeks) * 100} />
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', readiness.className)}>
            {readiness.label}
          </span>
          <span className="rounded-full bg-[#FAFBF8] px-2.5 py-1 text-[11px] font-semibold text-[#667069]">
            {statusLabel(program.status)}
          </span>
          {program.alertCount > 0 && (
            <span className="rounded-full bg-[#fff7ed] px-2.5 py-1 text-[11px] font-bold text-[#c2410c]">
              {program.alertCount} alertas
            </span>
          )}
        </div>
      </div>
    </button>
  )
}

function EventCard({ event, selected, onSelect }: { event: ProgramEvent; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full rounded-lg border bg-white p-3 text-left transition-[border-color,transform] active:scale-[0.99]',
        selected ? 'border-[#2a6b4a]' : 'border-[#E7EAE6] hover:border-[#cfd8cf]',
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a]">
          <CalendarEvent className="size-4" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{event.name}</p>
          <p className="mt-0.5 text-[12px] text-[#667069]">
            {dateLabel(event.date)} · {event.city} · {event.modality}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#8A928C]">
            En {daysUntil(event.date)} días
          </p>
        </div>
      </div>
    </button>
  )
}

export function ProgramasPageClient() {
  const { trainerId, supabase, is_superadmin } = useCoach()

  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [clientsLoading, setClientsLoading] = React.useState(false)
  const [programs, setPrograms] = React.useState<ProgramRow[]>(initialPrograms)
  const [selectedProgramId, setSelectedProgramId] = React.useState(initialPrograms[0]?.id ?? '')
  const [selectedVertical, setSelectedVertical] = React.useState<ProgramVertical | 'all'>('all')
  const [builderOpen, setBuilderOpen] = React.useState(false)
  const [draftVertical, setDraftVertical] = React.useState<ProgramVertical>('hyrox')
  const [draftEventId, setDraftEventId] = React.useState<string>('event-hyrox-sp-demo')
  const [draftWeeks, setDraftWeeks] = React.useState(12)
  const [draftName, setDraftName] = React.useState('HYROX São Paulo - nueva cohorte')
  const [selectedAthletes, setSelectedAthletes] = React.useState<string[]>([])

  React.useEffect(() => {
    if (!is_superadmin) return
    let alive = true
    setClientsLoading(true)
    listClientsByTrainer(supabase, trainerId)
      .then((rows) => {
        if (!alive) return
        setClients(rows)
        setSelectedAthletes(rows.slice(0, 4).map((row) => row.id))
      })
      .catch(() => {
        if (!alive) return
        setClients([])
      })
      .finally(() => {
        if (alive) setClientsLoading(false)
      })
    return () => {
      alive = false
    }
  }, [is_superadmin, supabase, trainerId])

  const upcomingEvents = React.useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return eventCatalog
      .filter((event) => new Date(`${event.date}T12:00:00`) >= today)
      .filter((event) => selectedVertical === 'all' || event.vertical === selectedVertical)
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [selectedVertical])

  const visiblePrograms = React.useMemo(
    () => programs.filter((program) => selectedVertical === 'all' || program.vertical === selectedVertical),
    [programs, selectedVertical],
  )

  const selectedProgram = programs.find((program) => program.id === selectedProgramId) ?? visiblePrograms[0] ?? programs[0]
  const selectedEvent = selectedProgram?.eventId
    ? eventCatalog.find((event) => event.id === selectedProgram.eventId)
    : undefined

  const activeCount = programs.filter((program) => program.status === 'active').length
  const athleteTotal = programs.reduce((total, program) => total + program.athleteCount, 0)
  const alertTotal = programs.reduce((total, program) => total + program.alertCount, 0)

  function toggleAthlete(clientId: string) {
    setSelectedAthletes((current) =>
      current.includes(clientId)
        ? current.filter((id) => id !== clientId)
        : [...current, clientId],
    )
  }

  function handleCreateDraft(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const selectedEventForDraft = eventCatalog.find((item) => item.id === draftEventId) ?? null
    const id = `program-draft-${Date.now()}`
    const nextProgram: ProgramRow = {
      id,
      name: draftName.trim() || `${verticalFor(draftVertical).label} - nuevo programa`,
      vertical: draftVertical,
      status: 'draft',
      eventId: selectedEventForDraft?.id ?? null,
      startDate: new Date().toISOString().slice(0, 10),
      targetDate: selectedEventForDraft?.date ?? new Date().toISOString().slice(0, 10),
      durationWeeks: draftWeeks,
      athleteCount: selectedAthletes.length,
      adherence: 0,
      alertCount: 0,
      currentWeek: 0,
      readiness: 'green',
      focus: 'Completar perfil inicial, baseline y primera semana.',
      nextSession: 'Evaluación inicial',
      reportStatus: 'Borrador',
    }
    setPrograms((current) => [nextProgram, ...current])
    setSelectedProgramId(id)
    setBuilderOpen(false)
  }

  if (!is_superadmin) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4" style={font}>
        <div className="max-w-sm rounded-lg border border-[#E7EAE6] bg-white p-6 text-center">
          <Lock className="mx-auto size-8 text-[#2a6b4a]" strokeWidth={1.75} />
          <h1 className="mt-3 text-[18px] font-bold text-[#0C0E0C]">Programas está en testing</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
            Por ahora solo el superadmin puede probar esta capa antes de abrirla por plan.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-5 sm:px-6" style={font}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-bold text-[#0C0E0C]">Programas</h1>
            <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[11px] font-bold uppercase text-[#2a6b4a]">
              Superadmin
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[#667069]">
            Cohortes por objetivo con atletas, evento, semanas, rutinas, adherencia, alertas y reporte.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBuilderOpen((open) => !open)}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
        >
          <Plus className="size-4" strokeWidth={2.5} />
          Nuevo programa
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Activos" value={String(activeCount)} icon={CalendarStats} />
        <MetricCard label="Atletas" value={String(athleteTotal)} icon={Users} />
        <MetricCard label="Alertas" value={String(alertTotal)} icon={AlertTriangle} />
        <MetricCard label="Eventos" value={String(upcomingEvents.length)} icon={Flag} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedVertical('all')}
          className={cn(
            'h-9 shrink-0 rounded-full px-4 text-[13px] font-bold transition-[background,color,transform] active:scale-[0.98]',
            selectedVertical === 'all' ? 'bg-[#123528] text-white' : 'bg-[#FAFBF8] text-[#667069]',
          )}
        >
          Todas
        </button>
        {verticals.map((vertical) => (
          <button
            key={vertical.id}
            type="button"
            onClick={() => setSelectedVertical(vertical.id)}
            className={cn(
              'h-9 shrink-0 rounded-full px-4 text-[13px] font-bold transition-[background,color,transform] active:scale-[0.98]',
              selectedVertical === vertical.id ? 'bg-[#123528] text-white' : 'bg-[#FAFBF8] text-[#667069]',
            )}
          >
            {vertical.shortLabel}
          </button>
        ))}
      </div>

      {builderOpen && (
        <form onSubmit={handleCreateDraft} className="rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] p-4">
          <div className="grid gap-3 lg:grid-cols-[1.1fr_1fr_0.6fr]">
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Nombre</span>
              <input
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                className="h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Vertical</span>
              <select
                value={draftVertical}
                onChange={(event) => {
                  const next = event.target.value as ProgramVertical
                  setDraftVertical(next)
                  setDraftWeeks(verticalFor(next).defaultWeeks)
                  const nextEvent = eventCatalog.find((item) => item.vertical === next)
                  if (nextEvent) setDraftEventId(nextEvent.id)
                }}
                className="h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              >
                {verticals.map((vertical) => (
                  <option key={vertical.id} value={vertical.id}>
                    {vertical.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Duración</span>
              <select
                value={draftWeeks}
                onChange={(event) => setDraftWeeks(Number(event.target.value))}
                className="h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              >
                {[4, 6, 8, 10, 12, 16].map((weeks) => (
                  <option key={weeks} value={weeks}>
                    {weeks} semanas
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[12px] font-bold text-[#0C0E0C]">Evento objetivo</p>
              <div className="grid gap-2">
                {eventCatalog
                  .filter((event) => event.vertical === draftVertical)
                  .map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      selected={draftEventId === event.id}
                      onSelect={() => setDraftEventId(event.id)}
                    />
                  ))}
              </div>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[12px] font-bold text-[#0C0E0C]">Atletas</p>
                <p className="text-[12px] text-[#8A928C]">{selectedAthletes.length} seleccionados</p>
              </div>
              <div className="max-h-[220px] overflow-auto rounded-lg border border-[#E7EAE6] bg-white">
                {clientsLoading ? (
                  <div className="flex items-center justify-center gap-2 p-4 text-[13px] text-[#8A928C]">
                    <Loader className="size-4 animate-spin" /> Cargando atletas
                  </div>
                ) : clients.length === 0 ? (
                  <p className="p-4 text-[13px] text-[#8A928C]">
                    Todavía no hay atletas reales para asignar en este entorno.
                  </p>
                ) : (
                  clients.slice(0, 20).map((client) => {
                    const checked = selectedAthletes.includes(client.id)
                    return (
                      <button
                        key={client.id}
                        type="button"
                        onClick={() => toggleAthlete(client.id)}
                        className="flex w-full items-center gap-3 border-b border-[#F1F3EF] px-3 py-2.5 text-left last:border-b-0"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[12px] font-bold text-[#2a6b4a]">
                          {initials(client.name)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0C0E0C]">
                          {client.name}
                        </span>
                        <span
                          className={cn(
                            'flex size-5 items-center justify-center rounded-md border',
                            checked ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D5DAD2] text-transparent',
                          )}
                        >
                          <Check className="size-3.5" strokeWidth={3} />
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setBuilderOpen(false)}
              className="h-11 rounded-xl border border-[#E7EAE6] bg-white px-4 text-[14px] font-bold text-[#667069] transition-transform active:scale-[0.98]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
            >
              Crear borrador
              <ArrowRight className="size-4" />
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.35fr]">
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-[#0C0E0C]">Programas activos</h2>
            <span className="text-[12px] font-semibold text-[#8A928C]">{visiblePrograms.length} visibles</span>
          </div>
          {visiblePrograms.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              active={selectedProgram?.id === program.id}
              event={program.eventId ? eventCatalog.find((event) => event.id === program.eventId) : undefined}
              onSelect={() => setSelectedProgramId(program.id)}
            />
          ))}
        </section>

        {selectedProgram && (
          <section className="rounded-lg border border-[#E7EAE6] bg-white">
            <div className="border-b border-[#E7EAE6] p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[12px] font-bold uppercase text-[#8A928C]">
                    {verticalFor(selectedProgram.vertical).label}
                  </p>
                  <h2 className="mt-1 text-[20px] font-bold leading-tight text-[#0C0E0C]">{selectedProgram.name}</h2>
                  <p className="mt-1 text-[13px] text-[#667069]">
                    {selectedEvent
                      ? `${selectedEvent.name} · ${dateLabel(selectedEvent.date)} · ${selectedEvent.city}`
                      : 'Sin evento vinculado'}
                  </p>
                </div>
                <span className={cn('w-fit rounded-full px-3 py-1 text-[12px] font-bold', readinessMeta(selectedProgram.readiness).className)}>
                  Readiness {readinessMeta(selectedProgram.readiness).label}
                </span>
              </div>
            </div>

            <div className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
              <div>
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8A928C]">
                  <Users className="size-3.5" /> Cohorte
                </p>
                <p className="mt-1 text-[22px] font-bold text-[#0C0E0C]">{selectedProgram.athleteCount}</p>
                <p className="text-[12px] text-[#667069]">atletas asignados</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8A928C]">
                  <Clock className="size-3.5" /> Semana
                </p>
                <p className="mt-1 text-[22px] font-bold text-[#0C0E0C]">
                  {Math.max(1, selectedProgram.currentWeek)} / {selectedProgram.durationWeeks}
                </p>
                <p className="text-[12px] text-[#667069]">bloque actual</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#8A928C]">
                  <Run className="size-3.5" /> Adherencia
                </p>
                <p className="mt-1 text-[22px] font-bold text-[#0C0E0C]">{selectedProgram.adherence}%</p>
                <p className="text-[12px] text-[#667069]">últimos 7 días</p>
              </div>
            </div>

            <div className="grid gap-4 border-t border-[#F1F3EF] p-4 sm:p-5 lg:grid-cols-2">
              <div className="rounded-lg bg-[#FAFBF8] p-4">
                <p className="text-[13px] font-bold text-[#0C0E0C]">Foco operativo</p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">{selectedProgram.focus}</p>
              </div>
              <div className="rounded-lg bg-[#FAFBF8] p-4">
                <p className="text-[13px] font-bold text-[#0C0E0C]">Próxima sesión</p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">{selectedProgram.nextSession}</p>
              </div>
              <div className="rounded-lg bg-[#FAFBF8] p-4">
                <p className="text-[13px] font-bold text-[#0C0E0C]">Alertas</p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
                  {selectedProgram.alertCount > 0
                    ? `${selectedProgram.alertCount} atletas requieren revisión por fatiga, dolor o baja adherencia.`
                    : 'Sin alertas activas para esta cohorte.'}
                </p>
              </div>
              <div className="rounded-lg bg-[#FAFBF8] p-4">
                <p className="text-[13px] font-bold text-[#0C0E0C]">Reporte</p>
                <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">{selectedProgram.reportStatus}</p>
              </div>
            </div>

            <div className="border-t border-[#F1F3EF] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-[#0C0E0C]">Planificación semanal</p>
                <p className="text-[12px] text-[#8A928C]">rutinas vinculables por semana</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                {Array.from({ length: Math.min(selectedProgram.durationWeeks, 12) }).map((_, index) => {
                  const week = index + 1
                  const done = week < selectedProgram.currentWeek
                  const active = week === selectedProgram.currentWeek
                  return (
                    <div
                      key={week}
                      className={cn(
                        'rounded-lg border p-3',
                        active
                          ? 'border-[#2a6b4a] bg-[#f0f9f4]'
                          : done
                            ? 'border-[#E7EAE6] bg-white'
                            : 'border-[#E7EAE6] bg-[#FAFBF8]',
                      )}
                    >
                      <p className="text-[12px] font-bold text-[#0C0E0C]">Semana {week}</p>
                      <p className="mt-1 text-[11px] text-[#667069]">
                        {active ? 'En curso' : done ? 'Completada' : week > selectedProgram.durationWeeks - 2 ? 'Taper' : 'Planificar'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-[#0C0E0C]">Próximos eventos</h2>
          <span className="text-[12px] font-semibold text-[#8A928C]">posteriores a hoy</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {upcomingEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              selected={draftEventId === event.id}
              onSelect={() => {
                setDraftVertical(event.vertical)
                setDraftWeeks(verticalFor(event.vertical).defaultWeeks)
                setDraftEventId(event.id)
                setDraftName(`${event.name} - ${verticalFor(event.vertical).defaultWeeks} semanas`)
                setBuilderOpen(true)
              }}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
