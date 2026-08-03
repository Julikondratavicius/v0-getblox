'use client'

/**
 * "Mi semana" — la semana real del jugador de club (lunes a domingo).
 *
 * Reemplaza a la racha/meta de días en la Home cuando el atleta pertenece a un
 * club. Ahí la meta semanal no existe: los días los fija el calendario del club,
 * no el atleta. Esta tira arma la semana con tres fuentes reales, sin inventar
 * denominadores:
 *   · get_player_calendar  → los días fijos del club (entrenamiento, partido…)
 *   · get_player_checkins  → el RPE del Pulse post-evento del club
 *   · session_logs         → lo que entrena por su cuenta con su rutina
 *
 * Un día sin nada es un día libre, no un día fallado.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { IconBarbell, IconTrophy, IconStethoscope, IconPlane, IconBuilding, IconBolt } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import { EVENT_TYPE_LABEL, type EventType, type PlayerEvent } from '@/components/client-app/player-agenda-shared'
import { localDateKey, todayLocalDateKey } from '@/lib/timezone'

// ─── Tipos internos ───────────────────────────────────────────────────────────

type Checkin = { lastEventId: string; status: string; rpe: number | null }

/** Una fila del detalle: un evento del club o un entrenamiento propio. */
type Item =
  | { kind: 'club'; event: PlayerEvent; checkin: Checkin | null }
  | { kind: 'own'; session: SessionLogRow }

type Day = {
  key: string        // YYYY-MM-DD
  index: number      // 0 = lunes … 6 = domingo
  isToday: boolean
  items: Item[]
}

// ─── Fechas ───────────────────────────────────────────────────────────────────

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const SHORT_DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

/** Lunes 00:00 de la semana en curso, en hora local. */
function mondayOf(now: Date): Date {
  const dow = now.getDay()
  const back = dow === 0 ? 6 : dow - 1
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)
  d.setHours(0, 0, 0, 0)
  return d
}

function rangeLabel(monday: Date, sunday: Date): string {
  const sameMonth = monday.getMonth() === sunday.getMonth()
  const from = sameMonth ? `${monday.getDate()}` : `${monday.getDate()} ${MONTHS[monday.getMonth()]}`
  return `${from} – ${sunday.getDate()} ${MONTHS[sunday.getMonth()]}`
}

// ─── Íconos por tipo de evento ────────────────────────────────────────────────

function eventIcon(type: EventType, className: string) {
  const props = { className, strokeWidth: 2.25 }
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

export function PlayerWeekStrip({ token, sessions }: { token: string; sessions: SessionLogRow[] }) {
  const [events, setEvents]     = useState<PlayerEvent[] | null>(null)
  const [checkins, setCheckins] = useState<Checkin[]>([])

  const now     = new Date()
  const monday  = mondayOf(now)
  const sunday  = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  const weekEnd = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7)
  const mondayIso = monday.toISOString()
  const weekEndIso = weekEnd.toISOString()

  useEffect(() => {
    let cancelled = false
    const supabase = createBrowserSupabase()

    void Promise.all([
      supabase.rpc('get_player_calendar', { p_token: token, p_from: mondayIso, p_to: weekEndIso }),
      supabase.rpc('get_player_checkins', { p_token: token, p_from: mondayIso, p_to: weekEndIso }),
    ]).then(([calendarRes, checkinsRes]) => {
      if (cancelled) return
      setEvents((calendarRes.data as PlayerEvent[] | null) ?? [])
      setCheckins(
        ((checkinsRes.data as Array<{ last_event_id: string; status: string; rpe: number | null }> | null) ?? [])
          .map((c) => ({ lastEventId: c.last_event_id, status: c.status, rpe: c.rpe })),
      )
    })

    return () => { cancelled = true }
  }, [token, mondayIso, weekEndIso])

  if (!events) return null

  const todayKey = todayLocalDateKey()
  const checkinByEvent = new Map(checkins.map((c) => [c.lastEventId, c]))

  // Armado de los 7 días con lo que realmente pasó / va a pasar.
  const days: Day[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    const key = localDateKey(d.toISOString())
    return { key, index: i, isToday: key === todayKey, items: [] }
  })
  const dayByKey = new Map(days.map((d) => [d.key, d]))

  for (const event of events) {
    const day = dayByKey.get(localDateKey(event.starts_at))
    if (day) day.items.push({ kind: 'club', event, checkin: checkinByEvent.get(event.id) ?? null })
  }
  for (const session of sessions) {
    const day = dayByKey.get(localDateKey(session.logged_at))
    if (day) day.items.push({ kind: 'own', session })
  }
  for (const day of days) {
    day.items.sort((a, b) => timeOf(a) - timeOf(b))
  }

  const withItems = days.filter((d) => d.items.length > 0)
  // Semana en blanco: no mostramos un cascarón vacío.
  if (withItems.length === 0) return null

  return (
    <section
      aria-label="Mi semana"
      className="rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13px] font-black text-(color:--app-text)">Mi semana</h2>
        <p className="text-[11px] text-(color:--app-text-muted)">{rangeLabel(monday, sunday)}</p>
      </div>

      {/* Tira lunes → domingo */}
      <div className="mt-2.5 grid grid-cols-7 gap-1">
        {days.map((day) => (
          <DayCell key={day.key} day={day} />
        ))}
      </div>

      {/* Detalle: solo los días con algo */}
      <ul className="mt-3 flex flex-col gap-2 border-t border-(color:--app-border) pt-2.5">
        {withItems.map((day) =>
          day.items.map((item, idx) => (
            <ItemRow key={`${day.key}-${idx}`} day={day} item={item} token={token} />
          )),
        )}
      </ul>
    </section>
  )
}

function timeOf(item: Item): number {
  return item.kind === 'club'
    ? new Date(item.event.starts_at).getTime()
    : new Date(item.session.logged_at).getTime()
}

// ─── Celda de un día ──────────────────────────────────────────────────────────

function DayCell({ day }: { day: Day }) {
  const club = day.items.find((i) => i.kind === 'club') as Extract<Item, { kind: 'club' }> | undefined
  const hasSomething = day.items.length > 0
  const registered = day.items.some((i) =>
    i.kind === 'club' ? i.checkin?.rpe != null : i.session.rpe != null,
  )

  // Hecho y registrado → acento pleno. Hecho sin registrar / futuro → suave.
  const style = registered
    ? { background: 'var(--app-accent)', color: 'var(--app-on-accent)' }
    : hasSomething
      ? { background: 'var(--app-accent-soft)', color: 'var(--app-accent-fg)' }
      : { background: 'var(--app-surface-3)', color: 'var(--app-text-faint)' }

  return (
    <div className="flex flex-col items-center gap-1">
      <span
        className={`text-[10px] font-bold uppercase ${day.isToday ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)'}`}
      >
        {LETTERS[day.index]}
      </span>
      <span
        className="flex size-8 items-center justify-center rounded-[10px]"
        style={{
          ...style,
          outline: day.isToday ? '1.5px solid var(--app-accent-fg)' : undefined,
          outlineOffset: '1.5px',
        }}
        aria-label={`${SHORT_DAYS[day.index]}: ${hasSomething ? `${day.items.length} actividad(es)` : 'libre'}`}
      >
        {club
          ? eventIcon(club.event.type, 'size-4')
          : hasSomething
            ? <IconBarbell className="size-4" strokeWidth={2.25} />
            : <span className="size-1.5 rounded-full bg-(--app-surface-4)" />}
      </span>
    </div>
  )
}

// ─── Fila de detalle ──────────────────────────────────────────────────────────

function ItemRow({ day, item, token }: { day: Day; item: Item; token: string }) {
  const dayLabel = day.isToday ? 'Hoy' : SHORT_DAYS[day.index] ?? ''

  if (item.kind === 'own') {
    const rpe = item.session.rpe
    return (
      <li className="flex items-center gap-2.5">
        <span className="w-9 shrink-0 text-[11px] font-bold text-(color:--app-text-faint)">{dayLabel}</span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-(color:--app-text)">
          Por tu cuenta
        </span>
        <StatusChip
          text={rpe != null ? `RPE ${rpe}` : 'Sin RPE'}
          strong={rpe != null}
        />
      </li>
    )
  }

  const { event, checkin } = item
  const title = event.title?.trim() || EVENT_TYPE_LABEL[event.type]
  const started = new Date(event.ends_at ?? event.starts_at).getTime() <= Date.now()

  return (
    <li className="flex items-center gap-2.5">
      <span className="w-9 shrink-0 text-[11px] font-bold text-(color:--app-text-faint)">{dayLabel}</span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-(color:--app-text)">
        {event.type === 'partido' && event.opponent ? `vs ${event.opponent}` : title}
      </span>
      <ClubStatus event={event} checkin={checkin} started={started} token={token} />
    </li>
  )
}

/**
 * El estado de un día del club, en una sola palabra.
 * Pasado  → el RPE del Pulse (o su ausencia), o que avisó que no iba.
 * Futuro  → la convocatoria si ya se decidió, si no la disponibilidad, y si
 *           falta responder, el link para hacerlo.
 */
function ClubStatus({
  event, checkin, started, token,
}: { event: PlayerEvent; checkin: Checkin | null; started: boolean; token: string }) {
  const declined = event.availability_declared === 'no_disponible'

  if (started) {
    if (checkin?.rpe != null) return <StatusChip text={`RPE ${checkin.rpe}`} strong />
    if (declined) return <StatusChip text="No fuiste" />
    return <StatusChip text="Sin RPE" />
  }

  if (event.call_up_status === 'convocado') {
    return <StatusChip text={event.role === 'suplente' ? 'Suplente' : 'Convocado'} strong />
  }
  if (event.call_up_status === 'no_convocado') return <StatusChip text="No convocado" />
  if (declined) return <StatusChip text="No vas" />
  if (event.availability_declared === 'duda') return <StatusChip text="En duda" />
  if (event.availability_declared === 'disponible') return <StatusChip text="Vas" strong />

  // Falta responder y la ventana ya abrió → única acción de la tira.
  if (event.availability_window_opened) {
    return (
      <Link
        href={`/c/${token}/agenda`}
        className="shrink-0 rounded-full bg-(--app-accent) px-2.5 py-1 text-[11px] font-black text-(--app-on-accent) transition-opacity active:opacity-70"
      >
        Responder
      </Link>
    )
  }

  return <StatusChip text={formatHour(event.starts_at)} />
}

function StatusChip({ text, strong = false }: { text: string; strong?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
        strong
          ? 'bg-(--app-accent-soft) text-(color:--app-accent-strong-text)'
          : 'bg-(--app-surface-3) text-(color:--app-text-muted)'
      }`}
    >
      {text}
    </span>
  )
}

function formatHour(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}
