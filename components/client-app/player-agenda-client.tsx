'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, MapPin, CalendarDays, Trophy, X, Clock3, ListChecks, ExternalLink } from 'lucide-react'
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

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function isPastDay(iso: string) {
  return startOfLocalDay(new Date(iso)) < startOfLocalDay(new Date())
}

function isPastEvent(event: PlayerEvent) {
  return new Date(event.ends_at ?? event.starts_at).getTime() < Date.now()
}

export function PlayerAgendaClient({ token }: { token: string }) {
  const router = useRouter()
  const [monthDate, setMonthDate] = useState(() => {
    const n = new Date()
    return new Date(n.getFullYear(), n.getMonth(), 1)
  })
  const [events, setEvents]   = useState<PlayerEvent[] | null>(null)
  const [clubName, setClubName] = useState<string | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<PlayerEvent | null>(null)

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
        }))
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
        className="sticky top-0 z-20 border-b border-[#143321] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]"
        style={{ background: '#0c1e14' }}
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
              <DayGroup key={day.dayKey} iso={day.iso} events={day.events} onSelect={setSelectedEvent} />
            ))}
          </div>
        )}
      </div>

      {selectedEvent && (
        <EventDetailSheet event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      )}
    </div>
  )
}

// ── Grupo de un día ──────────────────────────────────────────────────────────

function DayGroup({
  iso,
  events,
  onSelect,
}: {
  iso: string
  events: PlayerEvent[]
  onSelect: (event: PlayerEvent) => void
}) {
  const d     = new Date(iso)
  const today = isToday(iso)
  const past = isPastDay(iso)

  return (
    <section className={past ? 'opacity-65' : undefined}>
      <div className="mb-2.5 flex items-center gap-2.5">
        <div
          className={`flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border ${today ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#edece7] bg-white text-[#302f2b]'}`}
        >
          <span className="text-[16px] font-black leading-none">{d.getDate()}</span>
          <span className={`text-[9px] font-bold uppercase ${today ? 'text-white/70' : 'text-[#8f8e8b]'}`}>
            {DAY_FULL[d.getDay()]?.slice(0, 3)}
          </span>
        </div>
        <div>
          <p className="text-[14px] font-black text-[#302f2b]">
            {today ? 'Hoy · actividad del día' : DAY_FULL[d.getDay()]}
          </p>
          <p className="text-[11px] font-medium text-[#8f8e8b]">
            {events.length} {events.length === 1 ? 'evento' : 'eventos'}
          </p>
        </div>
      </div>

      <ul className="flex flex-col gap-2">
        {events.map((e) => (
          <AgendaEventCard key={e.id} event={e} onSelect={onSelect} />
        ))}
      </ul>
    </section>
  )
}

// ── Card de evento ───────────────────────────────────────────────────────────

function AgendaEventCard({ event, onSelect }: { event: PlayerEvent; onSelect: (event: PlayerEvent) => void }) {
  const isPartido = event.type === 'partido'
  const colors    = EVENT_TYPE_COLOR[event.type]
  const past = isPastEvent(event)
  const hasDetails = !!event.description || event.plan_items.length > 0 || event.plan_items.some((item) => !!item.video_url)

  if (isPartido) {
    return (
      <li
        className={`overflow-hidden rounded-2xl border border-[#12351f] ${past ? 'opacity-70 grayscale-[0.15]' : ''}`}
        style={{ background: 'linear-gradient(150deg, #0c1e14 0%, #1a3829 58%, #22503c 100%)' }}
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
      </li>
    )
  }

  return (
    <li className={`overflow-hidden rounded-2xl border border-[#edece7] bg-white ${past ? 'bg-[#fbfbfa] opacity-65' : ''}`}>
      <button type="button" onClick={() => onSelect(event)} className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3.5 text-left transition-transform active:scale-[0.99]">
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
        <span className="flex min-w-[54px] shrink-0 items-center justify-end text-[14px] font-black tabular-nums text-[#2a6b4a]">
          {formatTime(event.starts_at)}
        </span>
      </button>
    </li>
  )
}

function EventDetailSheet({ event, onClose }: { event: PlayerEvent; onClose: () => void }) {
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
        className="max-h-[86vh] w-full overflow-y-auto rounded-t-[24px] border border-[#edece7] bg-white p-5"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#d8d7d2]" />
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: colors.bg, color: colors.text }}>
            {EVENT_TYPE_ICON[event.type]}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: colors.text }}>
              {EVENT_TYPE_LABEL[event.type]}
            </p>
            <h2 className="mt-1 text-[20px] font-black leading-tight text-[#302f2b]">{title}</h2>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-[#8f8e8b]">
              <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{formatTime(event.starts_at)}</span>
              {event.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{event.location}</span>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
          >
            <X className="size-5" />
          </button>
        </div>

        {event.description && (
          <div className="mt-5 rounded-2xl border border-[#edece7] bg-[#fafaf8] p-4">
            <p className="text-[13px] leading-6 text-[#5f5e59]">{event.description}</p>
          </div>
        )}

        {event.plan_items.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-2 text-[12px] font-black uppercase tracking-widest text-[#8f8e8b]">
              <ListChecks className="size-4" />
              Bloques
            </div>
            <div className="flex flex-col gap-2">
              {event.plan_items.map((item, index) => (
                <div key={item.id ?? `${item.activity}-${index}`} className="rounded-2xl border border-[#edece7] bg-white p-3.5">
                  <div className="flex items-start gap-3">
                    <span className="min-w-[48px] rounded-lg bg-[#f0f9f4] px-2 py-1 text-center text-[12px] font-black tabular-nums text-[#2a6b4a]">
                      {item.duration || '-'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-black text-[#302f2b]">{item.activity}</p>
                      {(item.group || item.notes) && (
                        <p className="mt-1 text-[12px] leading-5 text-[#8f8e8b]">
                          {[item.group, item.notes].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {item.video_url && (
                        <a
                          href={item.video_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-[#f0f9f4] px-2.5 text-[12px] font-black text-[#2a6b4a] transition-transform active:scale-[0.97]"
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
