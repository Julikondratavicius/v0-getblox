'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconMapPin as MapPin, IconCalendarMonth as CalendarDays, IconTrophy as Trophy, IconX as X, IconClock as Clock3, IconListCheck as ListChecks, IconExternalLink as ExternalLink } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { validVideoUrl } from '@/lib/utils'
import { PushActivation } from '@/components/client-app/push-activation'
import {
  AVAILABILITY_CONDITION_LABEL,
  AVAILABILITY_REASON_LABEL,
  type AvailabilityCondition,
  type AvailabilityReason,
} from '@/lib/club/calendar-types'
import {
  type PlayerEvent,
  EVENT_TYPE_ICON,
  EVENT_TYPE_LABEL,
  EVENT_TYPE_COLOR,
  formatTime,
  isToday,
  groupByDay,
} from '@/components/client-app/player-agenda-shared'

const DAY_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const MONTHS   = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
type AvailabilityValue = 'disponible' | 'no_disponible' | 'duda'

/** Segunda pregunta: cómo llega el que viene / por qué falta el que no. */
type AvailabilityExtra = {
  condition?: AvailabilityCondition | null
  reason?:    AvailabilityReason | null
  note?:      string | null
}

const AVAILABILITY_LABEL: Record<AvailabilityValue, string> = {
  disponible: 'Disponible',
  no_disponible: 'No puedo',
  duda: 'Duda',
}

/** Beat 1: la única pregunta obligatoria. */
const AVAILABILITY_CHOICES: { value: AvailabilityValue; label: string }[] = [
  { value: 'disponible',    label: 'Sí' },
  { value: 'duda',          label: 'Duda' },
  { value: 'no_disponible', label: 'No' },
]

const CONDITION_CHOICES: { value: AvailabilityCondition; label: string }[] = [
  { value: 'pleno',     label: 'Pleno' },
  { value: 'molestia',  label: 'Con una molestia' },
  { value: 'volviendo', label: 'Volviendo de una lesión' },
]

const REASON_CHOICES: { value: AvailabilityReason; label: string }[] = [
  { value: 'trabajo',  label: 'Trabajo' },
  { value: 'viaje',    label: 'Viaje' },
  { value: 'lesion',   label: 'Lesión' },
  { value: 'familiar', label: 'Familiar' },
  { value: 'otro',     label: 'Otro' },
]

function availabilityWindowIsOpen(event: PlayerEvent) {
  if (event.type !== 'partido' && event.type !== 'entrenamiento') return false
  if (event.availability_window_opened) return true
  if (!event.availability_opens_at) return false
  return new Date(event.availability_opens_at).getTime() <= Date.now()
}

function mergeCallUp(event: PlayerEvent, callUp: Partial<PlayerEvent> & { id?: string }) {
  return {
    ...event,
    call_up_id: callUp.id ?? event.call_up_id,
    availability_declared: callUp.availability_declared ?? event.availability_declared,
    availability_declared_at: callUp.availability_declared_at ?? event.availability_declared_at,
    availability_note: callUp.availability_note ?? event.availability_note,
    availability_condition: callUp.availability_condition ?? event.availability_condition,
    availability_reason: callUp.availability_reason ?? event.availability_reason,
    call_up_status: callUp.call_up_status ?? event.call_up_status,
    call_up_decided_at: callUp.call_up_decided_at ?? event.call_up_decided_at,
    status: callUp.status ?? event.status,
    responded_at: callUp.responded_at ?? event.responded_at,
  }
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function isPastDay(iso: string) {
  return startOfLocalDay(new Date(iso)) < startOfLocalDay(new Date())
}

function isPastEvent(event: PlayerEvent) {
  return new Date(event.ends_at ?? event.starts_at).getTime() < Date.now()
}

function canAskAvailability(event: PlayerEvent, activeAvailabilityDayKey: string | null) {
  if ((event.type !== 'partido' && event.type !== 'entrenamiento') || !event.player_id) return false
  if (event.call_up_status === 'no_convocado') return false
  if (isPastEvent(event)) return false
  if (!availabilityWindowIsOpen(event)) return false
  // Los partidos del flujo nuevo se pueden responder apenas abre su ventana, sin
  // esperar a que pasen los eventos que tengan antes en el calendario.
  if (event.match_group_id) return true
  return activeAvailabilityDayKey === startOfLocalDay(new Date(event.starts_at)).toString()
}

export function PlayerAgendaClient({ token }: { token: string }) {
  const [monthDate, setMonthDate] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [events, setEvents]   = useState<PlayerEvent[] | null>(null)
  const [clubName, setClubName] = useState<string | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<PlayerEvent | null>(null)
  const [savingAvailabilityId, setSavingAvailabilityId] = useState<string | null>(null)
  const [deepLinkHandled, setDeepLinkHandled] = useState(false)

  // Guardar el token en el device: permite que el link genérico /e/[id] abra
  // la app directo, sin pedir email, la próxima vez.
  useEffect(() => {
    try { localStorage.setItem('blox_ct', token) } catch { /* storage no disponible */ }
  }, [token])

  useEffect(() => {
    const supabase = createBrowserSupabase()
    const from = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
    const to   = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1)

    setEvents(null)
    void supabase
      .rpc('get_player_calendar', {
        p_token: token,
        p_from:  from.toISOString(),
        p_to:    to.toISOString(),
      })
      .then(({ data }) => {
        const list = ((data as PlayerEvent[] | null) ?? []).map((event) => ({
          ...event,
          description: event.description ?? null,
          plan_items: Array.isArray(event.plan_items) ? event.plan_items : [],
          player_id: event.player_id ?? null,
          availability_window_days: event.availability_window_days ?? null,
          availability_opens_at: event.availability_opens_at ?? null,
          availability_window_opened: event.availability_window_opened ?? null,
          call_up_id: event.call_up_id ?? null,
          availability_declared: event.availability_declared ?? null,
          availability_declared_at: event.availability_declared_at ?? null,
          availability_note: event.availability_note ?? null,
          call_up_status: event.call_up_status ?? null,
          call_up_decided_at: event.call_up_decided_at ?? null,
          status: event.status ?? null,
          responded_at: event.responded_at ?? null,
        }))
        setEvents(list)
        if (list[0]?.club_name) setClubName(list[0].club_name)
      })
  }, [token, monthDate])

  // Deep-link: si vino /agenda?event=[id], abrir el detalle de ese partido.
  //
  // El coach comparte UN link para toda la jornada, así que el evento del link
  // puede ser el de otra categoría. En ese caso se resuelve el grupo del partido
  // y se abre el que le toca a este jugador.
  useEffect(() => {
    if (deepLinkHandled || !events) return
    const evId = new URLSearchParams(window.location.search).get('event')
    if (!evId) { setDeepLinkHandled(true); return }

    const own = events.find((e) => e.id === evId)
    if (own) {
      setSelectedEvent(own)
      setDeepLinkHandled(true)
      return
    }

    let active = true
    void (async () => {
      try {
        const res = await fetch(`/api/club/event-public?event_id=${evId}`)
        const data = await res.json() as { event?: { match_group_id: string | null } }
        const groupId = data.event?.match_group_id
        if (active && groupId) {
          const mine = events.find((e) => e.match_group_id === groupId)
          if (mine) setSelectedEvent(mine)
        }
      } catch {
        // Sin conexión: el jugador ve su agenda igual, solo no se abre el detalle.
      } finally {
        if (active) setDeepLinkHandled(true)
      }
    })()
    return () => { active = false }
  }, [events, deepLinkHandled])

  const grouped = useMemo(() => (events ? groupByDay(events) : []), [events])
  const activeAvailabilityDayKey = useMemo(() => {
    if (!events) return null
    const next = events
      .filter((event) => (
        (event.type === 'partido' || event.type === 'entrenamiento')
        && !!event.player_id
        && event.call_up_status !== 'no_convocado'
        && !isPastEvent(event)
        && availabilityWindowIsOpen(event)
        // Los partidos del flujo nuevo no compiten por ser "el próximo": se
        // responden aparte, así que no deben mover este día de referencia.
        && !event.match_group_id
      ))
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())[0]

    return next ? startOfLocalDay(new Date(next.starts_at)).toString() : null
  }, [events])

  const goPrev = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const goNext = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))

  async function declareAvailability(
    event: PlayerEvent,
    value: AvailabilityValue,
    extra?: AvailabilityExtra,
  ) {
    if (!event.player_id || savingAvailabilityId) return
    if (!canAskAvailability(event, activeAvailabilityDayKey)) return
    setSavingAvailabilityId(event.id)
    try {
      const res = await fetch(`/api/club/availability?event_id=${event.id}&player_id=${event.player_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_token: token,
          availability_declared: value,
          availability_condition: extra?.condition ?? null,
          availability_reason: extra?.reason ?? null,
          availability_note: extra?.note ?? null,
        }),
      })
      const data = await res.json() as { call_up?: Partial<PlayerEvent> & { id?: string }; error?: string }
      if (!res.ok || !data.call_up) return

      setEvents((prev) => prev?.map((item) => item.id === event.id ? mergeCallUp(item, data.call_up!) : item) ?? prev)
      setSelectedEvent((prev) => prev?.id === event.id ? mergeCallUp(prev, data.call_up!) : prev)
    } finally {
      setSavingAvailabilityId(null)
    }
  }

  const isCurrentMonth = (() => {
    const n = new Date()
    return monthDate.getFullYear() === n.getFullYear() && monthDate.getMonth() === n.getMonth()
  })()

  // Día al que conviene llevar al jugador al entrar: hoy si tiene eventos,
  // si no el próximo evento futuro, y si todo ya pasó, el más reciente.
  const focusDayKey = useMemo(() => {
    if (!isCurrentMonth || grouped.length === 0) return null
    const today = grouped.find((d) => isToday(d.iso))
    if (today) return today.dayKey
    const todayStart = startOfLocalDay(new Date())
    const future = grouped.find((d) => startOfLocalDay(new Date(d.iso)) >= todayStart)
    if (future) return future.dayKey
    return grouped[grouped.length - 1]?.dayKey ?? null
  }, [grouped, isCurrentMonth])

  const focusRef = useRef<HTMLDivElement | null>(null)
  const scrolledMonthRef = useRef<string | null>(null)
  const monthId = `${monthDate.getFullYear()}-${monthDate.getMonth()}`

  // Auto-scroll al día foco una vez por mes cargado (solo en el mes actual).
  useEffect(() => {
    if (!focusDayKey || scrolledMonthRef.current === monthId) return
    const id = requestAnimationFrame(() => {
      focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      scrolledMonthRef.current = monthId
    })
    return () => cancelAnimationFrame(id)
  }, [focusDayKey, monthId])

  function goToday() {
    const now = new Date()
    const targetMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    if (!isCurrentMonth) {
      // Cambiar de mes dispara recarga + auto-scroll al volver al mes actual.
      scrolledMonthRef.current = null
      setMonthDate(targetMonth)
      return
    }
    focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-(--app-bg)">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-20 border-b border-(color:--app-border) bg-(--app-bg)/90 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-1.5 text-[20px] font-black text-(color:--app-text)">
            <CalendarDays className="size-[18px] text-(color:--app-accent-fg)" strokeWidth={2.5} /> Agenda
          </h1>
          {clubName && <p className="truncate text-[12px] text-(color:--app-text-muted)">{clubName}</p>}
        </div>

        {/* Navegador de mes */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              onClick={goPrev}
              aria-label="Mes anterior"
              className="flex size-9 items-center justify-center rounded-lg border border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-soft) transition-transform active:scale-95"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="min-w-[136px] text-center text-[15px] font-black text-(color:--app-text)">
              {MONTHS[monthDate.getMonth()]} {monthDate.getFullYear()}
            </p>
            <button
              onClick={goNext}
              aria-label="Mes siguiente"
              className="flex size-9 items-center justify-center rounded-lg border border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-soft) transition-transform active:scale-95"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <button
            onClick={goToday}
            className="min-h-9 rounded-lg border border-[#c8ecd8] bg-(--app-accent-soft) px-3.5 text-[12px] font-bold text-(color:--app-accent-fg) transition-transform active:scale-95"
          >
            Hoy
          </button>
        </div>
      </header>

      {/* ── Contenido ────────────────────────────────────────────────────── */}
      <div className="px-4 py-4 pb-28">
        <PushActivation clientToken={token} />
        {events === null ? (
          <AgendaSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyMonth isCurrentMonth={isCurrentMonth} />
        ) : (
          <div className="flex flex-col gap-4">
            {grouped.map((day) => (
              <div
                key={day.dayKey}
                ref={day.dayKey === focusDayKey ? focusRef : undefined}
                className="scroll-mt-36"
              >
                <DayGroup
                  iso={day.iso}
                  events={day.events}
                  onSelect={setSelectedEvent}
                  onDeclareAvailability={declareAvailability}
                  savingAvailabilityId={savingAvailabilityId}
                  activeAvailabilityDayKey={activeAvailabilityDayKey}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedEvent && (
        <EventDetailSheet
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onDeclareAvailability={declareAvailability}
          saving={savingAvailabilityId === selectedEvent.id}
          showAvailability={canAskAvailability(selectedEvent, activeAvailabilityDayKey)}
        />
      )}
    </div>
  )
}

// ── Grupo de un día ──────────────────────────────────────────────────────────

function DayGroup({
  iso,
  events,
  onSelect,
  onDeclareAvailability,
  savingAvailabilityId,
  activeAvailabilityDayKey,
}: {
  iso: string
  events: PlayerEvent[]
  onSelect: (event: PlayerEvent) => void
  onDeclareAvailability: (event: PlayerEvent, value: AvailabilityValue, extra?: AvailabilityExtra) => Promise<void>
  savingAvailabilityId: string | null
  activeAvailabilityDayKey: string | null
}) {
  const d     = new Date(iso)
  const today = isToday(iso)
  const past = isPastDay(iso)

  return (
    <section className={past ? 'opacity-65' : undefined}>
      <div className="mb-2.5 flex items-center gap-2.5">
        <div
          className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border ${today ? 'border-(color:--app-accent) bg-(--app-accent) text-(--app-on-accent)' : 'border-(color:--app-border) bg-(--app-surface) text-(color:--app-text)'}`}
        >
          <span className="text-[16px] font-black leading-none">{d.getDate()}</span>
          <span className={`text-[9px] font-bold uppercase ${today ? 'text-white/70' : 'text-(color:--app-text-muted)'}`}>
            {DAY_FULL[d.getDay()]?.slice(0, 3)}
          </span>
        </div>
        <div>
          <p className="text-[14px] font-black text-(color:--app-text)">
            {today ? 'Hoy · actividad del día' : DAY_FULL[d.getDay()]}
          </p>
          <p className="text-[11px] font-medium text-(color:--app-text-muted)">
            {events.length} {events.length === 1 ? 'evento' : 'eventos'}
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {events.map((e) => (
          <AgendaEventCard
            key={e.id}
            event={e}
            onSelect={onSelect}
            onDeclareAvailability={onDeclareAvailability}
            saving={savingAvailabilityId === e.id}
            showAvailability={canAskAvailability(e, activeAvailabilityDayKey)}
          />
        ))}
      </ul>
    </section>
  )
}

// ── Card de evento ───────────────────────────────────────────────────────────

function AgendaEventCard({
  event,
  onSelect,
  onDeclareAvailability,
  saving,
  showAvailability,
}: {
  event: PlayerEvent
  onSelect: (event: PlayerEvent) => void
  onDeclareAvailability: (event: PlayerEvent, value: AvailabilityValue, extra?: AvailabilityExtra) => Promise<void>
  saving: boolean
  showAvailability: boolean
}) {
  const isPartido = event.type === 'partido'
  const colors    = EVENT_TYPE_COLOR[event.type]
  const past = isPastEvent(event)
  const hasDetails = !!event.description || event.plan_items.length > 0 || event.plan_items.some((item) => !!validVideoUrl(item.video_url))

  if (isPartido) {
    return (
      <li
        className={`overflow-hidden rounded-lg border border-[#12351f] ${past ? 'opacity-70 grayscale-[0.15]' : ''}`}
        style={{ background: '#1a3829' }}
      >
        <button type="button" onClick={() => onSelect(event)} className="block w-full p-4 text-left transition-transform active:scale-[0.99]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
              <Trophy className="size-3" strokeWidth={2.5} /> Partido
            </span>
            <span className="font-black tabular-nums text-[#72e0a0]">{formatTime(event.starts_at)}</span>
          </div>
          <p className="mt-2 text-[18px] font-black leading-tight text-white">
            {event.opponent ? `vs ${event.opponent}` : event.title}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/60">
            {event.is_home != null && (
              <span className="font-bold text-[#72e0a0]">{event.is_home ? 'Local' : 'Visitante'}</span>
            )}
            {event.competition && <span>{event.competition}</span>}
            {event.location && (
              <span className="flex items-center gap-1"><MapPin className="size-3" /> {event.location}</span>
            )}
            {hasDetails && <span className="font-bold text-white/70">Ver detalle</span>}
          </div>
        </button>
        <AvailabilityPrompt
          event={event}
          variant="dark"
          saving={saving}
          onDeclareAvailability={onDeclareAvailability}
          show={showAvailability}
        />
      </li>
    )
  }

  return (
    <li className={`overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) ${past ? 'bg-(--app-bg) opacity-65' : ''}`}>
      <button type="button" onClick={() => onSelect(event)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3.5 text-left transition-transform active:scale-[0.99]">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: colors.bg, color: colors.text }}
        >
          {EVENT_TYPE_ICON[event.type]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-black text-(color:--app-text)">{event.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-(color:--app-text-muted)">
            <span className="font-bold text-(color:--app-text-soft)">{EVENT_TYPE_LABEL[event.type]}</span>
            {event.location && (
              <>
                <span className="text-(color:--app-text-faint)">·</span>
                <span className="flex items-center gap-1"><MapPin className="size-3" /> {event.location}</span>
              </>
            )}
          </p>
        </div>
        <span className="flex min-w-[54px] shrink-0 items-center justify-end text-[14px] font-black tabular-nums text-(color:--app-accent-fg)">
          {formatTime(event.starts_at)}
        </span>
      </button>
      {event.type === 'entrenamiento' && (
        <div className="px-3.5 pb-3.5">
          <AvailabilityPrompt
            event={event}
            variant="light"
            saving={saving}
            onDeclareAvailability={onDeclareAvailability}
            show={showAvailability}
          />
        </div>
      )}
    </li>
  )
}

function AvailabilityPrompt({
  event,
  variant,
  saving,
  onDeclareAvailability,
  show,
}: {
  event: PlayerEvent
  variant: 'dark' | 'light'
  saving: boolean
  onDeclareAvailability: (event: PlayerEvent, value: AvailabilityValue, extra?: AvailabilityExtra) => Promise<void>
  show: boolean
}) {
  // Beat 2 y 3: qué se está preguntando después del sí/no y qué escribió.
  const [pending, setPending] = useState<AvailabilityValue | null>(null)
  const [note, setNote] = useState('')

  if (!show) return null

  const dark = variant === 'dark'
  const selected = event.availability_declared
  // El flujo de convocatoria pregunta en beats; el resto queda con la pregunta simple.
  const richFlow = Boolean(event.match_group_id)
  const noun = event.type === 'partido' ? 'partido' : 'entrenamiento'
  const title = selected
    ? `Respondido: ${AVAILABILITY_LABEL[selected]}`
    : `¿Estás para este ${noun}?`

  const choices = richFlow
    ? AVAILABILITY_CHOICES
    : (['disponible', 'no_disponible', 'duda'] as AvailabilityValue[])
        .map((value) => ({ value, label: AVAILABILITY_LABEL[value] }))

  function chipClass(active: boolean) {
    if (dark) {
      return active
        ? 'bg-[#72e0a0] text-[#0c1e14]'
        : 'bg-white/10 text-white ring-1 ring-white/10'
    }
    return active
      ? 'bg-(--app-accent) text-(--app-on-accent)'
      : 'bg-(--app-surface) text-(color:--app-accent-fg) ring-1 ring-[#c8ecd8]'
  }

  async function answer(value: AvailabilityValue, extra?: AvailabilityExtra) {
    await onDeclareAvailability(event, value, extra)
    setPending(null)
    setNote('')
  }

  // Beat 2: al que dice que sí se le pregunta cómo llega; al resto, por qué falta.
  const followUp = pending === 'disponible'
    ? { question: '¿Cómo llegás?', options: CONDITION_CHOICES, kind: 'condition' as const }
    : pending
      ? { question: '¿Por qué?', options: REASON_CHOICES, kind: 'reason' as const }
      : null

  return (
    <div className={dark ? 'border-t border-white/10 px-4 pb-4 pt-3' : 'mt-5 rounded-lg border border-(color:--app-accent-soft-2) bg-(--app-accent-soft) p-4'}>
      <p className={`text-[12px] font-black ${dark ? 'text-white' : 'text-(color:--app-text)'}`}>
        {followUp ? followUp.question : title}
      </p>

      {followUp ? (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            {followUp.options.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => {
                  void answer(pending!, followUp.kind === 'condition'
                    ? { condition: option.value as AvailabilityCondition, note: note.trim() || null }
                    : { reason: option.value as AvailabilityReason, note: note.trim() || null })
                }}
                className={`min-h-10 rounded-xl px-3 text-[12px] font-black transition-transform active:scale-[0.97] disabled:opacity-60 ${chipClass(false)}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="¿Algo que tenga que saber el coach?"
            maxLength={140}
            className={`mt-2.5 min-h-10 w-full rounded-xl px-3 text-[12px] outline-none ${
              dark
                ? 'bg-white/10 text-white placeholder:text-white/40'
                : 'bg-(--app-surface) text-(color:--app-text) ring-1 ring-[#c8ecd8] placeholder:text-(color:--app-text-faint)'
            }`}
          />
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => { void answer(pending!, { note: note.trim() || null }) }}
              className={`text-[12px] font-bold underline-offset-2 hover:underline disabled:opacity-60 ${dark ? 'text-white/70' : 'text-(color:--app-text-faint)'}`}
            >
              Prefiero no decir
            </button>
            <button
              type="button"
              onClick={() => { setPending(null); setNote('') }}
              className={`text-[12px] font-bold underline-offset-2 hover:underline ${dark ? 'text-white/70' : 'text-(color:--app-text-faint)'}`}
            >
              Volver
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {choices.map((choice) => {
              const active = selected === choice.value
              return (
                <button
                  key={choice.value}
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (richFlow) setPending(choice.value)
                    else void answer(choice.value)
                  }}
                  className={`min-h-10 rounded-xl px-2 text-[12px] font-black transition-transform active:scale-[0.97] disabled:opacity-60 ${chipClass(active)}`}
                >
                  {choice.label}
                </button>
              )
            })}
          </div>
          {richFlow && event.availability_condition && (
            <p className={`mt-2 text-[11px] font-semibold ${dark ? 'text-white/60' : 'text-(color:--app-text-faint)'}`}>
              {AVAILABILITY_CONDITION_LABEL[event.availability_condition]}
            </p>
          )}
          {richFlow && event.availability_reason && (
            <p className={`mt-2 text-[11px] font-semibold ${dark ? 'text-white/60' : 'text-(color:--app-text-faint)'}`}>
              Motivo: {AVAILABILITY_REASON_LABEL[event.availability_reason]}
            </p>
          )}
        </>
      )}
    </div>
  )
}

function EventDetailSheet({
  event,
  onClose,
  onDeclareAvailability,
  saving,
  showAvailability,
}: {
  event: PlayerEvent
  onClose: () => void
  onDeclareAvailability: (event: PlayerEvent, value: AvailabilityValue, extra?: AvailabilityExtra) => Promise<void>
  saving: boolean
  showAvailability: boolean
}) {
  const colors = EVENT_TYPE_COLOR[event.type]
  const title = event.type === 'partido' && event.opponent ? `vs ${event.opponent}` : event.title

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end bg-black/35"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[86vh] w-full overflow-y-auto rounded-t-[24px] border border-(color:--app-border) bg-(--app-surface) p-5"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-(--app-border-3)" />
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: colors.bg, color: colors.text }}>
            {EVENT_TYPE_ICON[event.type]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: colors.text }}>
              {EVENT_TYPE_LABEL[event.type]}
            </p>
            <h2 className="mt-1 text-[20px] font-black leading-tight text-(color:--app-text)">{title}</h2>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-(color:--app-text-muted)">
              <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{formatTime(event.starts_at)}</span>
              {event.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{event.location}</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-(color:--app-text-muted) transition-colors hover:bg-(--app-bg)"
          >
            <X className="size-5" />
          </button>
        </div>

        <AvailabilityPrompt
          event={event}
          variant="light"
          saving={saving}
          onDeclareAvailability={onDeclareAvailability}
          show={showAvailability}
        />

        {event.description && (
          <div className="mt-5 rounded-lg border border-(color:--app-border) bg-(--app-bg) p-4">
            <p className="text-[13px] leading-6 text-(color:--app-text-soft)">{event.description}</p>
          </div>
        )}

        {event.plan_items.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-2 text-[12px] font-black uppercase tracking-widest text-(color:--app-text-muted)">
              <ListChecks className="size-4" />
              Bloques
            </div>
            <div className="flex flex-col gap-2">
              {event.plan_items.map((item, index) => (
                <div key={item.id ?? `${item.activity}-${index}`} className="rounded-lg border border-(color:--app-border) bg-(--app-surface) p-3.5">
                  <div className="flex items-start gap-3">
                    <span className="min-w-[48px] rounded-lg bg-(--app-accent-soft) px-2 py-1 text-center text-[12px] font-black tabular-nums text-(color:--app-accent-fg)">
                      {item.duration || '-'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-black text-(color:--app-text)">{item.activity}</p>
                      {(item.group || item.notes) && (
                        <p className="mt-1 text-[12px] leading-5 text-(color:--app-text-muted)">
                          {[item.group, item.notes].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {validVideoUrl(item.video_url) && (
                        <a
                          href={validVideoUrl(item.video_url)!}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-(--app-accent-soft) px-3 text-[12px] font-black text-(color:--app-accent-fg) transition-transform active:scale-[0.97]"
                        >
                          Ver video <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Estados ──────────────────────────────────────────────────────────────────

function EmptyMonth({ isCurrentMonth }: { isCurrentMonth: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-lg bg-(--app-accent-soft)">
        <CalendarDays className="size-7 text-(color:--app-accent-fg)" strokeWidth={1.75} />
      </div>
      <p className="text-[16px] font-black text-(color:--app-text)">
        {isCurrentMonth ? 'No hay eventos este mes' : 'Mes sin eventos'}
      </p>
      <p className="max-w-[260px] text-[13px] text-(color:--app-text-muted)">
        Cuando tu cuerpo técnico cargue entrenamientos o partidos, los vas a ver acá.
      </p>
    </div>
  )
}

function AgendaSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <div key={i}>
          <div className="mb-2 flex items-center gap-2.5">
            <div className="size-11 animate-pulse rounded-xl bg-(--app-border)" />
            <div className="flex flex-col gap-1.5">
              <div className="h-3 w-20 animate-pulse rounded bg-(--app-border)" />
              <div className="h-2.5 w-14 animate-pulse rounded bg-(--app-surface-4)" />
            </div>
          </div>
          <div className="h-[68px] animate-pulse rounded-lg bg-(--app-border)" />
        </div>
      ))}
    </div>
  )
}
