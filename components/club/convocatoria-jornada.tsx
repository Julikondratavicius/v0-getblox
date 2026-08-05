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
  IconCopy as Copy,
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
  PARTIDO_GRADIENT,
  type AvailabilityCondition,
  type AvailabilityReason,
} from '@/lib/club/calendar-types'
import { ConvocatoriaShareCard } from '@/components/club/convocatoria-share-card'
import { downloadBlob, generateCardPng } from '@/lib/athletes/export/generateCard'
import { useUnsavedChanges, UnsavedChangesDialog } from '@/components/shared/unsaved-changes'
import { POS_GROUP_LABEL, posGroupRank, positionNumber } from '@/lib/club/positions'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type Role = 'titular' | 'suplente'

interface GroupEvent {
  id:        string
  squad_id:  string | null
  title:     string
  starts_at: string
  time_tbd:  boolean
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
  sort_order: number | null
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

/** Fila del RPC get_club_roster. */
interface RosterRow {
  player_id:        string
  full_name:        string
  jersey_number:    number | null
  playing_position: string | null
  player_status:    string
  current_squad_id: string | null
  avatar_url:       string | null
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
  availability_declared:  string | null
  availability_note:      string | null
  availability_condition: AvailabilityCondition | null
  availability_reason:    AvailabilityReason | null
}

/**
 * `order` es la posición en la lista de convocados, no el número de camiseta. El
 * coach arma un orden (1, 2, 3…) y ese es el que sale en la imagen y en el texto:
 * el 1 es el primero de la lista, tenga la camiseta que tenga.
 */
type Assignment = { event_id: string; role: Role; order: number }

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
  // Orden del club, para que los chips queden siempre en la misma posición.
  const [squadList, setSquadList]   = useState<{ id: string; name: string }[]>([])
  // `pool` son los invitados: de ahí salen los contadores de respuesta.
  // `roster` es el plantel entero: de ahí sale a quién puedo convocar.
  const [pool, setPool]     = useState<PoolPlayer[]>([])
  const [roster, setRoster] = useState<PoolPlayer[]>([])
  const [existingRows, setExistingRows] = useState<{ event_id: string; player_id: string }[]>([])
  const [assignments, setAssignments]   = useState<Record<string, Assignment>>({})
  const [clubName, setClubName] = useState('')

  const [filter, setFilter] = useState<FilterKey>('todos')
  const [activeEventId, setActiveEventId] = useState<string | null>(null)
  const [moving, setMoving] = useState<string | null>(null)
  const [dirty, setDirty]   = useState(false)
  const [benchSearch, setBenchSearch]   = useState('')
  // '' = todas las categorías. Arranca en la que se está armando.
  const [squadFilter, setSquadFilter]   = useState<string>('')
  const [generating, setGenerating] = useState<string | null>(null)
  const [shareOpen, setShareOpen]   = useState(false)
  // Cuántos recibieron el push en este guardado: se lo decimos al coach para que
  // sepa que el aviso ya salió y la imagen es refuerzo, no el canal principal.
  const [notified, setNotified]     = useState(0)
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  // Irse con el reparto a medio armar pierde el trabajo: se pregunta antes.
  const unsaved = useUnsavedChanges(dirty)

  // ── Carga ───────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setError('')
    try {
      const res = await fetch(`/api/club/callup?group_of=${eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json() as {
        club_id?: string
        events?: GroupEvent[]
        squads?: { id: string; name: string }[]
        call_ups?: ApiCallUp[]
        error?: string
      }
      if (!res.ok) throw new Error(data.error ?? 'No pudimos cargar la convocatoria.')

      const groupEvents = data.events ?? []
      setEvents(groupEvents)
      setSquadNames(Object.fromEntries((data.squads ?? []).map((s) => [s.id, s.name])))
      setSquadList(data.squads ?? [])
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
          availability_declared:  row.availability_declared,
          availability_note:      row.availability_note,
          availability_condition: row.availability_condition,
          availability_reason:    row.availability_reason,
        })
      }
      setPool(Array.from(byPlayer.values()))

      /*
        El plantel entero, no solo los invitados. Las filas de convocatoria se
        crean para las categorías que juegan este partido, así que un jugador de
        la Pre no tenía fila y directamente no existía en esta pantalla — ni su
        chip de categoría. Pero subir a alguien de la Pre es justamente uno de los
        motivos por los que existe el armado. Los que no fueron invitados entran
        sin respuesta, que es la verdad: nadie les preguntó.
      */
      if (data.club_id) {
        const { data: rosterRows } = await supabase.rpc('get_club_roster', { p_club_id: data.club_id })
        const roster = (rosterRows ?? []) as RosterRow[]
        setRoster(roster.map((r) => {
          const invited = byPlayer.get(r.player_id)
          if (invited) return invited
          return {
            player_id:        r.player_id,
            full_name:        r.full_name,
            jersey_number:    r.jersey_number,
            playing_position: r.playing_position,
            player_status:    r.player_status,
            current_squad_id: r.current_squad_id,
            avatar_url:       r.avatar_url ?? null,
            availability_declared:  null,
            availability_note:      null,
            availability_condition: null,
            availability_reason:    null,
          }
        }))
      }

      // Si el estado guardado tiene a alguien convocado en dos categorías, gana la
      // primera: el guardado posterior corrige la inconsistencia.
      const nextAssignments: Record<string, Assignment> = {}
      const nextOrder = new Map<string, number>()
      for (const row of rows) {
        if (row.call_up_status !== 'convocado') continue
        if (nextAssignments[row.player_id]) continue
        const role = row.role ?? 'titular'
        const bucket = `${row.event_id}:${role}`
        const fallback = (nextOrder.get(bucket) ?? 0) + 1
        nextOrder.set(bucket, fallback)
        nextAssignments[row.player_id] = {
          event_id: row.event_id,
          role,
          order: row.sort_order ?? fallback,
        }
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

  /** Base del armado: el plantel entero (con el invitado ya enriquecido). */
  const sortedPool = useMemo(() => {
    const base = roster.length > 0 ? roster : pool
    return [...base].sort((a, b) => (
      (a.jersey_number ?? 999) - (b.jersey_number ?? 999)
      || a.full_name.localeCompare(b.full_name)
    ))
  }, [roster, pool])

  /**
   * Todos los que todavía no están en ninguna categoría, no solo los que dijeron
   * que sí. La disponibilidad **informa**, no habilita: el coach convoca a quien
   * quiere y la respuesta es un dato al lado del nombre. Si filtráramos por el sí,
   * un plantel que no contesta dejaría al coach sin poder armar nada.
   *
   * Orden: primero los que están, después las dudas, después los que no
   * respondieron, y último los que dijeron que no.
   */
  const bench = useMemo(() => (
    sortedPool.filter((p) => !assignments[p.player_id])
  ), [sortedPool, assignments])

  const squadLabel = useCallback((event: GroupEvent) => (
    (event.squad_id ? squadNames[event.squad_id] : null) ?? event.title
  ), [squadNames])

  const activeEventForBench = events.find((e) => e.id === activeEventId) ?? events[0] ?? null

  // Al cambiar de categoría el filtro la sigue: armando la Reserva lo primero que
  // querés ver son los de Reserva. Después se cambia a mano si hay que subir a
  // alguien de la Pre.
  useEffect(() => {
    setSquadFilter(activeEventForBench?.squad_id ?? '')
  }, [activeEventForBench?.squad_id])

  /**
   * A quién puedo poner en la categoría que estoy armando. Por defecto solo los
   * de esa categoría —que es el 90% de los casos— con un switch para ver todo el
   * club cuando hay que subir a alguien de la Pre.
   */
  /** Todo menos el filtro de categoría: de acá salen los contadores de los chips. */
  const benchBeforeSquadFilter = useMemo(() => {
    const q = benchSearch.trim().toLowerCase()
    return bench.filter((p) => {
      // Los contadores de arriba filtran esta lista: tocar "Sí" deja para elegir
      // solo a los que dijeron que están.
      if (filter !== 'todos' && bucketOf(p.availability_declared) !== filter) return false
      return !q || p.full_name.toLowerCase().includes(q)
    })
  }, [bench, benchSearch, filter])

  /**
   * Chips de categoría. Se arman con lo que realmente queda para elegir —con el
   * número al lado— así el coach ve de un vistazo dónde hay gente antes de tocar,
   * y no se encuentra con una lista vacía. Una categoría sin nadie no aparece.
   */
  const squadChips = useMemo(() => {
    const byId = new Map<string, number>()
    let withoutSquad = 0
    for (const p of benchBeforeSquadFilter) {
      if (!p.current_squad_id) { withoutSquad++; continue }
      byId.set(p.current_squad_id, (byId.get(p.current_squad_id) ?? 0) + 1)
    }
    const chips = squadList
      .filter((squad) => byId.has(squad.id))
      .map((squad) => ({ id: squad.id, label: squad.name, count: byId.get(squad.id)! }))
    if (withoutSquad > 0) {
      chips.push({ id: '__none__', label: 'Sin categoría', count: withoutSquad })
    }
    return chips
  }, [benchBeforeSquadFilter, squadList])

  const benchForActive = useMemo(() => {
    if (!squadFilter) return benchBeforeSquadFilter
    if (squadFilter === '__none__') {
      return benchBeforeSquadFilter.filter((p) => !p.current_squad_id)
    }
    return benchBeforeSquadFilter.filter((p) => p.current_squad_id === squadFilter)
  }, [benchBeforeSquadFilter, squadFilter])

  /** Primero los forwards, después los tres cuartos, al final el resto. */
  const benchGroups = useMemo(() => {
    const buckets = new Map<number, PoolPlayer[]>()
    for (const p of benchForActive) {
      const rank = posGroupRank(p.playing_position)
      const list = buckets.get(rank)
      if (list) list.push(p)
      else buckets.set(rank, [p])
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a - b)
      .map(([rank, players]) => ({
        label: POS_GROUP_LABEL[rank] ?? 'Sin puesto',
        players: players.sort((a, b) => (
          positionNumber(a.playing_position) - positionNumber(b.playing_position)
          || a.full_name.localeCompare(b.full_name)
        )),
      }))
  }, [benchForActive])

  /** Convocados de una categoría, en el orden en que los puso el coach. */
  function assignedTo(eventIdToCheck: string, role: Role) {
    return sortedPool
      .filter((p) => {
        const a = assignments[p.player_id]
        return a?.event_id === eventIdToCheck && a.role === role
      })
      .sort((a, b) => (assignments[a.player_id]!.order - assignments[b.player_id]!.order))
  }

  // ── Acciones ────────────────────────────────────────────────────────────────

  function assign(playerId: string, targetEventId: string, role: Role = 'titular') {
    setAssignments((cur) => {
      // Entra al final de su bloque: el orden lo define el coach, no la camiseta.
      const last = Object.entries(cur)
        .filter(([id, a]) => id !== playerId && a.event_id === targetEventId && a.role === role)
        .reduce((max, [, a]) => Math.max(max, a.order), 0)
      return { ...cur, [playerId]: { event_id: targetEventId, role, order: last + 1 } }
    })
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
        sort_order: number | null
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
          sort_order:     convocado ? a.order : null,
        })
      }

      for (const row of existingRows) push(row.event_id, row.player_id)
      for (const [playerId, a] of Object.entries(assignments)) push(a.event_id, playerId)

      const res = await fetch('/api/club/callup', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ assignments: payload }),
      })
      const data = await res.json() as { convocados?: number; notified?: number; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'No pudimos guardar la convocatoria.')
        return
      }
      setNotified(data.notified ?? 0)
      setDirty(false)
      await load()
      // Guardar es el momento en que la convocatoria pasa a existir para el
      // plantel. Ahí ofrecemos compartirla, no antes: hasta ese punto la lista
      // todavía se estaba moviendo.
      if ((data.convocados ?? 0) > 0) setShareOpen(true)
      else toast.success('Convocatoria guardada')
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

  /** Todo lo que se comparte sale del portapapeles: el coach lo pega donde quiera. */
  async function copy(text: string, okMessage: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(okMessage)
    } catch {
      toast.error('No pudimos copiar. Probá de nuevo.')
    }
  }


  /**
   * El link de la convocatoria. Es UNO solo para toda la jornada: cada jugador
   * que lo abre cae en el partido de SU categoría, porque el sistema ya sabe a
   * qué plantel pertenece. El coach no tiene que mandar un link por categoría.
   */
  function convocatoriaUrl() {
    const target = first?.id ?? eventId
    if (typeof window === 'undefined') return `/e/${target}`
    // El staff está en club.getblox.io; el link va a la app del jugador, que vive
    // en el dominio principal.
    const host = window.location.host
    const origin = host.startsWith('club.')
      ? `${window.location.protocol}//${host.slice(5)}`
      : window.location.origin
    return `${origin}/e/${target}`
  }

  /** La lista final de una categoría, en texto, para pegar donde sea. */
  function buildListText(event: GroupEvent) {
    const titulares = assignedTo(event.id, 'titular')
    const suplentes = assignedTo(event.id, 'suplente')
    const when = cap(format(
      new Date(event.starts_at),
      event.time_tbd ? "EEEE d 'de' MMMM · 'Horario a definir'" : "EEEE d 'de' MMMM · HH:mm 'hs'",
      { locale: es },
    ))

    const lines: string[] = [`*Convocatoria · ${squadLabel(event)}*`]
    if (event.opponent) {
      lines.push(`vs ${event.opponent}${event.is_home === false ? ' (visitante)' : ' (local)'}`)
    }
    lines.push(when)
    if (event.location) lines.push(`Cancha: ${event.location}`)
    if (event.meeting_point) lines.push(`Citación: ${event.meeting_point}`)
    lines.push('')
    lines.push(`*TITULARES (${titulares.length}):*`)
    titulares.forEach((p, i) => lines.push(`${i + 1}. ${p.full_name}`))
    if (suplentes.length > 0) {
      lines.push('')
      lines.push(`*SUPLENTES (${suplentes.length}):*`)
      suplentes.forEach((p) => lines.push(`• ${p.full_name}`))
    }
    lines.push('')
    lines.push(`Confirmá tu asistencia: ${convocatoriaUrl()}`)
    lines.push(`— ${clubName || 'El club'}`)
    return lines.join('\n')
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
          <div className="flex items-center gap-2">
            {/* El link es chico y está siempre a mano, sin ocupar media pantalla. */}
            <button
              type="button"
              onClick={() => { void copy(convocatoriaUrl(), 'Link copiado') }}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E7EAE6] px-3 text-[13px] font-bold text-[#667069] transition-colors hover:bg-[#f0efea]"
            >
              <Link2 className="size-4" /> Copiar link
            </button>
            <button
              type="button"
              onClick={() => { void save() }}
              disabled={saving || !dirty}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-40"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {dirty ? 'Guardar cambios' : 'Guardado'}
            </button>
          </div>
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
                  onClick={() => setFilter(active ? 'todos' : stat.key)}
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
            {filter !== 'todos' && (
              <button
                type="button"
                onClick={() => setFilter('todos')}
                className="text-[12px] font-bold text-[#2a6b4a] hover:underline"
              >
                Ver todos
              </button>
            )}
          </div>
        </section>

        {/*
          Una sola vista. La pestaña de Respuestas era redundante: los números
          están arriba y la respuesta de cada jugador viaja con su nombre en la
          lista de la derecha, que es donde el coach la necesita para decidir.
        */}
        <p className="text-[15px] font-black text-[#0C0E0C]">Definir equipo</p>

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
                    {squadLabel(event)} · {event.time_tbd ? 'A definir' : format(new Date(event.starts_at), 'HH:mm')} ({total})
                  </button>
                )
              })}
            </div>

            <section className="rounded-lg border border-[#E7EAE6] bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-black text-[#0C0E0C]">{squadLabel(activeEvent)}</p>
                  <p className="mt-0.5 text-[12px] text-[#667069]">
                    {cap(format(
                      new Date(activeEvent.starts_at),
                      activeEvent.time_tbd ? "EEE d 'de' MMM · 'Horario a definir'" : "EEE d 'de' MMM · HH:mm 'hs'",
                      { locale: es },
                    ))}
                    {activeEvent.location ? ` · ${activeEvent.location}` : ''}
                  </p>
                </div>
              </div>

              {/*
                Dos columnas: a la izquierda el equipo que se está armando, a la
                derecha los jugadores para elegir. Antes era todo una sola lista
                vertical y había que scrollear para ver a quién ya habías puesto.
              */}
              <div className="mt-4 grid gap-4 lg:grid-cols-2">
                {/* Izquierda: el equipo */}
                <div className="flex flex-col gap-4">
                  {(['titular', 'suplente'] as Role[]).map((role) => {
                    const list = assignedTo(activeEvent.id, role)
                    return (
                      <div key={role}>
                        <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">
                          {role === 'titular' ? 'Titulares' : 'Suplentes'} · {list.length}
                        </p>
                        {list.length === 0 ? (
                          <p className="mt-2 rounded-lg bg-[#FAFBF8] px-3 py-3 text-[12px] text-[#667069]">
                            {role === 'titular'
                              ? 'Tocá un jugador de la derecha y entra acá, en orden.'
                              : 'Sin suplentes.'}
                          </p>
                        ) : (
                          <ul className="mt-2 flex flex-col gap-1.5">
                            {list.map((p, index) => (
                              <li key={p.player_id}>
                                <PlayerRow
                                  player={p}
                                  squadName={p.current_squad_id ? squadNames[p.current_squad_id] : null}
                                  isOtherSquad={activeEvent.squad_id != null && p.current_squad_id !== activeEvent.squad_id}
                                  position={index + 1}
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
                </div>

                {/* Derecha: a quién puedo poner */}
                <div className="lg:border-l lg:border-[#E7EAE6] lg:pl-4">
                  <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">
                    Jugadores · {benchForActive.length}
                  </p>

                  {/*
                    Chips de categoría con el número de los que quedan. Sirven para
                    subir a alguien de otra categoría sin tener que acordarse del
                    nombre para buscarlo. En mobile scrollean en horizontal.
                  */}
                  <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <FilterChip
                      label="Todos"
                      count={benchBeforeSquadFilter.length}
                      active={squadFilter === ''}
                      onClick={() => setSquadFilter('')}
                    />
                    {squadChips.map((chip) => (
                      <FilterChip
                        key={chip.id}
                        label={chip.label}
                        count={chip.count}
                        active={squadFilter === chip.id}
                        onClick={() => setSquadFilter(chip.id)}
                      />
                    ))}
                  </div>

                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#E7EAE6] bg-white px-2.5">
                    <Search className="size-4 shrink-0 text-[#b8b7b2]" />
                    <input
                      value={benchSearch}
                      onChange={(e) => setBenchSearch(e.target.value)}
                      placeholder="Buscar jugador…"
                      className="min-h-10 w-full bg-transparent text-[14px] text-[#0C0E0C] outline-none placeholder:text-[#b8b7b2]"
                    />
                    {benchSearch && (
                      <button type="button" onClick={() => setBenchSearch('')} aria-label="Limpiar" className="text-[#b8b7b2]">
                        <X className="size-4" />
                      </button>
                    )}
                  </div>

                  {benchForActive.length === 0 ? (
                    <p className="mt-2 flex items-center gap-2 rounded-lg bg-[#FAFBF8] px-3 py-3 text-[12px] text-[#667069]">
                      <Users className="size-4 shrink-0" />
                      {benchSearch.trim()
                        ? 'Nadie con ese nombre.'
                        : squadFilter
                          ? 'No queda nadie de esta categoría sin elegir. Tocá "Todos" para subir a alguien de otra.'
                          : filter !== 'todos'
                            ? 'Nadie sin elegir con esa respuesta.'
                            : 'Ya repartiste a todo el plantel.'}
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-col gap-3">
                      {benchGroups.map((group) => (
                        <div key={group.label}>
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#b8b7b2]">
                            {group.label}
                          </p>
                          <ul className="mt-1.5 flex flex-col gap-1.5">
                            {group.players.map((p) => (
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
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

        <button
          type="button"
          onClick={() => unsaved.guard(() => router.push(`/club/${slug}/calendario`))}
          className="self-start text-[13px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
        >
          Volver al calendario
        </button>
      </div>

      {/* Compartir vive acá: aparece al guardar, con la lista ya cerrada. */}
      {shareOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          style={{ background: 'rgba(12,30,20,0.55)', backdropFilter: 'blur(6px)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShareOpen(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Compartir la convocatoria"
            className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white sm:max-w-lg sm:rounded-2xl"
          >
            {/* Cabecera con el brand: este momento es del partido, no del sistema */}
            <div className="relative px-5 pb-5 pt-6" style={{ background: PARTIDO_GRADIENT }}>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Cerrar"
                className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
                <Check className="size-3" strokeWidth={3} /> Convocatoria lista
              </span>
              <p className="mt-3 text-[22px] font-black leading-tight text-white">
                {first.opponent ? `vs ${first.opponent}` : first.title}
              </p>
              <p className="mt-1 text-[12px] text-white/60">
                {cap(format(new Date(first.starts_at), "EEEE d 'de' MMMM", { locale: es }))}
                {first.location ? ` · ${first.location}` : ''}
              </p>
              {notified > 0 && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#72e0a0]">
                  <Send className="size-3.5" />
                  {notified === 1
                    ? 'Le avisamos a 1 jugador por la app'
                    : `Les avisamos a ${notified} jugadores por la app`}
                </p>
              )}
            </div>

            {/* Una fila por categoría, con el vistazo de lo que se va a mandar */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              <p className="text-[11px] font-black uppercase tracking-widest text-[#8A928C]">
                Pasala al grupo del equipo
              </p>
              <div className="mt-3 flex flex-col gap-3">
                {events.map((event) => {
                  const titulares = assignedTo(event.id, 'titular')
                  const suplentes = assignedTo(event.id, 'suplente')
                  const total = titulares.length + suplentes.length
                  if (total === 0) return null
                  return (
                    <div key={event.id} className="flex gap-3 rounded-xl border border-[#E7EAE6] p-3">
                      {/* Miniatura viva de la imagen: se ve lo que se va a mandar,
                          no un botón que baja un archivo sorpresa. */}
                      <button
                        type="button"
                        onClick={() => { void downloadImage(event) }}
                        aria-label={`Descargar la imagen de ${squadLabel(event)}`}
                        className="relative h-[120px] w-[96px] shrink-0 overflow-hidden rounded-lg ring-1 ring-[#E7EAE6] transition-opacity hover:opacity-90"
                      >
                        <div style={{ transform: 'scale(0.0889)', transformOrigin: 'top left' }}>
                          <ConvocatoriaShareCard
                            data={{
                              categoryName: squadLabel(event),
                              opponent:     event.opponent,
                              isHome:       event.is_home,
                              startsAt:     event.starts_at,
                              timeTbd:      event.time_tbd,
                              location:     event.location,
                              meetingPoint: event.meeting_point,
                              clubName:     clubName || 'El club',
                              titulares:    titulares.map(toShareCardPlayer),
                              suplentes:    suplentes.map(toShareCardPlayer),
                            }}
                          />
                        </div>
                      </button>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="truncate text-[15px] font-black text-[#0C0E0C]">
                          {squadLabel(event)}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#667069]">
                          {event.time_tbd ? 'Horario a definir' : `${format(new Date(event.starts_at), 'HH:mm')} hs`} ·{' '}
                          {total === 1 ? '1 convocado' : `${total} convocados`}
                        </p>
                        <div className="mt-auto flex flex-col gap-1.5 pt-2.5">
                          <button
                            type="button"
                            onClick={() => { void downloadImage(event) }}
                            disabled={generating === event.id}
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-60"
                          >
                            {generating === event.id
                              ? <Loader2 className="size-4 animate-spin" />
                              : <><Photo className="size-4" /> Descargar imagen</>}
                          </button>
                          <button
                            type="button"
                            onClick={() => { void copy(buildListText(event), 'Lista copiada') }}
                            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-[12px] font-bold text-[#667069] transition-colors hover:bg-[#f0efea]"
                          >
                            <Copy className="size-3.5" /> Copiar como texto
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-[#E7EAE6] px-5 py-3">
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-lg border border-[#E7EAE6] text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#f0efea]"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}

      <UnsavedChangesDialog
        open={unsaved.blocked}
        title="Te queda la convocatoria a medio armar"
        message="Moviste jugadores y todavía no guardaste. Si salís ahora se pierde el reparto y el plantel queda como estaba."
        onKeepEditing={unsaved.keepEditing}
        onDiscard={unsaved.discard}
      />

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
                timeTbd:      event.time_tbd,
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
  return { full_name: player.full_name }
}


// ── Chip de filtro ────────────────────────────────────────────────────────────

/**
 * El número va siempre, también en el chip activo: es la señal de cuánta gente
 * queda para elegir, y sirve tanto antes de tocar como después.
 */
function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-bold transition-colors ${
        active
          ? 'bg-[#0c1e14] text-white'
          : 'bg-[#f0efea] text-[#667069] hover:bg-[#e7e6e1] hover:text-[#0C0E0C]'
      }`}
    >
      {label}
      <span
        className={`tabular-nums text-[11px] font-black ${
          active ? 'text-[#72e0a0]' : 'text-[#8A928C]'
        }`}
      >
        {count}
      </span>
    </button>
  )
}

// ── Fila de jugador ───────────────────────────────────────────────────────────

function PlayerRow({
  player,
  squadName,
  isOtherSquad = false,
  assignedLabel = null,
  action,
  position,
  onClick,
}: {
  player: PoolPlayer
  squadName: string | null
  isOtherSquad?: boolean
  assignedLabel?: string | null
  action?: 'add'
  /** Posición en la lista de convocados. No es el número de camiseta. */
  position?: number
  onClick?: () => void
}) {
  const bucket = bucketOf(player.availability_declared)
  const stat = RESPONSE_STATS.find((s) => s.key === bucket)!
  const baja = BAJA_STATUS.includes(player.player_status ?? '')

  const content = (
    <>
      {/* La posición en la lista reemplaza al avatar en los convocados: es el dato
          que el coach está manejando y el que sale en la imagen. */}
      {position != null ? (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--admin-btn)] text-[13px] font-black tabular-nums text-[var(--admin-btn-fg)]">
          {position}
        </span>
      ) : (
        <Avatar
          src={player.avatar_url}
          alt={player.full_name}
          className="size-9 shrink-0 rounded-full bg-[#E7EAE6] text-[12px] font-black tracking-tight text-[#667069]"
        >
          {avatarInitials(player.full_name)}
        </Avatar>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[14px] font-bold text-[#0C0E0C]">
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
