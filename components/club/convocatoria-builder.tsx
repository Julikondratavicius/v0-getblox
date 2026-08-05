'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconX as X, IconLoader2 as Loader2, IconCheck as Check, IconAlertCircle as AlertCircle, IconSearch as Search, IconPlus as Plus, IconSend as Send, IconUsers as Users, IconArrowUpRight as ArrowUpRight } from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { Avatar, avatarInitials } from '@/components/shared/avatar'
import {
  AVAILABILITY_REASON_LABEL,
  type AvailabilityCondition,
  type AvailabilityReason,
  type ClubEvent,
} from '@/lib/club/calendar-types'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type Decision = 'convocado' | 'no_convocado'

interface CallUpRow {
  id:        string
  player_id: string
  availability_declared: string | null
  availability_note:      string | null
  availability_condition: AvailabilityCondition | null
  availability_reason:    AvailabilityReason | null
  call_up_status: 'pendiente' | 'convocado' | 'no_convocado'
  players: {
    id: string
    full_name: string
    jersey_number: number | null
    playing_position: string | null
    player_status: string | null
    current_squad_id: string | null
    client: { avatar_url: string | null } | null
  } | null
}

interface RosterRow {
  player_id: string
  full_name: string
  jersey_number: number | null
  playing_position: string | null
  player_status: string
  current_squad_id: string
  current_squad_name: string
  avatar_url: string | null
}

interface BuilderPlayer {
  player_id: string
  full_name: string
  jersey_number: number | null
  playing_position: string | null
  player_status: string | null
  availability_declared: string | null
  availability_note:      string | null
  availability_condition: AvailabilityCondition | null
  availability_reason:    AvailabilityReason | null
  squad_name: string | null
  is_other_squad: boolean
  avatar_url: string | null
  decision: Decision
}

type FilterKey = 'todos' | 'disponibles' | 'duda' | 'no' | 'sin_responder' | 'bajas'

const DISPONIBLE_VALUES = ['disponible', 'disponible_restriccion']
const BAJA_STATUSES     = ['lesionado', 'recuperacion', 'suspendido']

// Desglose de respuestas (cada card filtra al tocarse).
const RESPONSE_STATS: { key: FilterKey; label: string; bg: string; fg: string }[] = [
  { key: 'disponibles',   label: 'Sí',        bg: '#f0f9f4', fg: '#166534' },
  { key: 'duda',          label: 'Duda',      bg: '#fef9ec', fg: '#92400e' },
  { key: 'no',            label: 'No',        bg: '#fdf0f0', fg: '#991b1b' },
  { key: 'sin_responder', label: 'Sin resp.', bg: '#f4f4f2', fg: '#6b7280' },
]

/** Bucket de respuesta de disponibilidad de un jugador. */
function responseBucket(availability: string | null): 'disponibles' | 'duda' | 'no' | 'sin_responder' {
  const a = availability ?? ''
  if (!a) return 'sin_responder'
  if (DISPONIBLE_VALUES.includes(a)) return 'disponibles'
  if (a === 'duda') return 'duda'
  return 'no'
}

interface ConvocatoriaBuilderProps {
  event:     ClubEvent
  clubId:    string
  slug:      string
  clubName:  string
  onClose:   () => void
  onSaved?:  (eventId: string, convocados: number) => void
  // 'convocatoria' (default): el coach arma quién entra (partido).
  // 'respuestas': solo lectura del desglose de disponibilidad (entrenamiento).
  mode?:     'convocatoria' | 'respuestas'
}

// ── Componente ─────────────────────────────────────────────────────────────────

export function ConvocatoriaBuilder({
  event, clubId, slug, clubName, onClose, onSaved, mode = 'convocatoria',
}: ConvocatoriaBuilderProps) {
  const { supabase, session } = useClubCtx()
  const token = session.access_token
  const readOnly = mode === 'respuestas'

  const [loading, setLoading]   = useState(true)
  const [players, setPlayers]   = useState<BuilderPlayer[]>([])
  const [roster, setRoster]     = useState<RosterRow[]>([])
  const [error, setError]       = useState('')
  const [saving, setSaving]     = useState(false)
  const [savedCount, setSavedCount] = useState<number | null>(null)
  const [showAdd, setShowAdd]   = useState(false)
  const [addQuery, setAddQuery] = useState('')
  const [search, setSearch]     = useState('')
  const [filter, setFilter]     = useState<FilterKey>('todos')

  // ── Carga inicial: abre la ventana si hace falta y trae las call-ups ──────────
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const fetchCallUps = async () => {
        const res = await fetch(`/api/club/callup?event_id=${event.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await res.json() as { call_ups?: CallUpRow[]; error?: string }
        if (!res.ok) throw new Error(data.error ?? 'No se pudo cargar la convocatoria.')
        return data.call_ups ?? []
      }

      let callUps = await fetchCallUps()

      // Si todavía no hay filas, abrir la ventana crea una por cada jugador del squad.
      if (callUps.length === 0 && event.squad_id) {
        await fetch('/api/club/callup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ event_id: event.id }),
        })
        callUps = await fetchCallUps()
      }

      const mapped: BuilderPlayer[] = callUps.map((cu) => ({
        player_id:             cu.player_id,
        full_name:             cu.players?.full_name ?? 'Jugador',
        jersey_number:         cu.players?.jersey_number ?? null,
        playing_position:      cu.players?.playing_position ?? null,
        player_status:         cu.players?.player_status ?? null,
        availability_declared: cu.availability_declared,
        availability_note:      cu.availability_note ?? null,
        availability_condition: cu.availability_condition ?? null,
        availability_reason:    cu.availability_reason ?? null,
        squad_name:            null,
        // Solo tiene sentido marcar "otra categoría" cuando el evento está atado a
        // un squad. Si es para todo el club (squad_id null), nadie es de otra cat.
        is_other_squad:        event.squad_id != null && cu.players?.current_squad_id !== event.squad_id,
        avatar_url:            cu.players?.client?.avatar_url ?? null,
        decision:              cu.call_up_status === 'convocado' ? 'convocado' : 'no_convocado',
      }))

      setPlayers(mapped)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sin conexión. Probá de nuevo.')
    } finally {
      setLoading(false)
    }
  }, [event.id, event.squad_id, token])

  useEffect(() => { void load() }, [load])

  // Roster completo del club (para sumar jugadores de otras categorías).
  useEffect(() => {
    let active = true
    void (async () => {
      const { data } = await supabase.rpc('get_club_roster', { p_club_id: clubId })
      if (active && Array.isArray(data)) setRoster(data as RosterRow[])
    })()
    return () => { active = false }
  }, [supabase, clubId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  // ── Acciones ──────────────────────────────────────────────────────────────────

  function toggle(playerId: string) {
    setPlayers((prev) => prev.map((p) =>
      p.player_id === playerId
        ? { ...p, decision: p.decision === 'convocado' ? 'no_convocado' : 'convocado' }
        : p,
    ))
  }

  function convocarDisponibles() {
    setPlayers((prev) => prev.map((p) =>
      DISPONIBLE_VALUES.includes(p.availability_declared ?? '') ? { ...p, decision: 'convocado' } : p,
    ))
  }

  function limpiar() {
    setPlayers((prev) => prev.map((p) => ({ ...p, decision: 'no_convocado' })))
  }

  function addFromRoster(r: RosterRow) {
    setPlayers((prev) => {
      if (prev.some((p) => p.player_id === r.player_id)) return prev
      return [...prev, {
        player_id:             r.player_id,
        full_name:             r.full_name,
        jersey_number:         r.jersey_number,
        playing_position:      r.playing_position,
        player_status:         r.player_status,
        availability_declared: null,
        availability_note:      null,
        availability_condition: null,
        availability_reason:    null,
        squad_name:            r.current_squad_name,
        is_other_squad:        event.squad_id != null,
        avatar_url:            r.avatar_url ?? null,
        decision:              'convocado',
      }]
    })
    setShowAdd(false)
    setAddQuery('')
  }

  const convocados = useMemo(
    () => players.filter((p) => p.decision === 'convocado'),
    [players],
  )

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = {
      todos: players.length, disponibles: 0, duda: 0, no: 0, sin_responder: 0, bajas: 0,
    }
    for (const p of players) {
      c[responseBucket(p.availability_declared)]++
      if (BAJA_STATUSES.includes(p.player_status ?? '')) c.bajas++
    }
    return c
  }, [players])

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (a.decision !== b.decision) return a.decision === 'convocado' ? -1 : 1
      const ja = a.jersey_number ?? 999
      const jb = b.jersey_number ?? 999
      if (ja !== jb) return ja - jb
      return a.full_name.localeCompare(b.full_name)
    })
  }, [players])

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sortedPlayers.filter((p) => {
      if (q) {
        const matchName = p.full_name.toLowerCase().includes(q)
        const matchNum  = p.jersey_number != null && String(p.jersey_number).includes(q)
        if (!matchName && !matchNum) return false
      }
      if (filter === 'bajas') return BAJA_STATUSES.includes(p.player_status ?? '')
      if (filter === 'todos') return true
      return responseBucket(p.availability_declared) === filter
    })
  }, [sortedPlayers, search, filter])

  const addCandidates = useMemo(() => {
    const present = new Set(players.map((p) => p.player_id))
    const q = addQuery.trim().toLowerCase()
    return roster
      .filter((r) => !present.has(r.player_id))
      .filter((r) => !q || r.full_name.toLowerCase().includes(q))
      .slice(0, 30)
  }, [roster, players, addQuery])

  async function save() {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/club/callup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          event_id:  event.id,
          decisions: players.map((p) => ({ player_id: p.player_id, call_up_status: p.decision })),
        }),
      })
      const data = await res.json() as { ok?: boolean; convocados?: number; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'No se pudo guardar. Probá de nuevo.')
        return
      }
      const count = data.convocados ?? convocados.length
      setSavedCount(count)
      onSaved?.(event.id, count)
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  function buildWhatsappText(): string {
    const date = format(
      new Date(event.starts_at),
      event.time_tbd ? "EEEE d 'de' MMMM · 'Horario a definir'" : "EEEE d 'de' MMMM · HH:mm 'hs'",
      { locale: es },
    )
    const dateCap = date.charAt(0).toUpperCase() + date.slice(1)
    // El link va a la app del JUGADOR (dominio principal), no al panel del staff.
    // El staff está en club.getblox.io → derivamos getblox.io quitando el prefijo "club.".
    const host = window.location.host
    const playerOrigin = host.startsWith('club.')
      ? `${window.location.protocol}//${host.slice(5)}`
      : window.location.origin
    const link = `${playerOrigin}/e/${event.id}`

    const lines: string[] = []
    lines.push(`🏉 *Convocatoria · ${event.title}*`)
    if (event.opponent) lines.push(`🆚 ${event.opponent}${event.is_home === false ? ' (visitante)' : event.is_home ? ' (local)' : ''}`)
    lines.push(`📅 ${dateCap}`)
    if (event.location) lines.push(`📍 ${event.location}`)
    lines.push('')
    lines.push(`*CONVOCADOS (${convocados.length}):*`)
    convocados
      .slice()
      .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999) || a.full_name.localeCompare(b.full_name))
      .forEach((p) => {
        const num = p.jersey_number != null ? `${p.jersey_number}. ` : '• '
        lines.push(`${num}${p.full_name}`)
      })
    lines.push('')
    lines.push(`Confirmá tu asistencia 👉 ${link}`)
    lines.push(`— ${clubName} · vía BLOX`)
    return lines.join('\n')
  }

  function shareWhatsapp() {
    const text = buildWhatsappText()
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const eventDate = format(
    new Date(event.starts_at),
    event.time_tbd ? "EEE d MMM · 'Horario a definir'" : "EEE d MMM · HH:mm",
    { locale: es },
  )

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
      onClick={(e) => { if (e.target === e.currentTarget && !saving) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Armar convocatoria"
        className="flex h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white sm:h-[640px] sm:max-h-[88vh] sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E7EAE6] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-widest text-[#2a6b4a]">{readOnly ? 'Respuestas' : 'Convocatoria'}</p>
            <p className="mt-0.5 truncate text-[17px] font-black text-[#0C0E0C]">{event.title}</p>
            <p className="mt-0.5 text-[12px] text-[#667069]">
              {event.opponent ? `vs ${event.opponent} · ` : ''}{eventDate}
            </p>
          </div>
          <button
            type="button"
            onClick={() => { if (!saving) onClose() }}
            aria-label="Cerrar"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#667069] transition-[background-color,transform] hover:bg-[#E7EAE6] active:scale-[0.97]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Estado guardado → pantalla de compartir */}
        {savedCount !== null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4] text-[#2a6b4a]">
              <Check className="size-7" strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-[17px] font-black text-[#0C0E0C]">Convocatoria guardada</p>
              <p className="mt-1 text-[13px] text-[#667069]">
                {savedCount} {savedCount === 1 ? 'jugador convocado' : 'jugadores convocados'}. Compartila en el grupo del equipo.
              </p>
            </div>
            <button
              type="button"
              onClick={shareWhatsapp}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#22c55e] px-5 text-[15px] font-bold text-white transition-[background-color,transform] hover:bg-[#1ea950] active:scale-[0.98]"
            >
              <Send className="size-4" /> Compartir por WhatsApp
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-[13px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
            >
              Listo
            </button>
          </div>
        ) : loading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <Loader2 className="size-6 animate-spin text-[#2a6b4a]" />
            <p className="text-[13px] font-semibold text-[#667069]">Cargando plantel…</p>
          </div>
        ) : (
          <>
            {/* Barra fija: búsqueda + filtros + atajos */}
            {players.length > 0 && (
              <div className="border-b border-[#E7EAE6] px-4 py-3">
                {/* Desglose de respuestas — tocá una card para filtrar */}
                <div className="mb-2.5 grid grid-cols-4 gap-1.5">
                  {RESPONSE_STATS.map((s) => {
                    const active = filter === s.key
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setFilter(active ? 'todos' : s.key)}
                        className="flex flex-col items-center gap-0.5 rounded-xl py-2 transition-transform active:scale-[0.97]"
                        style={{ background: s.bg, boxShadow: active ? `inset 0 0 0 2px ${s.fg}` : 'none' }}
                      >
                        <span className="text-[18px] font-black leading-none tabular-nums" style={{ color: s.fg }}>{counts[s.key]}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: s.fg }}>{s.label}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-[#E7EAE6] bg-white px-2.5">
                  <Search className="size-4 shrink-0 text-[#b8b7b2]" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre o número…"
                    className="min-h-[40px] w-full bg-transparent text-[14px] text-[#0C0E0C] outline-none placeholder:text-[#b8b7b2]"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch('')} aria-label="Limpiar búsqueda" className="text-[#b8b7b2]">
                      <X className="size-4" />
                    </button>
                  )}
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFilter('todos')}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${
                      filter === 'todos' ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'bg-[#E7EAE6] text-[#667069] hover:bg-[#D9DED9]'
                    }`}
                  >
                    Todos
                  </button>
                  {counts.bajas > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilter(filter === 'bajas' ? 'todos' : 'bajas')}
                      className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${
                        filter === 'bajas' ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'bg-[#E7EAE6] text-[#667069] hover:bg-[#D9DED9]'
                      }`}
                    >
                      Bajas {counts.bajas}
                    </button>
                  )}
                  {!readOnly && (
                    <div className="ml-auto flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={convocarDisponibles}
                        className="rounded-full bg-[#f0f9f4] px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#e5f6ec]"
                      >
                        Convocar disponibles
                      </button>
                      <button
                        type="button"
                        onClick={limpiar}
                        className="rounded-full px-2.5 py-1.5 text-[12px] font-bold text-[#667069] transition-colors hover:bg-[#E7EAE6]"
                      >
                        Limpiar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lista de jugadores */}
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {error && (
                <p className="mb-3 flex items-center gap-1.5 rounded-lg bg-[#fee2e2] px-3 py-2 text-[12px] text-[#dc2626]">
                  <AlertCircle className="size-3.5 shrink-0" />{error}
                </p>
              )}

              {players.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Users className="size-7 text-[#8A928C]" strokeWidth={1.5} />
                  <p className="text-[13px] text-[#667069]">
                    {readOnly
                      ? 'Todavía no hay jugadores con disponibilidad en esta categoría.'
                      : 'Este evento todavía no tiene jugadores en la categoría. Sumalos abajo.'}
                  </p>
                </div>
              ) : filteredPlayers.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#667069]">
                  Nadie coincide con la búsqueda o el filtro.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {filteredPlayers.map((p) => {
                    const on = p.decision === 'convocado'
                    const stat = RESPONSE_STATS.find((s) => s.key === responseBucket(p.availability_declared))!
                    const inner = (
                      <>
                        <Avatar
                          src={p.avatar_url}
                          alt={p.full_name}
                          className={`size-9 rounded-full text-[12px] font-black tracking-tight ${
                            !readOnly && on ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] ring-2 ring-[#2a6b4a]' : 'bg-[#E7EAE6] text-[#667069]'
                          }`}
                        >
                          {avatarInitials(p.full_name)}
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-[14px] font-bold text-[#0C0E0C]">
                            {p.full_name}
                            {p.is_other_squad && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#ede9fe] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#5b21b6]">
                                <ArrowUpRight className="size-2.5" />{p.squad_name ?? 'Otra cat.'}
                              </span>
                            )}
                            {/* Viene tocado: es lo primero que el coach necesita ver. */}
                            {p.availability_condition && p.availability_condition !== 'pleno' && (
                              <span className="inline-flex shrink-0 items-center rounded-full bg-[#FFF4DE] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#B76A00]">
                                {p.availability_condition === 'molestia' ? 'Molestia' : 'Volviendo'}
                              </span>
                            )}
                          </p>
                          {(p.playing_position || p.availability_reason) && (
                            <p className="mt-0.5 truncate text-[11px] text-[#667069]">
                              {[
                                p.playing_position,
                                p.availability_reason ? AVAILABILITY_REASON_LABEL[p.availability_reason] : null,
                              ].filter(Boolean).join(' · ')}
                            </p>
                          )}
                          {p.availability_note && (
                            <p className="mt-0.5 truncate text-[11px] italic text-[#8A928C]" title={p.availability_note}>
                              “{p.availability_note}”
                            </p>
                          )}
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black"
                          style={{ background: stat.bg, color: stat.fg }}
                        >
                          {stat.label}
                        </span>
                        {!readOnly && (
                          <span
                            className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                              on ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'border-[#d6d5d0] bg-white'
                            }`}
                          >
                            {on && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                        )}
                      </>
                    )
                    return (
                      <li key={p.player_id}>
                        {readOnly ? (
                          <div className="flex w-full items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white px-3 py-2.5">
                            {inner}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggle(p.player_id)}
                            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,transform] active:scale-[0.99] ${
                              on ? 'border-[#2a6b4a]/30 bg-[#f0f9f4]' : 'border-[#E7EAE6] bg-white'
                            }`}
                          >
                            {inner}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}

              {/* Sumar jugador de otra categoría */}
              {!readOnly && (
              <div className="mt-3">
                {showAdd ? (
                  <div className="rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-2.5">
                    <div className="flex items-center gap-2 rounded-lg border border-[#E7EAE6] bg-white px-2.5">
                      <Search className="size-4 shrink-0 text-[#b8b7b2]" />
                      <input
                        autoFocus
                        value={addQuery}
                        onChange={(e) => setAddQuery(e.target.value)}
                        placeholder="Buscar jugador de otra categoría…"
                        className="min-h-[40px] w-full bg-transparent text-[14px] text-[#0C0E0C] outline-none placeholder:text-[#b8b7b2]"
                      />
                      <button type="button" onClick={() => { setShowAdd(false); setAddQuery('') }} aria-label="Cancelar" className="text-[#b8b7b2]">
                        <X className="size-4" />
                      </button>
                    </div>
                    {addCandidates.length > 0 && (
                      <ul className="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto">
                        {addCandidates.map((r) => (
                          <li key={r.player_id}>
                            <button
                              type="button"
                              onClick={() => addFromRoster(r)}
                              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white"
                            >
                              <Avatar
                                src={r.avatar_url}
                                alt={r.full_name}
                                className="size-7 rounded-full bg-[#E7EAE6] text-[10px] font-black tracking-tight text-[#667069]"
                              >
                                {avatarInitials(r.full_name)}
                              </Avatar>
                              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0C0E0C]">{r.full_name}</span>
                              <span className="shrink-0 text-[11px] text-[#667069]">{r.current_squad_name}</span>
                              <Plus className="size-4 shrink-0 text-[#2a6b4a]" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAdd(true)}
                    className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#d6d5d0] text-[13px] font-bold text-[#2a6b4a] transition-[background-color,transform] hover:bg-[#f0f9f4] active:scale-[0.99]"
                  >
                    <Plus className="size-4" /> Sumar jugador de otra categoría
                  </button>
                )}
              </div>
              )}
            </div>

            {/* Footer */}
            {!readOnly && (
              <div className="border-t border-[#E7EAE6] px-4 py-3">
                <button
                  type="button"
                  onClick={() => void save()}
                  disabled={saving}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
                >
                  {saving
                    ? <Loader2 className="size-4 animate-spin" />
                    : <>Guardar convocatoria · {convocados.length} convocado{convocados.length === 1 ? '' : 's'}</>}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
