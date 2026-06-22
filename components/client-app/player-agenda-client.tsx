'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, MapPin, CalendarDays, Trophy } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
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

export function PlayerAgendaClient({ token }: { token: string }) {
  const router = useRouter()
  const [monthDate, setMonthDate] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [events, setEvents]   = useState<PlayerEvent[] | null>(null)
  const [clubName, setClubName] = useState<string | null>(null)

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
        const list = (data as PlayerEvent[] | null) ?? []
        setEvents(list)
        if (list[0]?.club_name) setClubName(list[0].club_name)
      })
  }, [token, monthDate])

  const grouped = useMemo(() => (events ? groupByDay(events) : []), [events])

  const goPrev = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  const goNext = () => setMonthDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))

  const isCurrentMonth = (() => {
    const n = new Date()
    return monthDate.getFullYear() === n.getFullYear() && monthDate.getMonth() === n.getMonth()
  })()

  return (
    <div className="min-h-screen bg-[#fafaf8]">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-20 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 70%, #21493699 100%)' }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            aria-label="Volver"
            className="flex size-9 items-center justify-center rounded-full bg-white/10 text-white transition-transform active:scale-95"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 text-[18px] font-black text-white">
              <CalendarDays className="size-4 text-[#72e0a0]" strokeWidth={2.5} /> Agenda
            </h1>
            {clubName && <p className="truncate text-[12px] text-white/55">{clubName}</p>}
          </div>
        </div>

        {/* Navegador de mes */}
        <div className="mt-4 flex items-center justify-between">
          <button
            onClick={goPrev}
            aria-label="Mes anterior"
            className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white/80 transition-transform active:scale-95"
          >
            <ChevronLeft className="size-4" />
          </button>
          <p className="text-[15px] font-black text-white">
            {MONTHS[monthDate.getMonth()]} {monthDate.getFullYear()}
          </p>
          <button
            onClick={goNext}
            aria-label="Mes siguiente"
            className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white/80 transition-transform active:scale-95"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </header>

      {/* ── Contenido ────────────────────────────────────────────────────── */}
      <div className="px-4 py-4 pb-28">
        {events === null ? (
          <AgendaSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyMonth isCurrentMonth={isCurrentMonth} />
        ) : (
          <div className="flex flex-col gap-4">
            {grouped.map((day) => (
              <DayGroup key={day.dayKey} iso={day.iso} events={day.events} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Grupo de un día ──────────────────────────────────────────────────────────

function DayGroup({ iso, events }: { iso: string; events: PlayerEvent[] }) {
  const d     = new Date(iso)
  const today = isToday(iso)

  return (
    <section>
      <div className="mb-2 flex items-center gap-2.5">
        <div
          className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-xl ${today ? 'bg-[#2a6b4a] text-white' : 'bg-white text-[#302f2b] ring-1 ring-[#edece7]'}`}
        >
          <span className="text-[16px] font-black leading-none">{d.getDate()}</span>
          <span className={`text-[9px] font-bold uppercase ${today ? 'text-white/70' : 'text-[#8f8e8b]'}`}>
            {DAY_FULL[d.getDay()]?.slice(0, 3)}
          </span>
        </div>
        <div>
          <p className="text-[13px] font-black text-[#302f2b]">
            {today ? 'Hoy' : DAY_FULL[d.getDay()]}
          </p>
          <p className="text-[11px] font-medium text-[#8f8e8b]">
            {events.length} {events.length === 1 ? 'evento' : 'eventos'}
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {events.map((e) => (
          <AgendaEventCard key={e.id} event={e} />
        ))}
      </ul>
    </section>
  )
}

// ── Card de evento ───────────────────────────────────────────────────────────

function AgendaEventCard({ event }: { event: PlayerEvent }) {
  const isPartido = event.type === 'partido'
  const colors    = EVENT_TYPE_COLOR[event.type]

  if (isPartido) {
    return (
      <li
        className="overflow-hidden rounded-2xl shadow-sm"
        style={{ background: 'linear-gradient(150deg, #0c1e14 0%, #1a3829 58%, #22503c 100%)' }}
      >
        <div className="h-[3px] w-full bg-[#2a6b4a]" />
        <div className="p-4">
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
          </div>
        </div>
      </li>
    )
  }

  return (
    <li className="flex items-stretch overflow-hidden rounded-2xl border border-[#edece7] bg-white shadow-sm">
      <div className="w-1 shrink-0" style={{ background: colors.text }} />
      <div className="flex flex-1 items-center gap-3 p-3.5">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ background: colors.bg, color: colors.text }}
        >
          {EVENT_TYPE_ICON[event.type]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-black text-[#302f2b]">{event.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#8f8e8b]">
            <span className="font-bold text-[#5f5e59]">{EVENT_TYPE_LABEL[event.type]}</span>
            {event.location && (
              <>
                <span className="text-[#d6d5d0]">·</span>
                <span className="flex items-center gap-1"><MapPin className="size-3" /> {event.location}</span>
              </>
            )}
          </p>
        </div>
        <span className="shrink-0 text-[14px] font-black tabular-nums text-[#2a6b4a]">
          {formatTime(event.starts_at)}
        </span>
      </div>
    </li>
  )
}

// ── Estados ──────────────────────────────────────────────────────────────────

function EmptyMonth({ isCurrentMonth }: { isCurrentMonth: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <CalendarDays className="size-7 text-[#2a6b4a]" strokeWidth={1.75} />
      </div>
      <p className="text-[16px] font-black text-[#302f2b]">
        {isCurrentMonth ? 'No hay eventos este mes' : 'Mes sin eventos'}
      </p>
      <p className="max-w-[260px] text-[13px] text-[#8f8e8b]">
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
            <div className="size-11 animate-pulse rounded-xl bg-[#edece7]" />
            <div className="flex flex-col gap-1.5">
              <div className="h-3 w-20 animate-pulse rounded bg-[#edece7]" />
              <div className="h-2.5 w-14 animate-pulse rounded bg-[#f0efea]" />
            </div>
          </div>
          <div className="h-[68px] animate-pulse rounded-2xl bg-[#edece7]" />
        </div>
      ))}
    </div>
  )
}
