'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import { format, isToday, isTomorrow, isPast, parseISO, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Loader2, AlertCircle } from 'lucide-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { EventCard } from '@/components/club/event-card'
import { CreateEventModal } from '@/components/club/create-event-modal'
import type { ClubEvent, CallUp, EventCardState, EventType } from '@/lib/club/calendar-types'

// ── Tipos locales ────────────────────────────────────────────────────────────

type ClubInfo = {
  ok: boolean
  reason?: string
  club?:       { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?: {
    role: string
    can_view_medical:            boolean
    can_edit_roster:             boolean
    can_create_match_events:     boolean
    can_create_training_events:  boolean
    can_create_gym_events:       boolean
    can_create_travel_events:    boolean
    can_create_institutional_events: boolean
  }
}

type Squad = { id: string; name: string }

interface EventWithCallUp {
  event:  ClubEvent
  callUp: CallUp | null
  state:  EventCardState
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function dayLabel(date: Date): string {
  if (isToday(date))    return 'Hoy'
  if (isTomorrow(date)) return 'Mañana'
  return format(date, "EEEE d 'de' MMMM", { locale: es })
}

function capitalizeFirst(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function computeState(
  event: ClubEvent,
  callUp: CallUp | null,
  isStaff: boolean,
  playerId: string | null,
): EventCardState {
  if (isStaff) return 'staff_view'
  if (event.type !== 'partido') return 'staff_view' // no call-up para otros tipos
  if (!playerId) return 'no_callup'
  if (!callUp) {
    return event.availability_window_opened ? 'pending_availability' : 'no_callup'
  }
  if (callUp.call_up_status === 'no_convocado') return 'not_called_up'
  if (callUp.call_up_status === 'convocado') {
    if (callUp.status === 'confirmado') return 'called_up_confirmed'
    if (callUp.status === 'rechazado')  return 'called_up_rejected'
    return 'called_up_pending'
  }
  // call_up_status === 'pendiente' — convocatoria no publicada aún
  if (callUp.availability_declared) return 'availability_declared'
  return 'pending_availability'
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function CalendarioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { supabase, session } = useClubCtx()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [squads, setSquads]     = useState<Squad[]>([])
  const [events, setEvents]     = useState<ClubEvent[]>([])
  const [callUps, setCallUps]   = useState<CallUp[]>([])
  const [loading, setLoading]   = useState(true)
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [showCreate, setShowCreate] = useState(false)
  // playerId del usuario autenticado en este club (null si es staff)
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)

  const isStaff = !!(clubInfo?.staff)
  const isSuperadmin = false // detectado por el endpoint — no se expone aquí

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data: clubRow } = await supabase
        .from('clubs').select('id').eq('slug', slug).maybeSingle()
      if (!clubRow) { setClubInfo({ ok: false, reason: 'not_found' }); setLoading(false); return }

      const clubId = clubRow.id as string

      const [{ data: info }, { data: squadsData }] = await Promise.all([
        supabase.rpc('get_club_info', { p_club_id: clubId }),
        supabase.from('squads').select('id, name').eq('club_id', clubId).order('name'),
      ])

      setClubInfo((info as ClubInfo | null) ?? { ok: false })
      setSquads((squadsData as Squad[] | null) ?? [])

      // Traer eventos vía la API (respeta RLS + get_visible_events)
      const from = format(startOfMonth(currentMonth), 'yyyy-MM-dd')
      const to   = format(endOfMonth(addMonths(currentMonth, 1)), 'yyyy-MM-dd')

      const evRes = await fetch(
        `/api/club/events?club_id=${clubId}&from=${from}&to=${to}`,
        { headers: { Authorization: `Bearer ${session.access_token}` } },
      )
      if (evRes.ok) {
        const evData = await evRes.json() as { events: ClubEvent[] }
        setEvents(evData.events ?? [])
      }

      // Si es jugador, buscar su player_id en este club
      const { data: myPlayer } = await supabase
        .from('players')
        .select('id')
        .eq('club_id', clubId)
        .eq('user_id', session.user.id)
        .maybeSingle()
      setMyPlayerId(myPlayer ? (myPlayer as { id: string }).id : null)

      // Si es jugador, traer sus call-ups en el rango visible
      if (myPlayer) {
        const { data: cuData } = await supabase
          .from('event_call_ups')
          .select('*')
          .eq('player_id', (myPlayer as { id: string }).id)
        setCallUps((cuData as CallUp[] | null) ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [supabase, session, slug, currentMonth])

  useEffect(() => { void load() }, [load])

  // Agrupar eventos por día
  const grouped = useMemo(() => {
    const map = new Map<string, EventWithCallUp[]>()
    for (const event of events) {
      const day = event.starts_at.slice(0, 10)
      const callUp = callUps.find((cu) => cu.event_id === event.id) ?? null
      const state  = computeState(event, callUp, isStaff, myPlayerId)
      if (!map.has(day)) map.set(day, [])
      map.get(day)!.push({ event, callUp, state })
    }
    // Ordenar por día
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [events, callUps, isStaff, myPlayerId])

  const canCreateAny = isStaff && (
    clubInfo?.staff?.can_create_match_events ||
    clubInfo?.staff?.can_create_training_events ||
    clubInfo?.staff?.can_create_gym_events ||
    clubInfo?.staff?.can_create_travel_events ||
    clubInfo?.staff?.can_create_institutional_events
  )

  function handleCreated(newEvent: ClubEvent) {
    setEvents((prev) => [...prev, newEvent].sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
  }

  function handleCallUpChange(updated: CallUp) {
    setCallUps((prev) => {
      const idx = prev.findIndex((cu) => cu.id === updated.id)
      if (idx === -1) return [...prev, updated]
      return prev.map((cu, i) => i === idx ? updated : cu)
    })
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-[#8f8e8b]" />
      </div>
    )
  }

  if (!clubInfo?.ok) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <AlertCircle className="size-8 text-[#8f8e8b]" />
        <p className="text-[14px] text-[#8f8e8b]">Sin acceso a este club.</p>
      </div>
    )
  }

  const permissions = clubInfo.staff ?? {
    can_create_match_events:         false,
    can_create_training_events:      false,
    can_create_gym_events:           false,
    can_create_travel_events:        false,
    can_create_institutional_events: false,
  }

  return (
    <>
      <ClubPageHeader
        title="Calendario"
        subtitle={format(currentMonth, "MMMM yyyy", { locale: es })}
      />

      <div className="flex flex-col gap-5 px-4 pb-8 md:px-6">
        {/* Controles de navegación + botón crear */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              className="flex size-9 items-center justify-center rounded-full border border-[#edece7] bg-white text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[130px] text-center text-[14px] font-bold text-[#302f2b]">
              {capitalizeFirst(format(currentMonth, "MMMM yyyy", { locale: es }))}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className="flex size-9 items-center justify-center rounded-full border border-[#edece7] bg-white text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {canCreateAny && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold text-white transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Nuevo evento</span>
            </button>
          )}
        </div>

        {/* Agenda */}
        {grouped.length === 0 ? (
          <EmptyState
            message={events.length === 0 ? 'Sin eventos este período.' : 'Sin eventos para mostrar.'}
          />
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([day, items]) => {
              const date = parseISO(day)
              const isInPast = isPast(date) && !isToday(date)
              return (
                <section key={day}>
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="text-[13px] font-black uppercase tracking-widest"
                      style={{ color: isInPast ? '#b0af9f' : '#302f2b' }}
                    >
                      {capitalizeFirst(dayLabel(date))}
                    </span>
                    <span
                      className="flex size-5 items-center justify-center rounded-full text-[10px] font-bold"
                      style={{
                        background: isToday(date) ? '#2a6b4a' : '#f0efea',
                        color: isToday(date) ? '#fff' : '#8f8e8b',
                      }}
                    >
                      {items.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {items.map(({ event, callUp, state }) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        callUp={callUp}
                        state={state}
                        isStaff={isStaff}
                        playerId={myPlayerId ?? undefined}
                        token={session.access_token}
                        onCallUpChange={handleCallUpChange}
                      />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>

      {showCreate && clubInfo.club && (
        <CreateEventModal
          clubId={clubInfo.club.id}
          squads={squads}
          permissions={{
            can_create_match_events:         permissions.can_create_match_events ?? false,
            can_create_training_events:      permissions.can_create_training_events ?? false,
            can_create_gym_events:           permissions.can_create_gym_events ?? false,
            can_create_travel_events:        permissions.can_create_travel_events ?? false,
            can_create_institutional_events: permissions.can_create_institutional_events ?? false,
          }}
          isSuperadmin={isSuperadmin}
          token={session.access_token}
          onClose={() => setShowCreate(false)}
          onCreate={handleCreated}
        />
      )}
    </>
  )
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#edece7] bg-white px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <CalendarDays className="size-7 text-[#2a6b4a]" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[15px] font-bold text-[#302f2b]">{message}</p>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          Los eventos del club van a aparecer acá.
        </p>
      </div>
    </div>
  )
}
