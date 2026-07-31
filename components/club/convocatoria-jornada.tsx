'use client'

/**
 * Armar la convocatoria de una jornada: un partido con N categorías.
 *
 * Dos momentos en una pantalla:
 *  - Respuestas: quién dijo que sí, quién viene tocado, quién no contestó.
 *  - Reparto:    el pool de disponibles se distribuye entre las categorías.
 *
 * El reparto se hace por tap, no por drag & drop: en 390px el drag es frágil y
 * lento, y esta pantalla se usa desde el celular al costado de la cancha.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  IconAlertTriangle as AlertTriangle,
  IconArrowUpRight as ArrowUpRight,
  IconCheck as Check,
  IconLink as Link2,
  IconLoader2 as Loader2,
  IconPhoto as Photo,
  IconSearch as Search,
  IconSend as Send,
  IconUsers as Users,
  IconX as X,
} from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { ClubPageHeader } from '@/components/club/club-shell'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { Avatar, avatarInitials } from '@/components/shared/avatar'
import {
  AVAILABILITY_CONDITION_LABEL,
  AVAILABILITY_REASON_LABEL,
  type AvailabilityCondition,
  type AvailabilityReason,
} from '@/lib/club/calendar-types'
import { ConvocatoriaShareCard } from '@/components/club/convocatoria-share-card'
import { downloadBlob, generateCardPng } from '@/lib/athletes/export/generateCard'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type Role = 'titular' | 'suplente'

interface GroupEvent {
  id:        string
  squad_id:  string | null
  title:     string
  starts_at: string
  location:  string | null
  meeting_point: string | null
  opponent:  string | null
  is_home:   boolean | null
  match_group_id: string | null
}

interface ApiCallUp {
  id:        string
  event_id:  string
  player_id: string
  availability_declared:  string | null
  availability_note:      string | null
  availability_condition: AvailabilityCondition | null
  availability_reason:    AvailabilityReason | null
  call_up_status: 'pendiente' | 'convocado' | 'no_convocado'
  role: Role | null
  players: {
    id: string
    full_name: string
    jersey_number: number | null
    playing_position: string | null
    player_status: string | null
    current_squad_id: string | null
    client: { avatar_url: string | null; whatsapp: string | null } | null
  } | null
}

/** Un jugador de la jornada, con su respuesta. Uno por persona, no por evento. */
interface PoolPlayer {
  player_id:        string
  full_name:        string
  jersey_number:    number | null
  playing_position: string | null
  player_status:    string | null
  current_squad_id: string | null
  avatar_url:       string | null
  whatsapp:         string | null
  availability_declared:  string | null
  availability_note:      string | null
  availability_condition: AvailabilityCondition | null
  availability_reason:    AvailabilityReason | null
}

type Assignment = { event_id: string; role: Role }

type Tab = 'respuestas' | 'reparto' | 'compartir'
type FilterKey = 'todos' | 'si' | 'duda' | 'no' | 'sin_responder'

const SI_VALUES   = ['disponible', 'disponible_restriccion']
const BAJA_STATUS = ['lesionado', 'recuperacion', 'suspendido']

const RESPONSE_STATS: { key: Exclude<FilterKey, 'todos'>; label: string; bg: string; fg: string }[] = [
  { key: 'si',            label: 'Sí',        bg: '#f0f9f4', fg: '#166534' },
  { key: 'duda',          label: 'Duda',      bg: '#fef9ec', fg: '#92400e' },
  { key: 'no',            label: 'No',        bg: '#fdf0f0', fg: '#991b1b' },
  { key: 'sin_responder', label: 'Sin resp.', bg: '#f4f4f2', fg: '#6b7280' },
]

function bucketOf(declared: string | null): Exclude<FilterKey, 'todos'> {
  if (!declared) return 'sin_responder'
  if (SI_VALUES.includes(declared)) return 'si'
  if (declared === 'duda') return 'duda'
  return 'no'
}

function cap(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

// ── Componente ────────────────────────────────────────────────────────────────

export function ConvocatoriaJornada({ slug, eventId }: { slug: string; eventId: string }) {
  const { supabase, session } = useClubCtx()
  const router = useRouter()
  const { setItems } = useBreadcrumb()
  const token = session.access_token

  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')
  const [events, setEvents]     = useState<GroupEvent[]>([])
  const [squadNames, setSquadNames] = useState<Record<string, string>>({})
  const [pool, setPool]         = useState<PoolPlayer[]>([])
  const [existingRows, setExistingRows] = useState<{ event_id: string; player_id: string }[]>([])
  const [assignments, setAssignments]   = useState<Record<string, Assignment>>({})
  const [clubName, setClubName] = useState('')

  const [tab, setTab]       = useState<Tab>('respuestas')
  const [filter, setFilter] = useState<FilterKey>('todos')
  const [search, setSearch] = useState('')
  const [activeEventId, setActiveEventId] = useState<string | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  const [dirty, setDirty]   = useState(false)
  const [generating, setGenerating] = useState<string | null>(null)
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // ── Carga ───────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setError('')
    try {
      const res = await fetch(`/api/club/callup?group_of=${eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json() as {
        events?: GroupEvent[]
        squads?: { id: string; name: string }[]
        call_ups?: ApiCallUp[]
        error?: string
      }
      if (!res.ok) throw new Error(data.error ?? 'No pudimos cargar la convocatoria.')

      const groupEvents = data.events ?? []
      setEvents(groupEvents)
      setSquadNames(Object.fromEntries((data.squads ?? []).map((s) => [s.id, s.name])))
      setActiveEventId((cur) => cur ?? groupEvents[0]?.id ?? null)

      const rows = data.call_ups ?? []
      setExistingRows(rows.map((r) => ({ event_id: r.event_id, player_id: r.player_id })))

      // Un jugador puede tener fila en más de un evento del grupo. Su respuesta es
      // una sola: gana la fila donde efectivamente declaró algo.
      const byPlayer = new Map<string, PoolPlayer>()
      for (const row of rows) {
        const p = row.players
        if (!p) continue
        const previous = byPlayer.get(row.player_id)
        const answered = row.availability_declared != null
        if (previous && !answered) continue
        byPlayer.set(row.player_id, {
          player_id:        row.player_id,
          full_name:        p.full_name,
          jersey_number:    p.jersey_number,
          playing_position: p.playing_position,
          player_status:    p.player_status,
          current_squad_id: p.current_squad_id,
          avatar_url:       p.client?.avatar_url ?? null,
          whatsapp:         p.client?.whatsapp ?? null,
          availability_declared:  row.availability_declared,
          availability_note:      row.availability_note,
          availability_condition: row.availability_condition,
          availability_reason:    row.availability_reason,
        })
      }
      setPool(Array.from(byPlayer.values()))

      // Si el estado guardado tiene a alguien convocado en dos categorías, gana la
      // primera: el guardado posterior corrige la inconsistencia.
      const nextAssignments: Record<string, Assignment> = {}
      for (const row of rows) {
        if (row.call_up_status !== 'convocado') continue
        if (nextAssignments[row.player_id]) continue
        nextAssignments[row.player_id] = { event_id: row.event_id, role: row.role ?? 'titular' }
      }
      setAssignments(nextAssignments)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sin conexión. Probá de nuevo.')
    } finally {
      setLoading(false)
    }
  }, [eventId, token])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    let active = true
    void supabase.rpc('get_club_id_by_slug', { p_slug: slug }).then(async ({ data }) => {
      if (typeof data !== 'string') return
      const { data: club } = await supabase.from('clubs').select('name').eq('id', data).maybeSingle()
      if (active && club?.name) setClubName(club.name as string)
    })
    return () => { active = false }
  }, [supabase, slug])

  useEffect(() => {
    setItems([
      { label: clubName || 'Club', href: `/club/${slug}/plantel` },
      { label: 'Calendario', href: `/club/${slug}/calendario` },
      { label: 'Convocatoria' },
    ])
  }, [clubName, setItems, slug])

  // Respuestas en vivo: cuando un jugador contesta desde su app, la fila entra
  // sola. Un canal por evento — son pocos y el filtro por igualdad es confiable.
  useEffect(() => {
    if (events.length === 0) return
    const channels = events.map((event) =>
      supabase
        .channel(`callup-${event.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'event_call_ups', filter: `event_id=eq.${event.id}` },
          () => { if (!dirty) void load() },
        )
        .subscribe(),
    )
    return () => { channels.forEach((channel) => { void supabase.removeChannel(channel) }) }
  }, [events, supabase, load, dirty])

  // ── Derivados ───────────────────────────────────────────────────────────────

  const first = events[0]
  const counts = useMemo(() => {
    const acc = { todos: pool.length, si: 0, duda: 0, no: 0, sin_responder: 0, molestia: 0, bajas: 0 }
    for (const p of pool) {
      acc[bucketOf(p.availability_declared)]++
      if (p.availability_condition && p.availability_condition !== 'pleno') acc.molestia++
      if (BAJA_STATUS.includes(p.player_status ?? '')) acc.bajas++
    }
    return acc
  }, [pool])

  const answered = counts.si + counts.duda + counts.no
  const answeredPct = pool.length > 0 ? Math.round((answered / pool.length) * 100) : 0

  const sortedPool = useMemo(() => (
    [...pool].sort((a, b) => (
      (a.jersey_number ?? 999) - (b.jersey_number ?? 999)
      || a.full_name.localeCompare(b.full_name)
    ))
  ), [pool])

  const visiblePool = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sortedPool.filter((p) => {
      if (q && !p.full_name.toLowerCase().includes(q) && !String(p.jersey_number ?? '').includes(q)) {
        return false
      }
      return filter === 'todos' || bucketOf(p.availability_declared) === filter
    })
  }, [sortedPool, search, filter])

  /** Los que dijeron que sí y todavía no están en ninguna categoría. */
  const bench = useMemo(() => (
    sortedPool.filter((p) => (
      !assignments[p.player_id] && SI_VALUES.includes(p.availability_declared ?? '')
    ))
  ), [sortedPool, assignments])

  const squadLabel = useCallback((event: GroupEvent) => (
    (event.squad_id ? squadNames[event.squad_id] : null) ?? event.title
  ), [squadNames])

  function assignedTo(eventIdToCheck: string, role: Role) {
    return sortedPool.filter((p) => {
      const a = assignments[p.player_id]
      return a?.event_id === eventIdToCheck && a.role === role
    })
  }

  // ── Acciones ────────────────────────────────────────────────────────────────

  function assign(playerId: string, targetEventId: string, role: Role = 'titular') {
    setAssignments((cur) => ({ ...cur, [playerId]: { event_id: targetEventId, role } }))
    setDirty(true)
    setMoving(null)
  }

  function unassign(playerId: string) {
    setAssignments((cur) => {
      const next = { ...cur }
      delete next[playerId]
      return next
    })
    setDirty(true)
    setMoving(null)
  }

  async function save() {
    if (saving || events.length === 0) return
    setSaving(true)
    setError('')
    try {
      // Se manda una decisión por cada fila que ya existe y por cada asignación
      // nueva. Nunca se crean filas de "no convocado" para gente que no tenía
      // nada en ese evento: eso le haría aparecer el partido en su agenda.
      const seen = new Set<string>()
      const payload: {
        event_id: string
        player_id: string
        call_up_status: 'convocado' | 'no_convocado'
        role: Role | null
      }[] = []

      const push = (targetEventId: string, playerId: string) => {
        const key = `${targetEventId}:${playerId}`
        if (seen.has(key)) return
        seen.add(key)
        const a = assignments[playerId]
        const convocado = a?.event_id === targetEventId
        payload.push({
          event_id:       targetEventId,
          player_id:      playerId,
          call_up_status: convocado ? 'convocado' : 'no_convocado',
          role:           convocado ? a.role : null,
        })
      }

      for (const row of existingRows) push(row.event_id, row.player_id)
      for (const [playerId, a] of Object.entries(assignments)) push(a.event_id, playerId)

      const res = await fetch('/api/club/callup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ assignments: payload }),
      })
      const data = await res.json() as { convocados?: number; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'No pudimos guardar la convocatoria.')
        return
      }
      toast.success(`Convocatoria guardada · ${data.convocados ?? 0} convocados`)
      setDirty(false)
      await load()
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function downloadImage(event: GroupEvent) {
    const node = cardRefs.current[event.id]
    if (!node || generating) return
    setGenerating(event.id)
    try {
      const blob = await generateCardPng(node, { width: 1080, height: 1350 })
      const name = `convocatoria-${squadLabel(event)}-${format(new Date(event.starts_at), 'yyyy-MM-dd')}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
      downloadBlob(blob, `${name}.png`)
      toast.success('Imagen descargada')
    } catch (e) {
      console.error('[convocatoria share]', e)
      toast.error('No pudimos generar la imagen')
    } finally {
      setGenerating(null)
    }
  }

  async function copyLink(event: GroupEvent) {
    const url = eventPublicUrl(event.id)
    try {
      await navigator.clipboard.writeText(url)
      toast.success('Link copiado')
    } catch {
      toast.error('No pudimos copiar el link')
    }
  }

  /** Mensaje individual: el jugador recibe su categoría y si es titular o suplente. */
  function shareIndividual(event: GroupEvent, player: PoolPlayer, role: Role) {
    const when = cap(format(new Date(event.starts_at), "EEEE d 'de' MMMM · HH:mm 'hs'", { locale: es }))
    const lines = [
      `Hola ${player.full_name.split(' ')[0]}, estás convocado para ${squadLabel(event)}.`,
      event.opponent ? `vs ${event.opponent}${event.is_home === false ? ' (visitante)' : ' (local)'}` : null,
      when,
      role === 'titular' ? 'Vas de titular.' : 'Vas al banco.',
      event.meeting_point ? `Citación: ${event.meeting_point}` : null,
      event.location ? `Cancha: ${event.location}` : null,
      '',
      `Confirmá acá 👉 ${eventPublicUrl(event.id)}`,
    ].filter(Boolean)

    const phone = (player.whatsapp ?? '').replace(/\D/g, '')
    const base = phone ? `https://wa.me/${phone}` : 'https://wa.me/'
    window.open(`${base}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  }

  function remindPending() {
    const pending = sortedPool.filter((p) => !p.availability_declared)
    if (pending.length === 0) {
      toast.success('Ya respondieron todos.')
      return
    }
    const lines = [
      `Faltan responder la convocatoria${first?.opponent ? ` vs ${first.opponent}` : ''}:`,
      '',
      ...pending.map((p) => `• ${p.full_name}`),
      '',
      'Entrá a Blox y decinos si estás. Gracias 🙌',
    ]
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener')
  }

  function eventPublicUrl(targetEventId: string) {
    if (typeof window === 'undefined') return `/e/${targetEventId}`
    // El staff está en club.getblox.io; el link va a la app del jugador, que vive
    // en el dominio principal.
    const host = window.location.host
    const origin = host.startsWith('club.')
      ? `${window.location.protocol}//${host.slice(5)}`
      : window.location.origin
    return `${origin}/e/${targetEventId}`
  }

  function buildShareText(event: GroupEvent) {
    const titulares = assignedTo(event.id, 'titular')
    const suplentes = assignedTo(event.id, 'suplente')
    const when = cap(format(new Date(event.starts_at), "EEEE d 'de' MMMM · HH:mm 'hs'", { locale: es }))

    const lines: string[] = [`*Convocatoria · ${squadLabel(event)}*`]
    if (event.opponent) {
      lines.push(`vs ${event.opponent}${event.is_home === false ? ' (visitante)' : ' (local)'}`)
    }
    lines.push(when)
    if (event.location) lines.push(`Cancha: ${event.location}`)
    if (event.meeting_point) lines.push(`Citación: ${event.meeting_point}`)
    lines.push('')
    lines.push(`*TITULARES (${titulares.length}):*`)
    titulares.forEach((p, i) => lines.push(`${p.jersey_number ?? i + 1}. ${p.full_name}`))
    if (suplentes.length > 0) {
      lines.push('')
      lines.push(`*SUPLENTES (${suplentes.length}):*`)
      suplentes.forEach((p) => lines.push(`• ${p.full_name}`))
    }
    lines.push('')
    lines.push(`Confirmá tu asistencia 👉 ${eventPublicUrl(event.id)}`)
    lines.push(`— ${clubName || 'El club'} · vía BLOX`)
    return lines.join('\n')
  }

  function shareCategory(event: GroupEvent) {
    window.open(`https://wa.me/?text=${encodeURIComponent(buildShareText(event))}`, '_blank', 'noopener')
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <>
        <ClubPageHeader title="Convocatoria" />
        <div className="flex min-h-[60vh] items-center justify-center gap-2 text-[14px] font-semibold text-[#667069]">
          <Loader2 className="size-5 animate-spin text-[#2a6b4a]" />
          Cargando la jornada…
        </div>
      </>
    )
  }

  if (!first) {
    return (
      <>
        <ClubPageHeader title="Convocatoria" />
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-6 py-16 text-center">
          <AlertTriangle className="size-8 text-[#8A928C]" />
          <p className="text-[15px] font-black text-[#0C0E0C]">No encontramos este partido</p>
          <p className="text-[13px] text-[#667069]">{error || 'Puede que se haya eliminado.'}</p>
        </div>
      </>
    )
  }

  const activeEvent = events.find((e) => e.id === activeEventId) ?? first

  return (
    <>
      <ClubPageHeader
        title="Convocatoria"
        subtitle={`${first.opponent ? `vs ${first.opponent} · ` : ''}${cap(format(new Date(first.starts_at), "EEEE d 'de' MMMM", { locale: es }))}`}
        action={
          <button
            type="button"
            onClick={() => { void save() }}
            disabled={saving || !dirty}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            Guardar
          </button>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-5 md:px-6">
        {error && (
          <div className="rounded-lg border border-[#fecaca] bg-[#fff7f7] px-4 py-3 text-[13px] font-semibold text-[#dc2626]">
            {error}
          </div>
        )}

        {/* Pulso de la jornada */}
        <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
          <div className="grid grid-cols-4 gap-2">
            {RESPONSE_STATS.map((stat) => {
              const active = filter === stat.key
              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => { setTab('respuestas'); setFilter(active ? 'todos' : stat.key) }}
                  className="flex flex-col items-center gap-0.5 rounded-xl py-2.5 transition-transform active:scale-[0.97]"
                  style={{ background: stat.bg, boxShadow: active ? `inset 0 0 0 2px ${stat.fg}` : 'none' }}
                >
                  <span className="text-[20px] font-black leading-none tabular-nums" style={{ color: stat.fg }}>
                    {counts[stat.key]}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: stat.fg }}>
                    {stat.label}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E7EAE6]">
            <div className="h-full rounded-full bg-[#2a6b4a] transition-[width]" style={{ width: `${answeredPct}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-[#667069]">
              {answeredPct}% respondió
              {counts.molestia > 0 && (
                <span className="ml-2 font-bold text-[#B76A00]">· {counts.molestia} con molestia</span>
              )}
            </p>
            {counts.sin_responder > 0 && (
              <button
                type="button"
                onClick={remindPending}
                className="rounded-full bg-[#f0f9f4] px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#e5f6ec]"
              >
                Recordar a los {counts.sin_responder} que faltan
              </button>
            )}
          </div>
        </section>

        {/* Pestañas */}
        <div className="flex gap-1.5">
          {([
            { key: 'respuestas', label: 'Respuestas' },
            { key: 'reparto',    label: `Reparto · ${Object.keys(assignments).length}` },
            { key: 'compartir',  label: 'Compartir' },
          ] as { key: Tab; label: string }[]).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`min-h-10 rounded-lg px-4 text-[13px] font-bold transition-colors ${
                tab === item.key
                  ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                  : 'bg-white text-[#667069] hover:bg-[#f0efea]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'compartir' ? (
          <div className="flex flex-col gap-3">
            {dirty && (
              <div className="rounded-lg border border-[#F7D69A] bg-[#FFF4DE] px-4 py-3 text-[13px] font-semibold text-[#B76A00]">
                Tenés cambios sin guardar. Guardá antes de compartir para que la imagen coincida con
                lo que ven los jugadores.
              </div>
            )}
            {events.map((event) => {
              const titulares = assignedTo(event.id, 'titular')
              const suplentes = assignedTo(event.id, 'suplente')
              const convocados = [...titulares, ...suplentes]
              return (
                <section key={event.id} className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[15px] font-black text-[#0C0E0C]">{squadLabel(event)}</p>
                    <p className="text-[12px] text-[#667069]">
                      {format(new Date(event.starts_at), 'HH:mm')} hs · {convocados.length} convocados
                    </p>
                  </div>

                  {convocados.length === 0 ? (
                    <p className="mt-3 rounded-lg bg-[#FAFBF8] px-3 py-3 text-[12px] text-[#667069]">
                      Todavía no hay nadie convocado en esta categoría.
                    </p>
                  ) : (
                    <>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => { void downloadImage(event) }}
                          disabled={generating === event.id}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
                        >
                          {generating === event.id
                            ? <Loader2 className="size-4 animate-spin" />
                            : <><Photo className="size-4" /> Imagen</>}
                        </button>
                        <button
                          type="button"
                          onClick={() => shareCategory(event)}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#22c55e] px-3 text-[13px] font-bold text-white transition-[background-color,transform] hover:bg-[#1ea950] active:scale-[0.98]"
                        >
                          <Send className="size-4" /> Texto
                        </button>
                        <button
                          type="button"
                          onClick={() => { void copyLink(event) }}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#E7EAE6] px-3 text-[13px] font-bold text-[#667069] transition-colors hover:bg-[#f0efea]"
                        >
                          <Link2 className="size-4" /> Link
                        </button>
                      </div>

                      <details className="mt-3">
                        <summary className="cursor-pointer text-[12px] font-bold text-[#2a6b4a]">
                          Avisar uno por uno ({convocados.length})
                        </summary>
                        <ul className="mt-2 flex flex-col gap-1.5">
                          {titulares.map((p) => (
                            <IndividualRow
                              key={p.player_id}
                              player={p}
                              role="titular"
                              onSend={() => shareIndividual(event, p, 'titular')}
                            />
                          ))}
                          {suplentes.map((p) => (
                            <IndividualRow
                              key={p.player_id}
                              player={p}
                              role="suplente"
                              onSend={() => shareIndividual(event, p, 'suplente')}
                            />
                          ))}
                        </ul>
                      </details>
                    </>
                  )}
                </section>
              )
            })}
          </div>
        ) : tab === 'respuestas' ? (
          <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2 rounded-lg border border-[#E7EAE6] bg-white px-2.5">
              <Search className="size-4 shrink-0 text-[#b8b7b2]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre o número…"
                className="min-h-10 w-full bg-transparent text-[14px] text-[#0C0E0C] outline-none placeholder:text-[#b8b7b2]"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} aria-label="Limpiar búsqueda" className="text-[#b8b7b2]">
                  <X className="size-4" />
                </button>
              )}
            </div>

            {visiblePool.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#667069]">
                {pool.length === 0
                  ? 'Todavía no hay jugadores en esta jornada. Revisá que las categorías tengan plantel.'
                  : 'Nadie coincide con la búsqueda o el filtro.'}
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5">
                {visiblePool.map((p) => (
                  <li key={p.player_id}>
                    <PlayerRow
                      player={p}
                      squadName={p.current_squad_id ? squadNames[p.current_squad_id] : null}
                      assignedLabel={assignments[p.player_id]
                        ? squadLabel(events.find((e) => e.id === assignments[p.player_id]!.event_id) ?? first)
                        : null}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : (
          <>
            {/* Categorías del partido */}
            <div className="flex flex-wrap gap-1.5">
              {events.map((event) => {
                const total = Object.values(assignments).filter((a) => a.event_id === event.id).length
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setActiveEventId(event.id)}
                    className={`min-h-10 rounded-lg px-3 text-[13px] font-bold transition-colors ${
                      activeEvent.id === event.id
                        ? 'bg-[#0c1e14] text-[#72e0a0]'
                        : 'bg-white text-[#667069] hover:bg-[#f0efea]'
                    }`}
                  >
                    {squadLabel(event)} · {format(new Date(event.starts_at), 'HH:mm')} ({total})
                  </button>
                )
              })}
            </div>

            <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-black text-[#0C0E0C]">{squadLabel(activeEvent)}</p>
                  <p className="mt-0.5 text-[12px] text-[#667069]">
                    {cap(format(new Date(activeEvent.starts_at), "EEE d 'de' MMM · HH:mm 'hs'", { locale: es }))}
                    {activeEvent.location ? ` · ${activeEvent.location}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => shareCategory(activeEvent)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#22c55e] px-3 text-[12px] font-bold text-white transition-[background-color,transform] hover:bg-[#1ea950] active:scale-[0.98]"
                >
                  <Send className="size-3.5" /> Compartir
                </button>
              </div>

              {(['titular', 'suplente'] as Role[]).map((role) => {
                const list = assignedTo(activeEvent.id, role)
                return (
                  <div key={role} className="mt-4">
                    <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">
                      {role === 'titular' ? 'Titulares' : 'Suplentes'} · {list.length}
                    </p>
                    {list.length === 0 ? (
                      <p className="mt-2 rounded-lg bg-[#FAFBF8] px-3 py-3 text-[12px] text-[#667069]">
                        {role === 'titular'
                          ? 'Todavía no hay titulares. Tocá un jugador del banco de abajo.'
                          : 'Sin suplentes.'}
                      </p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-1.5">
                        {list.map((p) => (
                          <li key={p.player_id}>
                            <PlayerRow
                              player={p}
                              squadName={p.current_squad_id ? squadNames[p.current_squad_id] : null}
                              isOtherSquad={activeEvent.squad_id != null && p.current_squad_id !== activeEvent.squad_id}
                              onClick={() => setMoving(p.player_id)}
                            />
                            {moving === p.player_id && (
                              <MoveMenu
                                events={events}
                                squadLabel={squadLabel}
                                currentEventId={activeEvent.id}
                                currentRole={role}
                                onAssign={(targetEventId, targetRole) => assign(p.player_id, targetEventId, targetRole)}
                                onRemove={() => unassign(p.player_id)}
                                onClose={() => setMoving(null)}
                              />
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )
              })}

              {/* Banco de disponibles */}
              <div className="mt-5 border-t border-[#E7EAE6] pt-4">
                <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">
                  Disponibles sin asignar · {bench.length}
                </p>
                {bench.length === 0 ? (
                  <p className="mt-2 flex items-center gap-2 rounded-lg bg-[#FAFBF8] px-3 py-3 text-[12px] text-[#667069]">
                    <Users className="size-4 shrink-0" />
                    No queda nadie disponible sin categoría.
                  </p>
                ) : (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {bench.map((p) => (
                      <li key={p.player_id}>
                        <PlayerRow
                          player={p}
                          squadName={p.current_squad_id ? squadNames[p.current_squad_id] : null}
                          isOtherSquad={activeEvent.squad_id != null && p.current_squad_id !== activeEvent.squad_id}
                          action="add"
                          onClick={() => assign(p.player_id, activeEvent.id, 'titular')}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}

        <button
          type="button"
          onClick={() => router.push(`/club/${slug}/calendario`)}
          className="self-start text-[13px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
        >
          Volver al calendario
        </button>
      </div>

      {/*
        Las imágenes se arman fuera de pantalla, a tamaño real. No se puede usar
        display:none — html-to-image necesita que el nodo tenga layout para
        medirlo, así que se saca del viewport con position absolute.
      */}
      <div aria-hidden style={{ position: 'absolute', top: 0, left: -99999, pointerEvents: 'none' }}>
        {events.map((event) => (
          <div key={event.id} ref={(node) => { cardRefs.current[event.id] = node }}>
            <ConvocatoriaShareCard
              data={{
                categoryName: squadLabel(event),
                opponent:     event.opponent,
                isHome:       event.is_home,
                startsAt:     event.starts_at,
                location:     event.location,
                meetingPoint: event.meeting_point,
                clubName:     clubName || 'El club',
                titulares:    assignedTo(event.id, 'titular').map(toShareCardPlayer),
                suplentes:    assignedTo(event.id, 'suplente').map(toShareCardPlayer),
              }}
            />
          </div>
        ))}
      </div>
    </>
  )
}

function toShareCardPlayer(player: PoolPlayer) {
  return { full_name: player.full_name, jersey_number: player.jersey_number }
}

// ── Fila de aviso individual ──────────────────────────────────────────────────

function IndividualRow({
  player,
  role,
  onSend,
}: {
  player: PoolPlayer
  role: Role
  onSend: () => void
}) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white px-3 py-2">
      <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[#0C0E0C]">
        {player.jersey_number != null && (
          <span className="mr-1.5 tabular-nums text-[#8A928C]">{player.jersey_number}</span>
        )}
        {player.full_name}
      </span>
      <span className="shrink-0 text-[11px] font-semibold text-[#667069]">
        {role === 'titular' ? 'Titular' : 'Suplente'}
      </span>
      <button
        type="button"
        onClick={onSend}
        title={player.whatsapp ? `Enviar a ${player.whatsapp}` : 'Sin teléfono cargado: abre WhatsApp para elegir el contacto'}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#22c55e] text-white transition-[background-color,transform] hover:bg-[#1ea950] active:scale-[0.97]"
      >
        <Send className="size-3.5" />
      </button>
    </li>
  )
}

// ── Fila de jugador ───────────────────────────────────────────────────────────

function PlayerRow({
  player,
  squadName,
  isOtherSquad = false,
  assignedLabel = null,
  action,
  onClick,
}: {
  player: PoolPlayer
  squadName: string | null
  isOtherSquad?: boolean
  assignedLabel?: string | null
  action?: 'add'
  onClick?: () => void
}) {
  const bucket = bucketOf(player.availability_declared)
  const stat = RESPONSE_STATS.find((s) => s.key === bucket)!
  const baja = BAJA_STATUS.includes(player.player_status ?? '')

  const content = (
    <>
      <Avatar
        src={player.avatar_url}
        alt={player.full_name}
        className="size-9 shrink-0 rounded-full bg-[#E7EAE6] text-[12px] font-black tracking-tight text-[#667069]"
      >
        {avatarInitials(player.full_name)}
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[14px] font-bold text-[#0C0E0C]">
          {player.jersey_number != null && (
            <span className="tabular-nums text-[#8A928C]">{player.jersey_number}</span>
          )}
          <span className="truncate">{player.full_name}</span>
          {isOtherSquad && squadName && (
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#ede9fe] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#5b21b6]">
              <ArrowUpRight className="size-2.5" />{squadName}
            </span>
          )}
          {baja && (
            <span className="shrink-0 rounded-full bg-[#FDECEC] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#B42318]">
              {player.player_status}
            </span>
          )}
          {player.availability_condition && player.availability_condition !== 'pleno' && (
            <span className="shrink-0 rounded-full bg-[#FFF4DE] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-[#B76A00]">
              {AVAILABILITY_CONDITION_LABEL[player.availability_condition]}
            </span>
          )}
        </p>
        {(player.playing_position || player.availability_reason || assignedLabel) && (
          <p className="mt-0.5 truncate text-[11px] text-[#667069]">
            {[
              player.playing_position,
              player.availability_reason ? AVAILABILITY_REASON_LABEL[player.availability_reason] : null,
              assignedLabel ? `Convocado a ${assignedLabel}` : null,
            ].filter(Boolean).join(' · ')}
          </p>
        )}
        {player.availability_note && (
          <p className="mt-0.5 truncate text-[11px] italic text-[#8A928C]" title={player.availability_note}>
            “{player.availability_note}”
          </p>
        )}
      </div>
      <span
        className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black"
        style={{ background: stat.bg, color: stat.fg }}
      >
        {stat.label}
      </span>
      {action === 'add' && (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-[#2a6b4a] text-[#2a6b4a]">
          +
        </span>
      )}
    </>
  )

  if (!onClick) {
    return (
      <div className="flex w-full items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white px-3 py-2.5">
        {content}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-[#E7EAE6] bg-white px-3 py-2.5 text-left transition-[background-color,border-color,transform] hover:border-[#cfd8cf] active:scale-[0.99]"
    >
      {content}
    </button>
  )
}

// ── Menú de movimiento ────────────────────────────────────────────────────────

function MoveMenu({
  events,
  squadLabel,
  currentEventId,
  currentRole,
  onAssign,
  onRemove,
  onClose,
}: {
  events: GroupEvent[]
  squadLabel: (event: GroupEvent) => string
  currentEventId: string
  currentRole: Role
  onAssign: (eventId: string, role: Role) => void
  onRemove: () => void
  onClose: () => void
}) {
  return (
    <div className="mt-1.5 rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-2.5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">Mover a</p>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="text-[#b8b7b2]">
          <X className="size-3.5" />
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {events.map((event) => (
          (['titular', 'suplente'] as Role[]).map((role) => {
            const isCurrent = event.id === currentEventId && role === currentRole
            if (isCurrent) return null
            return (
              <button
                key={`${event.id}-${role}`}
                type="button"
                onClick={() => onAssign(event.id, role)}
                className="rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-[#2a6b4a] ring-1 ring-[#c8ecd8] transition-colors hover:bg-[#f0f9f4]"
              >
                {squadLabel(event)} · {role === 'titular' ? 'Titular' : 'Suplente'}
              </button>
            )
          })
        ))}
        <button
          type="button"
          onClick={onRemove}
          className="rounded-full px-3 py-1.5 text-[12px] font-bold text-[#991b1b] transition-colors hover:bg-[#fdf0f0]"
        >
          Sacar
        </button>
      </div>
    </div>
  )
}
