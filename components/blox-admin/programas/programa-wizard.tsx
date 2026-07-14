'use client'

import * as React from 'react'
import {
  IconArrowLeft,
  IconArrowRight,
  IconCalendarEvent,
  IconCalendarStats,
  IconCheck,
  IconChevronRight,
  IconFlag,
  IconLoader2,
  IconTargetArrow,
  IconUsers,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import {
  VERTICALS,
  buildProgramPlan,
  dateLabel,
  daysUntil,
  phaseLabel,
  todayISO,
  verticalFor,
  weeksUntil,
  type ProgramVertical,
} from '@/lib/blox-admin/program-templates'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import type { ProgramEventRow } from '@/lib/supabase/programsRepo'
import { IntensityDot, SessionTypeIcon, font, initials, phaseMeta } from './ui'

export type WizardEvent =
  | { kind: 'none' }
  | { kind: 'catalog'; id: string; date: string }
  | { kind: 'custom'; name: string; date: string; city: string }

export type WizardResult = {
  name: string
  vertical: ProgramVertical
  objective: string | null
  durationWeeks: number
  startDate: string
  generateSkeleton: boolean
  athleteIds: string[]
  event: WizardEvent
}

export type WizardPrefill = {
  vertical?: ProgramVertical
  event?: ProgramEventRow
}

const STEPS = ['Base', 'Objetivo', 'Atletas', 'Confirmar'] as const

function Stepper({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {STEPS.map((label, i) => {
        const active = i === step
        const done = i < step
        return (
          <React.Fragment key={label}>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-[11px] font-bold',
                  active
                    ? 'bg-[#123528] text-white'
                    : done
                      ? 'bg-[#3db870] text-white'
                      : 'bg-[#eef1ec] text-[#8A928C]',
                )}
              >
                {done ? <IconCheck className="size-3.5" strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cn(
                  'hidden text-[12px] font-bold sm:inline',
                  active ? 'text-[#0C0E0C]' : 'text-[#8A928C]',
                )}
              >
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && <span className="h-px w-4 bg-[#E7EAE6]" />}
          </React.Fragment>
        )
      })}
    </div>
  )
}

export function ProgramaWizard({
  clients,
  events,
  prefill,
  submitting,
  onCancel,
  onSubmit,
}: {
  clients: ClientRow[]
  events: ProgramEventRow[]
  prefill?: WizardPrefill
  submitting: boolean
  onCancel: () => void
  onSubmit: (result: WizardResult) => void
}) {
  const [step, setStep] = React.useState(0)
  const [vertical, setVertical] = React.useState<ProgramVertical>(
    prefill?.event?.vertical ?? prefill?.vertical ?? 'hyrox',
  )
  const [generateSkeleton, setGenerateSkeleton] = React.useState(true)
  const [mode, setMode] = React.useState<'event' | 'block'>(prefill?.event ? 'event' : 'block')
  const [catalogEventId, setCatalogEventId] = React.useState<string | null>(prefill?.event?.id ?? null)
  const [durationWeeks, setDurationWeeks] = React.useState(
    prefill?.event ? weeksUntil(prefill.event.event_date) : verticalFor(vertical).defaultWeeks,
  )
  const [startDate, setStartDate] = React.useState(todayISO())
  const [selectedAthletes, setSelectedAthletes] = React.useState<string[]>([])
  const [name, setName] = React.useState(
    prefill?.event ? `${prefill.event.name} · ${weeksUntil(prefill.event.event_date)} semanas` : '',
  )
  const [objective, setObjective] = React.useState('')

  // Evento propio (Camino A → "cargar uno propio").
  const [customOpen, setCustomOpen] = React.useState(false)
  const [customName, setCustomName] = React.useState('')
  const [customDate, setCustomDate] = React.useState('')
  const [customCity, setCustomCity] = React.useState('')

  const verticalEvents = React.useMemo(
    () => events.filter((e) => e.vertical === vertical),
    [events, vertical],
  )

  const selectedEvent = catalogEventId
    ? events.find((e) => e.id === catalogEventId) ?? null
    : null

  // Duración efectiva: en Camino A la fija el calendario del evento.
  const effectiveDuration = React.useMemo(() => {
    if (mode === 'event') {
      if (selectedEvent) return weeksUntil(selectedEvent.event_date)
      if (customOpen && customDate) return weeksUntil(customDate)
    }
    return durationWeeks
  }, [mode, selectedEvent, customOpen, customDate, durationWeeks])

  const hasEvent = mode === 'event' && (Boolean(selectedEvent) || (customOpen && Boolean(customDate)))

  const plan = React.useMemo(
    () => buildProgramPlan(vertical, effectiveDuration, hasEvent),
    [vertical, effectiveDuration, hasEvent],
  )

  const defaultName = selectedEvent
    ? `${selectedEvent.name} · ${effectiveDuration} sem`
    : `${verticalFor(vertical).label} · ${effectiveDuration} sem`

  function pickVertical(next: ProgramVertical) {
    setVertical(next)
    setDurationWeeks(verticalFor(next).defaultWeeks)
    setCatalogEventId(null)
  }

  function toggleAthlete(id: string) {
    setSelectedAthletes((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    )
  }

  const canNext =
    step === 0 ? true
    : step === 1 ? (mode === 'block' || hasEvent)
    : step === 2 ? true
    : true

  function handleSubmit() {
    let event: WizardEvent = { kind: 'none' }
    if (mode === 'event') {
      if (selectedEvent) event = { kind: 'catalog', id: selectedEvent.id, date: selectedEvent.event_date }
      else if (customOpen && customDate)
        event = { kind: 'custom', name: customName.trim() || 'Evento propio', date: customDate, city: customCity.trim() }
    }
    onSubmit({
      name: name.trim() || defaultName,
      vertical,
      objective: objective.trim() || null,
      durationWeeks: effectiveDuration,
      startDate,
      generateSkeleton,
      athleteIds: selectedAthletes,
      event,
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-5 sm:px-6" style={font}>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={step === 0 ? onCancel : () => setStep((s) => s - 1)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-bold text-[#667069] transition-colors hover:text-[#0C0E0C]"
        >
          <IconArrowLeft className="size-4" strokeWidth={2.5} />
          {step === 0 ? 'Salir' : 'Atrás'}
        </button>
        <Stepper step={step} />
      </div>

      <div className="rounded-2xl border border-[#E7EAE6] bg-white p-4 sm:p-6">
        {step === 0 && (
          <StepBase
            vertical={vertical}
            onPick={pickVertical}
            generateSkeleton={generateSkeleton}
            onToggleSkeleton={setGenerateSkeleton}
          />
        )}

        {step === 1 && (
          <StepAnchor
            mode={mode}
            onMode={setMode}
            vertical={vertical}
            events={verticalEvents}
            catalogEventId={catalogEventId}
            onPickEvent={setCatalogEventId}
            durationWeeks={durationWeeks}
            onDuration={setDurationWeeks}
            startDate={startDate}
            onStartDate={setStartDate}
            effectiveDuration={effectiveDuration}
            customOpen={customOpen}
            onCustomOpen={setCustomOpen}
            customName={customName}
            onCustomName={setCustomName}
            customDate={customDate}
            onCustomDate={setCustomDate}
            customCity={customCity}
            onCustomCity={setCustomCity}
          />
        )}

        {step === 2 && (
          <StepAthletes
            clients={clients}
            selected={selectedAthletes}
            onToggle={toggleAthlete}
          />
        )}

        {step === 3 && (
          <StepConfirm
            name={name}
            defaultName={defaultName}
            onName={setName}
            objective={objective}
            onObjective={setObjective}
            vertical={vertical}
            event={selectedEvent}
            hasEvent={hasEvent}
            durationWeeks={effectiveDuration}
            startDate={startDate}
            athletes={selectedAthletes.length}
            generateSkeleton={generateSkeleton}
            plan={plan}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-[#8A928C]">
          Paso {step + 1} de {STEPS.length}
        </p>
        {step < STEPS.length - 1 ? (
          <button
            type="button"
            disabled={!canNext}
            onClick={() => setStep((s) => s + 1)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Siguiente
            <IconArrowRight className="size-4" strokeWidth={2.5} />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? <IconLoader2 className="size-4 animate-spin" /> : <IconCheck className="size-4" strokeWidth={2.5} />}
            Crear programa
          </button>
        )}
      </div>
    </div>
  )
}

// ── Paso 1 · Base ───────────────────────────────────────────────────────────────

function StepBase({
  vertical,
  onPick,
  generateSkeleton,
  onToggleSkeleton,
}: {
  vertical: ProgramVertical
  onPick: (v: ProgramVertical) => void
  generateSkeleton: boolean
  onToggleSkeleton: (v: boolean) => void
}) {
  return (
    <div>
      <h2 className="text-[18px] font-bold text-[#0C0E0C]">¿Sobre qué armamos el programa?</h2>
      <p className="mt-1 text-[13px] text-[#667069]">
        Elegí la vertical. Blox usa su plantilla como punto de partida.
      </p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {VERTICALS.map((v) => {
          const active = v.id === vertical
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onPick(v.id)}
              className={cn(
                'rounded-xl border p-4 text-left transition-[border-color,transform] active:scale-[0.99]',
                active ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white hover:border-[#cfd8cf]',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-bold text-[#0C0E0C]">{v.label}</p>
                {active && <IconCheck className="size-4 text-[#2a6b4a]" strokeWidth={3} />}
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#667069]">{v.description}</p>
              <p className="mt-2 text-[11px] font-semibold text-[#8A928C]">
                Sugerido: {v.defaultWeeks} semanas
              </p>
            </button>
          )
        })}
      </div>

      <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3">
        <span
          className={cn(
            'flex size-5 items-center justify-center rounded-md border',
            generateSkeleton ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D5DAD2] text-transparent',
          )}
        >
          <IconCheck className="size-3.5" strokeWidth={3} />
        </span>
        <span className="flex-1">
          <span className="block text-[13px] font-bold text-[#0C0E0C]">Armar esqueleto automático</span>
          <span className="block text-[12px] text-[#667069]">
            Genera semanas, fases y sesiones tipadas. Podés ajustar todo después.
          </span>
        </span>
        <input
          type="checkbox"
          checked={generateSkeleton}
          onChange={(e) => onToggleSkeleton(e.target.checked)}
          className="sr-only"
        />
      </label>
    </div>
  )
}

// ── Paso 2 · Ancla (evento o bloque) ─────────────────────────────────────────────

function StepAnchor(props: {
  mode: 'event' | 'block'
  onMode: (m: 'event' | 'block') => void
  vertical: ProgramVertical
  events: ProgramEventRow[]
  catalogEventId: string | null
  onPickEvent: (id: string | null) => void
  durationWeeks: number
  onDuration: (n: number) => void
  startDate: string
  onStartDate: (s: string) => void
  effectiveDuration: number
  customOpen: boolean
  onCustomOpen: (v: boolean) => void
  customName: string
  onCustomName: (v: string) => void
  customDate: string
  onCustomDate: (v: string) => void
  customCity: string
  onCustomCity: (v: string) => void
}) {
  const def = verticalFor(props.vertical)
  const inputCls =
    'h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]'

  return (
    <div>
      <h2 className="text-[18px] font-bold text-[#0C0E0C]">¿Cómo anclamos el programa?</h2>
      <p className="mt-1 text-[13px] text-[#667069]">
        El evento es opcional. Podés preparar hacia una fecha o entrenar por bloques.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <ModeCard
          active={props.mode === 'event'}
          icon={IconFlag}
          title="Para un evento"
          subtitle="Fecha fija, periodiza sola"
          onClick={() => props.onMode('event')}
        />
        <ModeCard
          active={props.mode === 'block'}
          icon={IconCalendarStats}
          title="Por bloques"
          subtitle="Sin fecha, vos definís"
          onClick={() => props.onMode('block')}
        />
      </div>

      {props.mode === 'event' ? (
        <div className="mt-4 space-y-2">
          {props.events.length === 0 && !props.customOpen && (
            <p className="rounded-lg bg-[#FAFBF8] p-3 text-[13px] text-[#667069]">
              No hay eventos de {def.label} en el catálogo. Cargá uno propio.
            </p>
          )}
          {props.events.map((event) => {
            const selected = props.catalogEventId === event.id
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => {
                  props.onPickEvent(selected ? null : event.id)
                  props.onCustomOpen(false)
                }}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-[border-color]',
                  selected ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white hover:border-[#cfd8cf]',
                )}
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a]">
                  <IconCalendarEvent className="size-4" strokeWidth={2} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{event.name}</p>
                  <p className="mt-0.5 truncate text-[12px] text-[#667069]">
                    {dateLabel(event.event_date)}
                    {event.city ? ` · ${event.city}` : ''} · en {daysUntil(event.event_date)} días
                  </p>
                </div>
                {selected && (
                  <span className="rounded-full bg-[#2a6b4a] px-2 py-1 text-[11px] font-bold text-white">
                    {weeksUntil(event.event_date)} sem
                  </span>
                )}
              </button>
            )
          })}

          {props.customOpen ? (
            <div className="rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Nombre del evento</span>
                  <input value={props.customName} onChange={(e) => props.onCustomName(e.target.value)} className={inputCls} placeholder="Throwdown del box" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Fecha</span>
                  <input type="date" value={props.customDate} min={props.startDate} onChange={(e) => props.onCustomDate(e.target.value)} className={inputCls} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Ciudad (opcional)</span>
                  <input value={props.customCity} onChange={(e) => props.onCustomCity(e.target.value)} className={inputCls} placeholder="Montevideo" />
                </label>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                props.onCustomOpen(true)
                props.onPickEvent(null)
              }}
              className="flex w-full items-center gap-2 rounded-xl border border-dashed border-[#D5DAD2] bg-white p-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
            >
              <IconTargetArrow className="size-4" strokeWidth={2} />
              Cargar un evento propio
            </button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Duración</span>
            <div className="flex flex-wrap gap-2">
              {def.weekOptions.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => props.onDuration(w)}
                  className={cn(
                    'h-11 flex-1 rounded-xl border px-3 text-[14px] font-bold transition-[border-color]',
                    props.durationWeeks === w
                      ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0C0E0C]'
                      : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#cfd8cf]',
                  )}
                >
                  {w} sem
                </button>
              ))}
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Fecha de inicio</span>
            <input
              type="date"
              value={props.startDate}
              min={todayISO()}
              onChange={(e) => props.onStartDate(e.target.value)}
              className={inputCls}
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#f0f9f4] p-3 text-[13px] font-semibold text-[#2a6b4a]">
        <IconCalendarStats className="size-4" strokeWidth={2} />
        Programa de {props.effectiveDuration} semanas
        {props.mode === 'block' && <span className="text-[#667069]">· arranca {dateLabel(props.startDate)}</span>}
      </div>
    </div>
  )
}

function ModeCard({
  active,
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  active: boolean
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  subtitle: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-xl border p-3 text-left transition-[border-color,transform] active:scale-[0.99]',
        active ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white hover:border-[#cfd8cf]',
      )}
    >
      <Icon className={cn('size-5', active ? 'text-[#2a6b4a]' : 'text-[#8A928C]')} strokeWidth={2} />
      <p className="mt-2 text-[14px] font-bold text-[#0C0E0C]">{title}</p>
      <p className="text-[12px] text-[#667069]">{subtitle}</p>
    </button>
  )
}

// ── Paso 3 · Atletas ─────────────────────────────────────────────────────────────

function StepAthletes({
  clients,
  selected,
  onToggle,
}: {
  clients: ClientRow[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  const [query, setQuery] = React.useState('')
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? clients.filter((c) => c.name.toLowerCase().includes(q)) : clients
  }, [clients, query])

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[18px] font-bold text-[#0C0E0C]">¿Quiénes entran a la cohorte?</h2>
        <span className="rounded-full bg-[#f0f9f4] px-2.5 py-1 text-[12px] font-bold text-[#2a6b4a]">
          {selected.length}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-[#667069]">Podés sumar o sacar atletas más adelante.</p>

      {clients.length > 8 && (
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar atleta…"
          className="mt-4 h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] outline-none focus:border-[#2a6b4a]"
        />
      )}

      <div className="mt-3 max-h-[360px] space-y-1.5 overflow-auto">
        {clients.length === 0 ? (
          <p className="rounded-lg bg-[#FAFBF8] p-4 text-[13px] text-[#8A928C]">
            Todavía no hay atletas en tu cartera para asignar.
          </p>
        ) : (
          filtered.map((client) => {
            const checked = selected.includes(client.id)
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => onToggle(client.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[border-color]',
                  checked ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white hover:border-[#cfd8cf]',
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[12px] font-bold text-[#2a6b4a] ring-1 ring-[#E7EAE6]">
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
                  <IconCheck className="size-3.5" strokeWidth={3} />
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

// ── Paso 4 · Confirmar ───────────────────────────────────────────────────────────

function StepConfirm({
  name,
  defaultName,
  onName,
  objective,
  onObjective,
  vertical,
  event,
  hasEvent,
  durationWeeks,
  startDate,
  athletes,
  generateSkeleton,
  plan,
}: {
  name: string
  defaultName: string
  onName: (v: string) => void
  objective: string
  onObjective: (v: string) => void
  vertical: ProgramVertical
  event: ProgramEventRow | null
  hasEvent: boolean
  durationWeeks: number
  startDate: string
  athletes: number
  generateSkeleton: boolean
  plan: ReturnType<typeof buildProgramPlan>
}) {
  const inputCls =
    'h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[14px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]'

  return (
    <div>
      <h2 className="text-[18px] font-bold text-[#0C0E0C]">Revisá y creá</h2>
      <p className="mt-1 text-[13px] text-[#667069]">Blox ya armó la estructura. Ajustá lo que quieras después.</p>

      <label className="mt-4 block">
        <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Nombre del programa</span>
        <input value={name} onChange={(e) => onName(e.target.value)} placeholder={defaultName} className={inputCls} />
      </label>

      <label className="mt-3 block">
        <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Objetivo (opcional)</span>
        <input
          value={objective}
          onChange={(e) => onObjective(e.target.value)}
          placeholder="Ej: llegar a HYROX en sub-1h20"
          className={inputCls}
        />
      </label>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <SummaryTile icon={IconTargetArrow} label="Vertical" value={verticalFor(vertical).shortLabel} />
        <SummaryTile
          icon={IconFlag}
          label="Objetivo"
          value={hasEvent && event ? dateLabel(event.event_date) : 'Por bloques'}
        />
        <SummaryTile icon={IconCalendarStats} label="Duración" value={`${durationWeeks} sem`} />
        <SummaryTile icon={IconUsers} label="Atletas" value={String(athletes)} />
      </div>

      {generateSkeleton ? (
        <div className="mt-4">
          <p className="mb-2 text-[13px] font-bold text-[#0C0E0C]">Esqueleto generado</p>
          <div className="max-h-[300px] space-y-2 overflow-auto rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3">
            {plan.map((week) => (
              <div key={week.week_index} className="rounded-lg border border-[#E7EAE6] bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-bold text-[#0C0E0C]">Semana {week.week_index}</p>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', phaseMeta(week.phase).className)}>
                    {phaseLabel(week.phase)}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {week.sessions.map((s, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFBF8] px-2 py-1 text-[11px] font-semibold text-[#667069] ring-1 ring-[#E7EAE6]"
                    >
                      <IntensityDot intensity={s.intensity} />
                      <SessionTypeIcon type={s.session_type} className="size-3" />
                      {s.title}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-[#D5DAD2] bg-[#FAFBF8] p-3 text-[13px] text-[#667069]">
          <IconChevronRight className="size-4 text-[#8A928C]" />
          Arranca vacío: vas a armar las semanas a mano desde el detalle.
        </div>
      )}
      <p className="mt-3 text-[11px] text-[#8A928C]">Arranca {dateLabel(startDate)}.</p>
    </div>
  )
}

function SummaryTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  label: string
  value: string
}) {
  return (
    <div className="rounded-xl border border-[#E7EAE6] bg-white p-3">
      <Icon className="size-4 text-[#2a6b4a]" strokeWidth={2} />
      <p className="mt-1.5 text-[11px] font-semibold uppercase text-[#8A928C]">{label}</p>
      <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{value}</p>
    </div>
  )
}
