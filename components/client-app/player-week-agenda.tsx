'use client'

/**
 * "Tu agenda de hoy" — gancho de engagement diario en la Home del atleta.
 * Muestra el próximo evento del plantel, con el link a la agenda completa.
 * Solo se renderiza si el jugador pertenece a un club y tiene eventos próximos.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { IconCalendarMonth as CalendarDays, IconMapPin as MapPin, IconChevronRight as ChevronRight, IconTrophy as Trophy } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  type PlayerEvent,
  EVENT_TYPE_ICON,
  EVENT_TYPE_LABEL,
  EVENT_TYPE_COLOR,
  formatTime,
  relativeDayLabel,
  isToday,
} from '@/components/client-app/player-agenda-shared'

export function PlayerWeekAgenda({ token }: { token: string }) {
  const [events, setEvents] = useState<PlayerEvent[] | null>(null)

  useEffect(() => {
    const supabase = createBrowserSupabase()
    const now  = new Date()
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const to   = new Date(from.getTime() + 180 * 86_400_000)

    void supabase
      .rpc('get_player_calendar', {
        p_token: token,
        p_from:  from.toISOString(),
        p_to:    to.toISOString(),
      })
      .then(({ data }) => {
        const upcoming = ((data as PlayerEvent[] | null) ?? [])
          .filter((event) => new Date(event.ends_at ?? event.starts_at).getTime() >= Date.now())
          .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
        setEvents(upcoming.slice(0, 1))
      })
  }, [token])

  // No mostrar nada si no es jugador de club o no hay eventos próximos.
  if (!events || events.length === 0) return null

  const next = events[0]
  if (!next) return null

  return (
    <section aria-label="Tu agenda de hoy">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-[13px] font-black uppercase tracking-wider text-(color:--app-text-muted)">
          <CalendarDays className="size-3.5" strokeWidth={2.5} />
          Tu agenda de hoy
        </h2>
        <Link
          href={`/c/${token}/agenda`}
          className="flex items-center gap-0.5 text-[12px] font-bold text-(color:--app-accent-fg) transition-opacity active:opacity-60"
        >
          Ver agenda <ChevronRight className="size-3.5" />
        </Link>
      </div>

      <NextEventHero event={next} token={token} />
    </section>
  )
}

// ── Card destacada del próximo evento ────────────────────────────────────────

function NextEventHero({ event, token }: { event: PlayerEvent; token: string }) {
  const isPartido = event.type === 'partido'
  const colors    = EVENT_TYPE_COLOR[event.type]
  const today     = isToday(event.starts_at)

  // El partido se destaca con el gradiente oscuro del brand.
  if (isPartido) {
    return (
      <Link
        href={`/c/${token}/agenda`}
        className="block overflow-hidden rounded-lg border border-[#12351f] transition-transform active:scale-[0.99]"
        style={{ background: '#1a3829' }}
      >
        <div className="h-[3px] w-full bg-(--app-accent)" />
        <div className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
              <Trophy className="size-3" strokeWidth={2.5} /> Partido
            </span>
            <span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-black ${today ? 'bg-[#72e0a0] text-[#0c1e14]' : 'bg-white/10 text-white/80'}`}>
              {relativeDayLabel(event.starts_at)} · {formatTime(event.starts_at)}
            </span>
          </div>
          <p className="mt-2.5 text-[19px] font-black leading-tight text-white">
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
      </Link>
    )
  }

  return (
    <Link
      href={`/c/${token}/agenda`}
      className="block overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) transition-transform active:scale-[0.99]"
    >
      <div className="flex items-stretch">
        {/* Banda de color a la izquierda */}
        <div className="w-1 shrink-0" style={{ background: colors.text }} />
        <div className="flex-1 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest"
              style={{ background: colors.bg, color: colors.text }}
            >
              {EVENT_TYPE_ICON[event.type]} {EVENT_TYPE_LABEL[event.type]}
            </span>
            <span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-black ${today ? 'bg-(--app-accent) text-(--app-on-accent)' : 'bg-(--app-surface-4) text-(color:--app-text-soft)'}`}>
              {relativeDayLabel(event.starts_at)} · {formatTime(event.starts_at)}
            </span>
          </div>
          <p className="mt-2.5 text-[17px] font-black leading-tight text-(color:--app-text)">{event.title}</p>
          {event.location && (
            <p className="mt-1 flex items-center gap-1 text-[12px] text-(color:--app-text-muted)">
              <MapPin className="size-3" /> {event.location}
            </p>
          )}
        </div>
      </div>
    </Link>
  )
}

// ── Fila compacta de evento próximo ──────────────────────────────────────────

function UpcomingRow({ event, token }: { event: PlayerEvent; token: string }) {
  const colors = EVENT_TYPE_COLOR[event.type]
  return (
    <li>
      <Link
        href={`/c/${token}/agenda`}
        className="flex items-center gap-3 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3 py-2.5 transition-colors active:bg-(--app-bg)"
      >
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg"
          style={{ background: colors.bg, color: colors.text }}
        >
          {EVENT_TYPE_ICON[event.type]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-bold text-(color:--app-text)">{event.title}</p>
          <p className="mt-0.5 text-[12px] text-(color:--app-text-muted)">
            {relativeDayLabel(event.starts_at)} · {formatTime(event.starts_at)}
          </p>
        </div>
        <ChevronRight className="size-4 shrink-0 text-(color:--app-text-faint)" />
      </Link>
    </li>
  )
}
