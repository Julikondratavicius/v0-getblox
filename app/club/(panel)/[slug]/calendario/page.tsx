'use client'

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  format, isToday, isTomorrow, isPast, isSameMonth, parseISO,
  startOfMonth, endOfMonth, addMonths, subMonths,
} from 'date-fns'
import { es } from 'date-fns/locale'
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Loader2, AlertCircle, Trash2, X } from 'lucide-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { EventCard } from '@/components/club/event-card'
import { MatchGroupCard } from '@/components/club/match-group-card'
import type { ClubEvent, CallUp, EventCardState, EventType } from '@/lib/club/calendar-types'
import { localDateKey } from '@/lib/timezone'

// ── Tipos locales ────────────────────────────────────────────────────────────

type StaffPerms = {
  role: string
  can_edit_roster:                 boolean
  can_create_match_events:         boolean
  can_create_training_events:      boolean
  can_create_gym_events:           boolean
  can_create_travel_events:        boolean
  can_create_institutional_events: boolean
}

type ClubInfo = {
  ok: boolean
  reason?: string
  is_superadmin?: boolean
  club?:  { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?: StaffPerms | null
}

type Squad = {
  id: string
  name: string
  parent_squad_id: string | null
  player_count: number
}

type SquadRpcRow = {
  squad_id: string
  squad_name: string
  parent_squad_id: string | null
  player_count: number | string | null
}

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

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function computeState(
  event: ClubEvent,
  callUp: CallUp | null,
  isStaff: boolean,
  playerId: string | null,
): EventCardState {
  if (isStaff) return 'staff_view'
  if (event.type !== 'partido') return 'staff_view'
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
  if (callUp.availability_declared) return 'availability_declared'
  return 'pending_availability'
}

/**
 * Última carga buena por club+mes. La página es un client component y se
 * desmonta al navegar, así que sin esto cada vuelta al calendario arrancaba de
 * cero con el spinner a pantalla completa, aunque los datos fueran los mismos de
 * hace cinco segundos. Vive en el módulo a propósito: se limpia sola al recargar.
 */
type CalendarSnapshot = {
  clubInfo: ClubInfo
  squads: Squad[]
  events: ClubEvent[]
  callUps: CallUp[]
  myPlayerId: string | null
}
const calendarCache = new Map<string, CalendarSnapshot>()

function cacheKey(slug: string, month: Date) {
  return `${slug}:${month.getFullYear()}-${month.getMonth()}`
}

function normalizeSquads(data: SquadRpcRow[] | null): Squad[] {
  return (data ?? []).map((row) => ({
    id: row.squad_id,
    name: row.squad_name,
    parent_squad_id: row.parent_squad_id,
    player_count: Number(row.player_count ?? 0),
  }))
}

const EVENT_PERMISSION: Record<EventType, keyof StaffPerms | null> = {
  partido:       'can_create_match_events',
  entrenamiento: 'can_create_training_events',
  gimnasio:      'can_create_gym_events',
  fisio:         'can_create_training_events',
  viaje:         'can_create_travel_events',
  institucional: 'can_create_institutional_events',
}

// ── Página ───────────────────────────────────────────────────────────────────

export default function CalendarioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { supabase, session } = useClubCtx()
  const router = useRouter()

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [squads, setSquads]     = useState<Squad[]>([])
  const [events, setEvents]     = useState<ClubEvent[]>([])
  const [callUps, setCallUps]   = useState<CallUp[]>([])
  const [loading, setLoading]   = useState(true)
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [deletingEvent, setDeletingEvent] = useState<ClubEvent | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [eventsError, setEventsError] = useState('')
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)

  const isStaff = !!clubInfo?.staff
  const isSuperadmin = !!clubInfo?.is_superadmin

  const load = useCallback(async () => {
    // Con datos ya en pantalla se revalida en silencio: el spinner completo solo
    // tiene sentido la primera vez. Al volver al calendario desde otra sección se
    // ve lo último que había mientras llega lo nuevo.
    const cached = calendarCache.get(cacheKey(slug, currentMonth))
    if (cached) {
      setClubInfo(cached.clubInfo)
      setSquads(cached.squads)
      setEvents(cached.events)
      setCallUps(cached.callUps)
      setMyPlayerId(cached.myPlayerId)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setEventsError('')
    try {
      // Resolver slug→id vía RPC SECURITY DEFINER (no depende de RLS).
      let clubId: string | null = null
      const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
      if (typeof rpcId === 'string') {
        clubId = rpcId
      } else {
        const { data: clubRow } = await supabase
          .from('clubs').select('id').eq('slug', slug).maybeSingle()
        clubId = (clubRow?.id as string | undefined) ?? null
      }
      if (!clubId) { setClubInfo({ ok: false, reason: 'not_found' }); setLoading(false); return }
      const from = startOfMonth(currentMonth).toISOString()
      const to   = endOfMonth(currentMonth).toISOString()

      const [infoResult, squadsResult, eventsResult, myPlayerResult] = await Promise.all([
        supabase.rpc('get_club_info', { p_club_id: clubId }),
        supabase.rpc('get_club_squads', { p_club_id: clubId }),
        fetch(
          `/api/club/events?club_id=${clubId}&from=${from}&to=${to}`,
          { headers: { Authorization: `Bearer ${session.access_token}` } },
        ),
        supabase
          .from('players').select('id')
          .eq('club_id', clubId).eq('user_id', session.user.id).maybeSingle(),
      ])

      const info = (infoResult.data as ClubInfo | null) ?? { ok: false }
      const squadsData = squadsResult.data as SquadRpcRow[] | null
      const myPlayer = myPlayerResult.data as { id: string } | null

      setClubInfo(info)
      setSquads(normalizeSquads(squadsData))

      let loadedEvents: ClubEvent[] = []
      if (eventsResult.ok) {
        const evData = await eventsResult.json() as { events: ClubEvent[] }
        loadedEvents = evData.events ?? []
        setEvents(loadedEvents)
      } else {
        const data = await eventsResult.json().catch(() => ({})) as { error?: string }
        setEvents([])
        setEventsError(data.error ?? 'No se pudieron cargar los eventos.')
      }

      const pid = myPlayer?.id ?? null
      setMyPlayerId(pid)

      let loadedCallUps: CallUp[] = []
      if (pid && !info.staff) {
        const { data: cuData } = await supabase
          .from('event_call_ups').select('*').eq('player_id', pid)
        loadedCallUps = (cuData as CallUp[] | null) ?? []
      }
      setCallUps(loadedCallUps)

      if (eventsResult.ok) {
        calendarCache.set(cacheKey(slug, currentMonth), {
          clubInfo: info,
          squads: normalizeSquads(squadsData),
          events: loadedEvents,
          callUps: loadedCallUps,
          myPlayerId: pid,
        })
      }
    } catch {
      setEvents([])
      setEventsError('Sin conexión. Probá de nuevo.')
    } finally {
      setLoading(false)
    }
  }, [supabase, session, slug, currentMonth])

  useEffect(() => { void load() }, [load])

  // Breadcrumb: Club › Calendario
  const { setItems } = useBreadcrumb()
  useEffect(() => {
    const clubName = clubInfo?.club?.name
    if (!clubName) return
    setItems([
      { label: clubName, href: `/club/${slug}/plantel` },
      { label: 'Calendario' },
    ])
  }, [clubInfo?.club?.name, slug, setItems])

  /**
   * Dentro de un día, junta las categorías de un mismo partido en una sola
   * entrada. Un partido suelto también arma grupo (de una categoría): así el
   * staff siempre ve la misma card y la convocatoria se arma siempre del mismo
   * lugar, tenga el partido una categoría o cuatro.
   */
  function groupMatches(items: EventWithCallUp[]) {
    const entries: { key: string; isMatch: boolean; items: EventWithCallUp[] }[] = []
    const groupIndex = new Map<string, number>()

    for (const item of items) {
      if (item.event.type !== 'partido') {
        entries.push({ key: item.event.id, isMatch: false, items: [item] })
        continue
      }
      const groupId = item.event.match_group_id ?? item.event.id
      const existing = groupIndex.get(groupId)
      if (existing == null) {
        groupIndex.set(groupId, entries.length)
        entries.push({ key: `match:${groupId}`, isMatch: true, items: [item] })
      } else {
        entries[existing]!.items.push(item)
      }
    }

    return entries
  }

  const squadNameById = useMemo(
    () => Object.fromEntries(squads.map((squad) => [squad.id, squad.name])),
    [squads],
  )

  const grouped = useMemo(() => {
    const map = new Map<string, EventWithCallUp[]>()
    for (const event of events) {
      const day = localDateKey(event.starts_at)
      const callUp = callUps.find((cu) => cu.event_id === event.id) ?? null
      const state  = computeState(event, callUp, isStaff, myPlayerId)
      if (!map.has(day)) map.set(day, [])
      map.get(day)!.push({ event, callUp, state })
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [events, callUps, isStaff, myPlayerId])

  const isCurrentMonth = isSameMonth(currentMonth, new Date())
  const focusDayKey = useMemo(() => {
    if (!isCurrentMonth || events.length === 0) return null
    const now = Date.now()
    const nextEvent = events.find((event) => new Date(event.ends_at ?? event.starts_at).getTime() >= now)
    return localDateKey((nextEvent ?? events[events.length - 1]!).starts_at)
  }, [events, isCurrentMonth])
  const focusRef = useRef<HTMLElement | null>(null)
  const scrolledMonthRef = useRef<string | null>(null)
  const monthId = `${currentMonth.getFullYear()}-${currentMonth.getMonth()}`

  useEffect(() => {
    if (loading || !focusDayKey || scrolledMonthRef.current === monthId) return
    const frame = requestAnimationFrame(() => {
      focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      scrolledMonthRef.current = monthId
    })
    return () => cancelAnimationFrame(frame)
  }, [focusDayKey, loading, monthId])

  const perms: StaffPerms | null = clubInfo?.staff ?? null
  // Solo se crean entrenamientos y partidos. Los permisos de viaje/institucional
  // ya no habilitan nada nuevo, pero siguen mandando para editar y borrar los
  // eventos de esos tipos que ya estén cargados (ver canManageEvent).
  const canCreateAny = isSuperadmin || !!(perms && (
    perms.can_create_match_events ||
    perms.can_create_training_events ||
    perms.can_create_gym_events
  ))

  function canManageEvent(event: ClubEvent) {
    if (isSuperadmin) return true
    const permission = EVENT_PERMISSION[event.type]
    return !!(permission && perms?.[permission])
  }

  async function confirmDelete() {
    if (!deletingEvent || deleteLoading) return
    const eventToDelete = deletingEvent
    setDeleteLoading(true)
    setDeleteError('')
    try {
      const res = await fetch(`/api/club/events?event_id=${eventToDelete.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json().catch(() => ({})) as { error?: string }
      if (!res.ok) {
        setDeleteError(data.error ?? 'No se pudo eliminar el evento')
        return
      }
      setEvents((prev) => prev.filter((event) => event.id !== eventToDelete.id))
      setDeletingEvent(null)
    } catch {
      setDeleteError('Sin conexión. Probá de nuevo.')
    } finally {
      setDeleteLoading(false)
    }
  }

  function handleCallUpChange(updated: CallUp) {
    setCallUps((prev) => {
      const idx = prev.findIndex((cu) => cu.id === updated.id)
      if (idx === -1) return [...prev, updated]
      return prev.map((cu, i) => i === idx ? updated : cu)
    })
  }

  function handleConvocatoriaSaved(eventId: string, convocados: number) {
    setEvents((prev) => prev.map((e) => {
      if (e.id !== eventId) return e
      const confirmados = e.call_up_summary?.confirmados ?? 0
      return {
        ...e,
        call_up_summary: {
          convocados,
          confirmados,
          sin_responder: Math.max(0, convocados - confirmados),
        },
      }
    }))
  }

  // ── Render ────────────────────────────────────────────────────────────────

  function goToday() {
    if (!isCurrentMonth) {
      scrolledMonthRef.current = null
      setCurrentMonth(new Date())
      return
    }
    if (focusRef.current) {
      focusRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (loading && !clubInfo) {
    return (
      <>
        <ClubPageHeader title="Calendario" />
        <CalendarLoadingState />
      </>
    )
  }

  if (!clubInfo?.ok) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <AlertCircle className="size-8 text-[#8a8985]" />
        <p className="text-[14px] text-[#726f6b]">No tenés acceso al calendario de este club.</p>
      </div>
    )
  }

  const createBtn = canCreateAny ? (
    <Link
      href={`/club/${slug}/calendario/nuevo`}
      className="flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-4 py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25 sm:px-5"
    >
      <Plus className="size-4" /> <span className="hidden sm:inline">Nuevo evento</span><span className="sm:hidden">Evento</span>
    </Link>
  ) : undefined

  return (
    <>
      <ClubPageHeader title="Calendario" action={createBtn} stickyOnMobile />

      <div className="flex flex-col gap-5 px-4 py-5 md:px-6">
        {/* Navegación de mes */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              disabled={loading}
              aria-label="Mes anterior"
              className="flex size-9 items-center justify-center rounded-lg border border-[#edece7] bg-white text-[#726f6b] transition-[background-color,color,transform] hover:bg-[#fafaf8] active:scale-[0.97] disabled:opacity-50"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[140px] text-center text-[15px] font-black text-[#302f2b]">
              {cap(format(currentMonth, 'MMMM yyyy', { locale: es }))}
            </span>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              disabled={loading}
              aria-label="Mes siguiente"
              className="flex size-9 items-center justify-center rounded-lg border border-[#edece7] bg-white text-[#726f6b] transition-[background-color,color,transform] hover:bg-[#fafaf8] active:scale-[0.97] disabled:opacity-50"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={goToday}
            disabled={loading}
            className="min-h-[36px] rounded-lg border border-[#edece7] bg-white px-3.5 py-2 text-[12px] font-bold text-[#2a6b4a] transition-[background-color,transform] hover:bg-[#f0f9f4] active:scale-[0.98] disabled:opacity-50"
          >
            Hoy
          </button>
        </div>

        {/* Agenda */}
        {loading ? (
          <CalendarLoadingState compact />
        ) : eventsError ? (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fff7f7] px-5 py-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#dc2626]" />
              <div>
                <p className="text-[14px] font-black text-[#302f2b]">No se pudo cargar el calendario</p>
                <p className="mt-1 text-[13px] text-[#726f6b]">{eventsError}</p>
                <button
                  type="button"
                  onClick={() => { void load() }}
                  className="mt-3 min-h-[36px] rounded-lg border border-[#fecaca] bg-white px-4 py-2 text-[12px] font-bold text-[#dc2626] transition-[background-color,transform] hover:bg-[#fee2e2] active:scale-[0.98]"
                >
                  Reintentar
                </button>
              </div>
            </div>
          </div>
        ) : grouped.length === 0 ? (
          <EmptyState canCreate={canCreateAny} onCreate={() => router.push(`/club/${slug}/calendario/nuevo`)} />
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([day, items]) => {
              const date = parseISO(day)
              const past = isPast(date) && !isToday(date)
              const today = isToday(date)
              return (
                <section key={day} ref={day === focusDayKey ? focusRef : undefined} className="scroll-mt-28">
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="text-[12px] font-black uppercase tracking-widest"
                      style={{ color: past ? '#b0af9f' : today ? '#2a6b4a' : '#302f2b' }}
                    >
                      {cap(dayLabel(date))}
                    </span>
                    <span
                      className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                      style={{
                        background: today ? '#2a6b4a' : '#f0efea',
                        color: today ? '#fff' : '#726f6b',
                      }}
                    >
                      {items.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {groupMatches(items).map((entry) => {
                      // El staff ve el partido como una card con una fila por
                      // categoría. El jugador sigue viendo su card de siempre,
                      // que es donde responde y confirma.
                      if (entry.isMatch && isStaff) {
                        return (
                          <MatchGroupCard
                            key={entry.key}
                            events={entry.items.map((item) => item.event)}
                            squadNames={squadNameById}
                            slug={slug}
                            canManage={entry.items.some((item) => canManageEvent(item.event))}
                            isPast={past}
                            onEdit={(selected) => router.push(`/club/${slug}/calendario/${selected.id}/editar`)}
                            onDelete={(selected) => {
                              setDeleteError('')
                              setDeletingEvent(selected)
                            }}
                          />
                        )
                      }

                      return entry.items.map(({ event, callUp, state }) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          callUp={callUp}
                          state={state}
                          isStaff={isStaff}
                          isPast={past}
                          playerId={myPlayerId ?? undefined}
                          token={session.access_token}
                          onCallUpChange={handleCallUpChange}
                          canManage={canManageEvent(event)}
                          clubId={clubInfo.club?.id}
                          slug={slug}
                          clubName={clubInfo.club?.name}
                          onConvocatoriaSaved={handleConvocatoriaSaved}
                          onEdit={(selected) => router.push(`/club/${slug}/calendario/${selected.id}/editar`)}
                          onDelete={(selected) => {
                            setDeleteError('')
                            setDeletingEvent(selected)
                          }}
                        />
                      ))
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </div>

      {deletingEvent && (
        <DeleteEventDialog
          event={deletingEvent}
          loading={deleteLoading}
          error={deleteError}
          onCancel={() => setDeletingEvent(null)}
          onConfirm={() => { void confirmDelete() }}
        />
      )}
    </>
  )
}

function CalendarLoadingState({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 px-4 text-center ${compact ? 'min-h-[260px]' : 'min-h-[50vh] py-8'}`}>
      <Loader2 className="size-6 animate-spin text-[#2a6b4a]" />
      <p className="text-[13px] font-semibold text-[#726f6b]">Cargando calendario...</p>
    </div>
  )
}

function EmptyState({ canCreate, onCreate }: { canCreate: boolean; onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[#e5e4df] bg-white px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
        <CalendarDays className="size-7 text-[#2a6b4a]" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-[15px] font-black text-[#302f2b]">Sin eventos este mes</p>
        <p className="mt-1 text-[13px] text-[#726f6b]">
          {canCreate
            ? 'Creá el primer entrenamiento o partido del plantel.'
            : 'Cuando el cuerpo técnico cargue eventos, los vas a ver acá.'}
        </p>
      </div>
      {canCreate && (
        <button
          onClick={onCreate}
          className="flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-5 py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
        >
          <Plus className="size-4" /> Nuevo evento
        </button>
      )}
    </div>
  )
}

function DeleteEventDialog({
  event, loading, error, onCancel, onConfirm,
}: {
  event: ClubEvent
  loading: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loading, onCancel])

  const handleCancel = () => {
    if (!loading) onCancel()
  }

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleCancel() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-event-title"
        aria-describedby="delete-event-description"
        className="w-full rounded-t-3xl bg-white p-5 sm:max-w-md sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fee2e2] text-[#dc2626]">
              <Trash2 className="size-5" />
            </span>
            <div>
              <p id="delete-event-title" className="text-[17px] font-black text-[#302f2b]">Eliminar evento</p>
              <p id="delete-event-description" className="mt-1 text-[13px] leading-5 text-[#726f6b]">
                Vas a eliminar <span className="font-bold text-[#302f2b]">"{event.title}"</span> del calendario del plantel.
              </p>
              <p className="mt-2 text-[12px] leading-5 text-[#dc2626]">
                Esta acción no se puede deshacer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#726f6b] transition-[background-color,transform] hover:bg-[#f0efea] active:scale-[0.97] disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        {error && (
          <p className="mb-3 rounded-xl bg-[#fee2e2] px-4 py-2.5 text-[13px] text-[#dc2626]">{error}</p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="min-h-[44px] flex-1 rounded-lg border border-[#edece7] py-2.5 text-[14px] font-semibold text-[#302f2b] transition-[background-color,transform] hover:bg-[#fafaf8] active:scale-[0.98] disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#dc2626] py-2.5 text-[14px] font-bold text-white transition-[opacity,transform] active:scale-[0.98] disabled:opacity-60"
          >
            {loading
              ? <Loader2 className="size-4 animate-spin" />
              : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}
