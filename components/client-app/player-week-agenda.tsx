'use client'

/**
 * "Tu agenda de la semana" — lunes a domingo en la Home del atleta.
 *
 * Muestra la semana que diseñó el staff. Nada se infiere: un día solo aparece
 * ocupado si alguien lo cargó en alguna de las tres fuentes que tienen día de
 * la semana real (ver migración 20260803120000_player_week_agenda.sql):
 *
 *   · club_events            → el calendario del club (con su rutina asociada)
 *   · program_sessions       → semana × día de una planificación activa
 *   · routine_assignments    → los días que el coach eligió al asignar la rutina
 *
 * Un día sin nada dice "Libre". Una rutina sin días elegidos no se ubica en
 * ningún día: se sigue llegando a ella por "Mi plan".
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  IconCalendarMonth as CalendarDays,
  IconChevronRight as ChevronRight,
  IconBarbell,
  IconTrophy,
  IconBolt,
  IconStethoscope,
  IconPlane,
  IconBuilding,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  type PlayerEvent,
  EVENT_TYPE_LABEL,
  type EventType,
  formatTime,
} from '@/components/client-app/player-agenda-shared'
import { localDateKey, todayLocalDateKey } from '@/lib/timezone'

// ─── Tipos ────────────────────────────────────────────────────────────────────

/** Fila de get_player_week_plan: lo planificado que sí tiene día. */
type PlanItem = {
  source:       'program' | 'routine'
  plan_date:    string          // YYYY-MM-DD
  title:        string | null
  session_type: string | null
  routine_id:   string | null
  routine_name: string | null
  day_index:    number | null   // índice 0-based dentro de la rutina
  day_name:     string | null
}

type Day = {
  key:     string   // YYYY-MM-DD
  index:   number   // 0 = lunes … 6 = domingo
  date:    Date
  isToday: boolean
  isPast:  boolean
  events:  PlayerEvent[]
  plan:    PlanItem[]
}

// ─── Fechas ───────────────────────────────────────────────────────────────────

const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MONTHS    = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Lunes 00:00 de la semana en curso, hora local. */
function mondayOf(now: Date): Date {
  const dow  = now.getDay()
  const back = dow === 0 ? 6 : dow - 1
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
  d.setHours(0, 0, 0, 0)
  return d
}

function dateKeyOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function rangeLabel(monday: Date, sunday: Date): string {
  const from = monday.getMonth() === sunday.getMonth()
    ? `${monday.getDate()}`
    : `${monday.getDate()} ${MONTHS[monday.getMonth()]}`
  return `${from} – ${sunday.getDate()} ${MONTHS[sunday.getMonth()]}`
}

function eventIcon(type: EventType) {
  const props = { className: 'size-4', strokeWidth: 2 }
  switch (type) {
    case 'partido':       return <IconTrophy {...props} />
    case 'gimnasio':      return <IconBolt {...props} />
    case 'fisio':         return <IconStethoscope {...props} />
    case 'viaje':         return <IconPlane {...props} />
    case 'institucional': return <IconBuilding {...props} />
    default:              return <IconBarbell {...props} />
  }
}

// ─── Componente ───────────────────────────────────────────────────────────────

export function PlayerWeekAgenda({ token }: { token: string }) {
  const [events, setEvents] = useState<PlayerEvent[] | null>(null)
  const [plan, setPlan]     = useState<PlanItem[]>([])

  const monday  = mondayOf(new Date())
  const sunday  = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  const weekEnd = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7)
  const mondayIso  = monday.toISOString()
  const weekEndIso = weekEnd.toISOString()
  const mondayKey  = dateKeyOf(monday)
  const sundayKey  = dateKeyOf(sunday)

  useEffect(() => {
    let cancelled = false
    const supabase = createBrowserSupabase()

    void Promise.all([
      supabase.rpc('get_player_calendar', { p_token: token, p_from: mondayIso, p_to: weekEndIso }),
      // El RPC del plan llega con la migración 20260803120000: si todavía no
      // está, la agenda muestra solo el calendario del club.
      supabase.rpc('get_player_week_plan', { p_token: token, p_from: mondayKey, p_to: sundayKey }),
    ]).then(([calendarRes, planRes]) => {
      if (cancelled) return
      setEvents((calendarRes.data as PlayerEvent[] | null) ?? [])
      setPlan(planRes.error ? [] : ((planRes.data as PlanItem[] | null) ?? []))
    })

    return () => { cancelled = true }
  }, [token, mondayIso, weekEndIso, mondayKey, sundayKey])

  if (!events) return null

  const todayKey = todayLocalDateKey()

  const days: Day[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    const key  = dateKeyOf(date)
    return { key, index: i, date, isToday: key === todayKey, isPast: key < todayKey, events: [], plan: [] }
  })
  const byKey = new Map(days.map((d) => [d.key, d]))

  for (const event of events) byKey.get(localDateKey(event.starts_at))?.events.push(event)
  for (const item of plan)    byKey.get(item.plan_date.slice(0, 10))?.plan.push(item)
  for (const day of days) {
    day.events.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
  }

  // Semana sin nada cargado: la Home no muestra un cascarón vacío.
  const hasAnything = days.some((d) => d.events.length > 0 || d.plan.length > 0)
  if (!hasAnything) return null

  return (
    <section aria-label="Tu agenda de la semana">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-[13px] font-black uppercase tracking-wider text-(color:--app-text-muted)">
          <CalendarDays className="size-3.5" strokeWidth={2.5} />
          Tu agenda de la semana
        </h2>
        <Link
          href={`/c/${token}/agenda`}
          className="flex shrink-0 items-center gap-0.5 text-[12px] font-bold text-(color:--app-accent-fg) transition-opacity active:opacity-60"
        >
          Ver agenda <ChevronRight className="size-3.5" />
        </Link>
      </div>

      <ul className="flex flex-col gap-1.5">
        {days.map((day) => <DayRow key={day.key} day={day} token={token} />)}
      </ul>
    </section>
  )
}

// ─── Fila de un día ───────────────────────────────────────────────────────────

function DayRow({ day, token }: { day: Day; token: string }) {
  const empty = day.events.length === 0 && day.plan.length === 0

  return (
    <li className="flex gap-2.5">
      {/* Columna del día */}
      <div className="flex w-11 shrink-0 flex-col items-center pt-2">
        <span
          className={`text-[10px] font-black uppercase tracking-wide ${
            day.isToday ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)'
          }`}
        >
          {DAY_NAMES[day.index]}
        </span>
        <span
          className={`mt-0.5 flex size-6 items-center justify-center rounded-full text-[12px] font-black ${
            day.isToday
              ? 'bg-(--app-accent) text-(--app-on-accent)'
              : day.isPast ? 'text-(color:--app-text-faint)' : 'text-(color:--app-text)'
          }`}
        >
          {day.date.getDate()}
        </span>
      </div>

      {/* Contenido del día */}
      <div className={`flex min-w-0 flex-1 flex-col gap-1.5 ${day.isPast && !day.isToday ? 'opacity-60' : ''}`}>
        {empty ? (
          <div className="flex h-9 items-center rounded-lg border border-dashed border-(color:--app-border) px-3">
            <span className="text-[12px] text-(color:--app-text-faint)">Libre</span>
          </div>
        ) : (
          <>
            {day.events.map((event) => <EventCard key={event.id} event={event} token={token} />)}
            {day.plan.map((item, i) => <PlanCard key={`${item.source}-${i}`} item={item} token={token} />)}
          </>
        )}
      </div>
    </li>
  )
}

/** Lo que el club puso en el calendario. Toca → la agenda, donde vive el detalle. */
function EventCard({ event, token }: { event: PlayerEvent; token: string }) {
  const isPartido = event.type === 'partido'
  const title = isPartido && event.opponent
    ? `vs ${event.opponent}`
    : (event.title?.trim() || EVENT_TYPE_LABEL[event.type])

  return (
    <Link
      href={`/c/${token}/agenda`}
      className="flex items-center gap-2.5 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-3 py-2.5 transition-transform active:scale-[0.99]"
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
        style={{
          background: isPartido ? 'var(--app-accent)' : 'var(--app-accent-soft)',
          color:      isPartido ? 'var(--app-on-accent)' : 'var(--app-accent-fg)',
        }}
      >
        {eventIcon(event.type)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-(color:--app-text)">{title}</p>
        <p className="mt-0.5 truncate text-[11px] text-(color:--app-text-muted)">
          {[formatTime(event.starts_at), event.linked_routine_name, event.location]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
    </Link>
  )
}

/**
 * Lo planificado por el coach. Si es un día de la rutina asignada, la tarjeta
 * abre ese entrenamiento; si viene de una planificación, abre el plan.
 */
function PlanCard({ item, token }: { item: PlanItem; token: string }) {
  const isRoutineDay = item.source === 'routine' && item.day_index != null
  const href = isRoutineDay
    ? `/c/${token}/sesion?dia=${item.day_index}`
    : `/c/${token}/rutina`

  const title = item.title?.trim()
    || item.day_name?.trim()
    || item.routine_name?.trim()
    || 'Entrenamiento'

  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-3 py-2.5 transition-transform active:scale-[0.99]"
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-lg"
        style={{ background: 'var(--app-accent-soft)', color: 'var(--app-accent-fg)' }}
      >
        <IconBarbell className="size-4" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-(color:--app-text)">{title}</p>
        {item.routine_name && (
          <p className="mt-0.5 truncate text-[11px] text-(color:--app-text-muted)">{item.routine_name}</p>
        )}
      </div>
      <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
    </Link>
  )
}
