'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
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
import { CreateEventModal } from '@/components/club/create-event-modal'
import type { ClubEvent, CallUp, EventCardState, EventType } from '@/lib/club/calendar-types'

// ── Tipos locales ────────────────────────────────────────────────────────────

type StaffPerms = {
  role: string
  can_view_medical:                boolean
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

  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null)
  const [squads, setSquads]     = useState<Squad[]>([])
  const [events, setEvents]     = useState<ClubEvent[]>([])
  const [callUps, setCallUps]   = useState<CallUp[]>([])
  const [loading, setLoading]   = useState(true)
  const [currentMonth, setCurrentMonth] = useState(() => new Date())
  const [showCreate, setShowCreate] = useState(false)
  const [editingEvent, setEditingEvent] = useState<ClubEvent | null>(null)
  const [deletingEvent, setDeletingEvent] = useState<ClubEvent | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [eventsError, setEventsError] = useState('')
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null)

  const isStaff = !!clubInfo?.staff
  const isSuperadmin = !!clubInfo?.is_superadmin

  const load = useCallback(async () => {
    setLoading(true)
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
        supabase.from('squads').select('id, name').eq('club_id', clubId).order('name'),
        fetch(
          `/api/club/events?club_id=${clubId}&from=${from}&to=${to}`,
          { headers: { Authorization: `Bearer ${session.access_token}` } },
        ),
        supabase
          .from('players').select('id')
          .eq('club_id', clubId).eq('user_id', session.user.id).maybeSingle(),
      ])

      const info = (infoResult.data as ClubInfo | null) ?? { ok: false }
      const squadsData = squadsResult.data as Squad[] | null
      const myPlayer = myPlayerResult.data as { id: string } | null

      setClubInfo(info)
      setSquads(squadsData ?? [])

      if (eventsResult.ok) {
        const evData = await eventsResult.json() as { events: ClubEvent[] }
        setEvents(evData.events ?? [])
      } else {
        const data = await eventsResult.json().catch(() => ({})) as { error?: string }
        setEvents([])
        setEventsError(data.error ?? 'No se pudieron cargar los eventos.')
      }

      const pid = myPlayer?.id ?? null
      setMyPlayerId(pid)

      if (pid && !info.staff) {
        const { data: cuData } = await supabase
          .from('event_call_ups').select('*').eq('player_id', pid)
        setCallUps((cuData as CallUp[] | null) ?? [])
      } else {
        setCallUps([])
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

  const grouped = useMemo(() => {
    const map = new Map<string, EventWithCallUp[]>()
    for (const event of events) {
      const day = event.starts_at.slice(0, 10)
      const callUp = callUps.find((cu) => cu.event_id === event.id) ?? null
      const state  = computeState(event, callUp, isStaff, myPlayerId)
      if (!map.has(day)) map.set(day, [])
      map.get(day)!.push({ event, callUp, state })
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
  }, [events, callUps, isStaff, myPlayerId])

  const perms: StaffPerms | null = clubInfo?.staff ?? null
  const canCreateAny = isSuperadmin || !!(perms && (
    perms.can_create_match_events ||
    perms.can_create_training_events ||
    perms.can_create_gym_events ||
    perms.can_create_travel_events ||
    perms.can_create_institutional_events
  ))

  function handleCreated(newEvent: ClubEvent) {
    // Solo agregar si cae en el mes visible
    if (isSameMonth(parseISO(newEvent.starts_at), currentMonth)) {
      setEvents((prev) => [...prev, newEvent].sort((a, b) => a.starts_at.localeCompare(b.starts_at)))
    }
  }

  function handleUpdated(updatedEvent: ClubEvent) {
    setEvents((prev) => {
      const inVisibleMonth = isSameMonth(parseISO(updatedEvent.starts_at), currentMonth)
      const withoutEvent = prev.filter((event) => event.id !== updatedEvent.id)
      if (!inVisibleMonth) return withoutEvent
      return [...withoutEvent, updatedEvent].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    })
  }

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

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading && !clubInfo) {
    return (
      <>
        <ClubPageHeader title="Calendario" />
        <CalendarPageLoader />
      </>
    )
  }

  if (!clubInfo?.ok) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <AlertCircle className="size-8 text-[#c1c0bb]" />
        <p className="text-[14px] text-[#8f8e8b]">No tenés acceso al calendario de este club.</p>
      </div>
    )
  }

  const isCurrentMonth = isSameMonth(currentMonth, new Date())

  const createBtn = canCreateAny ? (
    <button
      onClick={() => setShowCreate(true)}
      className="flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-bold text-white transition-[opacity,transform] hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25 sm:px-5"
      style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
    >
      <Plus className="size-4" /> <span className="hidden sm:inline">Nuevo evento</span><span className="sm:hidden">Evento</span>
    </button>
  ) : undefined

  return (
    <>
      <ClubPageHeader title="Calendario" action={createBtn} />

      <div className="flex flex-col gap-5 px-4 py-5 md:px-6">
        {/* Navegación de mes */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              disabled={loading}
              aria-label="Mes anterior"
              className="flex size-9 items-center justify-center rounded-xl border border-[#edece7] bg-white text-[#8f8e8b] transition-[background-color,color,transform] hover:bg-[#fafaf8] active:scale-[0.97] disabled:opacity-50"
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
              className="flex size-9 items-center justify-center rounded-xl border border-[#edece7] bg-white text-[#8f8e8b] transition-[background-color,color,transform] hover:bg-[#fafaf8] active:scale-[0.97] disabled:opacity-50"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              type="button"
              onClick={() => setCurrentMonth(new Date())}
              disabled={loading}
              className="min-h-[36px] rounded-xl border border-[#edece7] bg-white px-3.5 py-2 text-[12px] font-bold text-[#2a6b4a] transition-[background-color,transform] hover:bg-[#f0f9f4] active:scale-[0.98] disabled:opacity-50"
            >
              Hoy
            </button>
          )}
        </div>

        {/* Agenda */}
        {loading ? (
          <CalendarAgendaLoader />
        ) : eventsError ? (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fff7f7] px-5 py-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-[#dc2626]" />
              <div>
                <p className="text-[14px] font-black text-[#302f2b]">No se pudo cargar el calendario</p>
                <p className="mt-1 text-[13px] text-[#8f8e8b]">{eventsError}</p>
                <button
                  type="button"
                  onClick={() => { void load() }}
                  className="mt-3 min-h-[36px] rounded-xl border border-[#fecaca] bg-white px-4 py-2 text-[12px] font-bold text-[#dc2626] transition-[background-color,transform] hover:bg-[#fee2e2] active:scale-[0.98]"
                >
                  Reintentar
                </button>
              </div>
            </div>
          </div>
        ) : grouped.length === 0 ? (
          <EmptyState canCreate={canCreateAny} onCreate={() => setShowCreate(true)} />
        ) : (
          <div className="flex flex-col gap-6">
            {grouped.map(([day, items]) => {
              const date = parseISO(day)
              const past = isPast(date) && !isToday(date)
              const today = isToday(date)
              return (
                <section key={day}>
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
                        color: today ? '#fff' : '#8f8e8b',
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
                        isPast={past}
                        playerId={myPlayerId ?? undefined}
                        token={session.access_token}
                        onCallUpChange={handleCallUpChange}
                        canManage={canManageEvent(event)}
                        onEdit={setEditingEvent}
                        onDelete={(selected) => {
                          setDeleteError('')
                          setDeletingEvent(selected)
                        }}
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
            can_create_match_events:         perms?.can_create_match_events ?? false,
            can_create_training_events:      perms?.can_create_training_events ?? false,
            can_create_gym_events:           perms?.can_create_gym_events ?? false,
            can_create_travel_events:        perms?.can_create_travel_events ?? false,
            can_create_institutional_events: perms?.can_create_institutional_events ?? false,
          }}
          isSuperadmin={isSuperadmin}
          token={session.access_token}
          onClose={() => setShowCreate(false)}
          onCreate={handleCreated}
        />
      )}

      {editingEvent && clubInfo.club && (
        <CreateEventModal
          clubId={clubInfo.club.id}
          squads={squads}
          permissions={{
            can_create_match_events:         perms?.can_create_match_events ?? false,
            can_create_training_events:      perms?.can_create_training_events ?? false,
            can_create_gym_events:           perms?.can_create_gym_events ?? false,
            can_create_travel_events:        perms?.can_create_travel_events ?? false,
            can_create_institutional_events: perms?.can_create_institutional_events ?? false,
          }}
          isSuperadmin={isSuperadmin}
          token={session.access_token}
          event={editingEvent}
          onClose={() => setEditingEvent(null)}
          onUpdate={handleUpdated}
        />
      )}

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

function CalendarPageLoader() {
  return (
    <div className="flex flex-col gap-5 px-4 py-5 md:px-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LoadingBlock className="size-9 rounded-xl bg-[#edece7]" />
          <LoadingBlock className="h-5 w-36 rounded-full bg-[#edece7]" />
          <LoadingBlock className="size-9 rounded-xl bg-[#edece7]" />
        </div>
        <LoadingBlock className="h-9 w-16 rounded-xl bg-[#edece7]" />
      </div>
      <CalendarAgendaLoader />
    </div>
  )
}

function LoadingBlock({ className }: { className: string }) {
  return <div className={`animate-pulse ${className}`} />
}

function CalendarAgendaLoader() {
  return (
    <div className="flex flex-col gap-6" aria-label="Cargando calendario">
      {[0, 1, 2].map((section) => (
        <section key={section}>
          <div className="mb-3 flex items-center gap-2">
            <LoadingBlock className="h-4 w-28 rounded-full bg-[#edece7]" />
            <LoadingBlock className="size-5 rounded-full bg-[#edece7]" />
          </div>
          <div className="flex flex-col gap-3">
            <EventCardLoader variant={section === 0 ? 'match' : 'default'} />
            <EventCardLoader />
          </div>
        </section>
      ))}
    </div>
  )
}

function EventCardLoader({ variant = 'default' }: { variant?: 'default' | 'match' }) {
  if (variant === 'match') {
    return (
      <div className="overflow-hidden rounded-2xl bg-[#0c1e14]">
        <div className="h-1 w-full bg-[#72e0a0]/70" />
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex gap-2">
              <LoadingBlock className="h-6 w-20 rounded-full bg-white/10" />
              <LoadingBlock className="h-6 w-16 rounded-full bg-white/10" />
            </div>
            <LoadingBlock className="h-5 w-12 rounded bg-white/10" />
          </div>
          <div>
            <LoadingBlock className="h-6 w-48 rounded bg-white/10" />
            <LoadingBlock className="mt-2 h-3 w-28 rounded bg-white/10" />
          </div>
          <LoadingBlock className="h-10 w-full rounded-xl bg-white/10" />
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-[#edece7] bg-white p-3.5 sm:p-4">
      <div className="flex items-center gap-3">
        <LoadingBlock className="h-5 w-12 rounded bg-[#edece7]" />
        <LoadingBlock className="h-10 w-1 rounded-full bg-[#d8d7d2]" />
        <LoadingBlock className="size-8 rounded-lg bg-[#edece7]" />
        <div className="min-w-0 flex-1">
          <LoadingBlock className="h-4 w-44 max-w-full rounded bg-[#edece7]" />
          <LoadingBlock className="mt-2 h-3 w-32 rounded bg-[#f0efea]" />
        </div>
      </div>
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
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          {canCreate
            ? 'Creá el primer entrenamiento o partido del plantel.'
            : 'Cuando el cuerpo técnico cargue eventos, los vas a ver acá.'}
        </p>
      </div>
      {canCreate && (
        <button
          onClick={onCreate}
          className="flex min-h-[40px] items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-bold text-white transition-[opacity,transform] hover:opacity-90 active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg, #2a6b4a 0%, #1a3829 100%)' }}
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
              <p id="delete-event-description" className="mt-1 text-[13px] leading-5 text-[#8f8e8b]">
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
            className="flex size-8 shrink-0 items-center justify-center rounded-xl text-[#8f8e8b] transition-[background-color,transform] hover:bg-[#f0efea] active:scale-[0.97] disabled:opacity-50"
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
            className="min-h-[44px] flex-1 rounded-xl border border-[#edece7] py-2.5 text-[14px] font-semibold text-[#302f2b] transition-[background-color,transform] hover:bg-[#fafaf8] active:scale-[0.98] disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#dc2626] py-2.5 text-[14px] font-bold text-white transition-[opacity,transform] active:scale-[0.98] disabled:opacity-60"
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
