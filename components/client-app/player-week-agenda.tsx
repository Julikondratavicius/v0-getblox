'use client'

/**
 * "Tu agenda de la semana" — lunes a domingo en la Home del atleta.
 *
 * Muestra exclusivamente los eventos que el staff cargó en el calendario del
 * club. Una rutina de gimnasio puede venir incluida dentro del evento; nunca
 * se agrega como una segunda tarjeta del mismo día.
 */

import { useEffect, useState } from 'react'
import {
  IconBarbell,
  IconBuilding,
  IconCalendarMonth as CalendarDays,
  IconChevronRight as ChevronRight,
  IconPlane,
  IconStethoscope,
  IconTrophy,
  IconBolt,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  type PlayerEvent,
  EVENT_TYPE_LABEL,
  type EventType,
  formatTime,
} from '@/components/client-app/player-agenda-shared'
import {
  type AvailabilityExtra,
  type AvailabilityValue,
  PlayerEventSheet,
  canAskAvailability,
  mergeCallUp,
} from '@/components/client-app/player-event-sheet'
import { localDateKey, todayLocalDateKey } from '@/lib/timezone'

type Day = {
  key: string
  index: number
  date: Date
  isToday: boolean
  isPast: boolean
  events: PlayerEvent[]
}

const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

function mondayOf(now: Date): Date {
  const dow = now.getDay()
  const back = dow === 0 ? 6 : dow - 1
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
  date.setHours(0, 0, 0, 0)
  return date
}

function dateKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function eventIcon(type: EventType) {
  const props = { className: 'size-4', strokeWidth: 2 }
  switch (type) {
    case 'partido': return <IconTrophy {...props} />
    case 'gimnasio': return <IconBolt {...props} />
    case 'fisio': return <IconStethoscope {...props} />
    case 'viaje': return <IconPlane {...props} />
    case 'institucional': return <IconBuilding {...props} />
    default: return <IconBarbell {...props} />
  }
}

export function PlayerWeekAgenda({ token }: { token: string }) {
  const [events, setEvents] = useState<PlayerEvent[] | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<PlayerEvent | null>(null)
  const [savingAvailabilityId, setSavingAvailabilityId] = useState<string | null>(null)

  const monday = mondayOf(new Date())
  const weekEnd = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7)
  const mondayIso = monday.toISOString()
  const weekEndIso = weekEnd.toISOString()

  useEffect(() => {
    let cancelled = false
    const supabase = createBrowserSupabase()

    void supabase
      .rpc('get_player_calendar', { p_token: token, p_from: mondayIso, p_to: weekEndIso })
      .then(({ data }) => {
        if (cancelled) return
        setEvents(((data as PlayerEvent[] | null) ?? []).map((event) => ({
          ...event,
          plan_items: Array.isArray(event.plan_items) ? event.plan_items : [],
        })))
      })

    return () => { cancelled = true }
  }, [token, mondayIso, weekEndIso])

  async function declareAvailability(
    event: PlayerEvent,
    value: AvailabilityValue,
    extra?: AvailabilityExtra,
  ) {
    if (!event.player_id || savingAvailabilityId || !canAskAvailability(event)) return
    setSavingAvailabilityId(event.id)
    try {
      const response = await fetch(`/api/club/availability?event_id=${event.id}&player_id=${event.player_id}`, {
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
      const payload = await response.json() as {
        call_up?: Partial<PlayerEvent> & { id?: string }
      }
      if (!response.ok || !payload.call_up) return

      setEvents((current) => current?.map((item) => (
        item.id === event.id ? mergeCallUp(item, payload.call_up!) : item
      )) ?? current)
      setSelectedEvent((current) => current?.id === event.id
        ? mergeCallUp(current, payload.call_up!)
        : current)
    } finally {
      setSavingAvailabilityId(null)
    }
  }

  if (!events) return null

  const todayKey = todayLocalDateKey()
  const days: Day[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)
    const key = dateKeyOf(date)
    return {
      key,
      index,
      date,
      isToday: key === todayKey,
      isPast: key < todayKey,
      events: [],
    }
  })
  const byKey = new Map(days.map((day) => [day.key, day]))

  for (const event of events) byKey.get(localDateKey(event.starts_at))?.events.push(event)
  for (const day of days) {
    day.events.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
  }

  if (!days.some((day) => day.events.length > 0)) return null

  return (
    <>
      <section aria-label="Tu agenda de la semana">
        <div className="mb-3 flex items-center gap-2">
          <h2 className="flex items-center gap-1.5 text-[13px] font-black uppercase tracking-wider text-(color:--app-text-muted)">
            <CalendarDays className="size-3.5" strokeWidth={2.5} />
            Tu agenda de la semana
          </h2>
        </div>

        <ul className="flex flex-col gap-2.5">
          {days.map((day) => <DayRow key={day.key} day={day} onSelect={setSelectedEvent} />)}
        </ul>
      </section>

      {selectedEvent && (
        <PlayerEventSheet
          event={selectedEvent}
          token={token}
          onClose={() => setSelectedEvent(null)}
          onDeclareAvailability={declareAvailability}
          saving={savingAvailabilityId === selectedEvent.id}
          showAvailability={canAskAvailability(selectedEvent)}
        />
      )}
    </>
  )
}

function DayRow({ day, onSelect }: { day: Day; onSelect: (event: PlayerEvent) => void }) {
  return (
    <li className="flex gap-2.5">
      <div className="flex w-11 shrink-0 flex-col items-center pt-2">
        <span className={`text-[10px] font-black uppercase tracking-wide ${
          day.isToday ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)'
        }`}>
          {DAY_NAMES[day.index]}
        </span>
        <span className={`mt-0.5 flex size-6 items-center justify-center rounded-full text-[12px] font-black ${
          day.isToday
            ? 'bg-(--app-accent) text-(--app-on-accent)'
            : day.isPast ? 'text-(color:--app-text-faint)' : 'text-(color:--app-text)'
        }`}>
          {day.date.getDate()}
        </span>
      </div>

      <div className={`flex min-w-0 flex-1 flex-col gap-2.5 ${day.isPast && !day.isToday ? 'opacity-60' : ''}`}>
        {day.events.length === 0 ? (
          // min-h-15 = la altura exacta de una EventCard (ícono 32px + py-3.5),
          // para que el bloque "Libre" alinee con los días que sí tienen algo.
          <div className="flex min-h-15 items-center rounded-lg border border-dashed border-(color:--app-border) px-3.5">
            <span className="text-[12px] text-(color:--app-text-faint)">Libre</span>
          </div>
        ) : day.events.map((event) => (
          <EventCard key={event.id} event={event} onSelect={onSelect} />
        ))}
      </div>
    </li>
  )
}

function EventCard({ event, onSelect }: { event: PlayerEvent; onSelect: (event: PlayerEvent) => void }) {
  const isPartido = event.type === 'partido'
  const title = isPartido && event.opponent
    ? `vs ${event.opponent}`
    : (event.title?.trim() || EVENT_TYPE_LABEL[event.type])

  return (
    <button
      type="button"
      onClick={() => onSelect(event)}
      className="flex w-full items-center gap-3 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3.5 text-left transition-transform duration-150 active:scale-[0.98]"
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
        style={{
          background: isPartido ? 'var(--app-accent)' : 'var(--app-accent-soft)',
          color: isPartido ? 'var(--app-on-accent)' : 'var(--app-accent-fg)',
        }}
      >
        {eventIcon(event.type)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-(color:--app-text)">{title}</p>
        <p className="mt-0.5 truncate text-[11px] text-(color:--app-text-muted)">
          {[event.time_tbd ? 'Horario a definir' : formatTime(event.starts_at), event.location].filter(Boolean).join(' · ')}
        </p>
        {event.linked_routine_id && (
          <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-(color:--app-accent-fg)">
            <IconBarbell className="size-3" strokeWidth={2.25} /> Incluye rutina
          </p>
        )}
      </div>
      <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
    </button>
  )
}
