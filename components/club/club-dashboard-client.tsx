'use client'

/**
 * ClubDashboardClient — Centro de mando del cuerpo técnico.
 *
 * Diseño: dark card con glassmorphism sobre fondo #FAFAFA.
 * Sin depender de ninguna librería de animaciones — CSS puro + keyframes inline.
 *
 * Orden de lectura, de arriba abajo: cómo está el plantel (semáforo), cómo
 * viene la carga (pulso de RPE), qué están diciendo los atletas y qué requiere
 * acción — esas dos últimas lado a lado — y recién después lo que viene
 * (respuestas al próximo evento y calendario).
 *
 * Datos que carga en una sola pasada paralela:
 *  1. get_club_info → club meta + permisos del usuario
 *  2. club_events (próximos 14 días) → próximos eventos y respuestas
 *  3. event_call_ups del próximo partido/entrenamiento → lo declarado
 *  4. players por status → semáforo del plantel y lista de bajas
 *  5. players con federation_expiry próxima → alertas de ficha
 *  6. /api/club/comentarios → lo que escribieron los atletas
 */

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { format, isToday, isTomorrow, differenceInHours, differenceInMinutes } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconAlertTriangle as AlertTriangle, IconCalendarMonth as CalendarDays, IconCircleCheck as CheckCircle2, IconChevronRight as ChevronRight, IconMapPin as MapPin, IconUsers as Users, IconTrendingUp as TrendingUp, IconRefresh as RefreshCw, IconShieldExclamation as ShieldAlert, IconFileAlert as FileWarning, IconX as X, IconClipboardList as ClipboardList } from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { STATUS_CONFIG } from '@/components/club/brand'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
import { AthleteCommentsFeed } from '@/components/shared/athlete-comments-feed'
import type { AthleteComment } from '@/lib/feedback/athlete-comments'
import { esBaja } from '@/lib/intelligence/thresholds'
import { ClubAttentionPanel } from '@/components/club/club-attention-panel'
import { AttentionTrendStrip } from '@/components/shared/attention-trend-strip'
import { useClubIntelligence } from '@/hooks/useClubIntelligence'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useSplashGate } from '@/lib/ui/splash-gate'
import { cn } from '@/lib/utils'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type ClubInfo = {
  ok: boolean
  club?: { id: string; name: string; slug: string; sport: string[] }
  membership?: { role: string }
  staff?: { role: string; can_edit_roster: boolean; can_create_match_events: boolean } | null
  is_superadmin?: boolean
}

type ClubEvent = {
  id: string
  type: string
  title: string
  starts_at: string
  ends_at: string | null
  time_tbd: boolean
  location: string | null
  opponent: string | null
  is_home: boolean | null
  competition: string | null
  squad_id: string | null
  availability_window_opened: boolean
}

type PlayerStatus = {
  status: string
  count: number
}

type FedAlert = {
  full_name: string
  federation_expiry: string
  player_id: string
}

type AvailabilityStats = {
  total: number
  disponible: number
  disponible_restriccion: number
  lesionado: number
  recuperacion: number
  suspendido: number
  ausente: number
  no_disponible: number  // legacy
  duda: number           // legacy
  sin_respuesta: number
}

type AvailabilityResponse = {
  player_name: string
  availability_declared: string
  availability_declared_at: string | null
}

type AvailabilityBlock = {
  event: ClubEvent
  availability: AvailabilityStats
  allResponses: AvailabilityResponse[]
}

type DashboardData = {
  clubId: string
  clubInfo: ClubInfo
  upcomingEvents: ClubEvent[]
  statusCounts: Record<string, number>
  fedAlerts: FedAlert[]
  availabilityBlocks: AvailabilityBlock[]
  totalPlayers: number
  rpeCheckins: { rpe: number; logged_at: string }[]
  /** Bajas del plantel con nombre, para poder accionarlas y no solo contarlas. */
  bajaPlayers: { player_id: string; full_name: string; player_status: string }[]
  comments: AthleteComment[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EVENT_TYPE_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  partido:       { label: 'Partido',       color: '#1d4ed8', bg: '#dbeafe', dot: '#3b82f6' },
  entrenamiento: { label: 'Entrenamiento', color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  gimnasio:      { label: 'Gym / PF',      color: '#7e22ce', bg: '#f3e8ff', dot: '#a855f7' },
  fisio:         { label: 'Kinesio',       color: '#0f766e', bg: '#ccfbf1', dot: '#14b8a6' },
  viaje:         { label: 'Viaje',         color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
  institucional: { label: 'Institucional', color: '#374151', bg: '#f3f4f6', dot: '#6b7280' },
}

function getEventConfig(type: string) {
  return EVENT_TYPE_CONFIG[type] ?? EVENT_TYPE_CONFIG.institucional!
}

function formatCountdown(startsAt: string): { label: string; urgent: boolean } {
  const now = new Date()
  const start = new Date(startsAt)
  const hrs = differenceInHours(start, now)
  const mins = differenceInMinutes(start, now)

  if (mins < 0) return { label: 'En curso', urgent: false }
  if (mins < 60) return { label: `${mins} min`, urgent: true }
  if (hrs < 24) return { label: `${hrs}h`, urgent: hrs < 4 }
  const days = Math.ceil(hrs / 24)
  return { label: `${days}d`, urgent: days <= 2 }
}

function formatEventTime(startsAt: string, timeTbd = false): string {
  const d = new Date(startsAt)
  if (timeTbd) {
    if (isToday(d)) return 'Hoy · Horario a definir'
    if (isTomorrow(d)) return 'Mañana · Horario a definir'
    return `${format(d, "EEEE d 'de' MMM", { locale: es })} · Horario a definir`
  }
  if (isToday(d)) return `Hoy ${format(d, 'HH:mm')}`
  if (isTomorrow(d)) return `Mañana ${format(d, 'HH:mm')}`
  return format(d, "EEEE d 'de' MMM · HH:mm", { locale: es })
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase()
}

function fedDaysLeft(expiry: string): number {
  const now = new Date()
  const exp = new Date(expiry)
  return Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

// ─── Semáforo del plantel ─────────────────────────────────────────────────────

/**
 * `no_seleccionado` es un concepto de convocatoria, no del plantel: el editor
 * del plantel ni siquiera lo ofrece como opción. Fuera del semáforo — si no,
 * es una columna que siempre da 0 ocupando lugar.
 */
const SEMAFORO_STATUSES = Object.keys(STATUS_CONFIG).filter((k) => k !== 'no_seleccionado')

// `BAJA_STATUSES` vive en `lib/intelligence/thresholds.ts` — es el mismo corte
// que usa el motor de señales y que el plantel.

// ─── Respuestas a un evento ───────────────────────────────────────────────────

/**
 * Lo que el jugador declara para un evento NO es su estado en el plantel,
 * pero antes ambos usaban las mismas etiquetas y colores: "3 lesionados"
 * arriba y "2 lesionados" abajo se leían como un error de datos.
 *
 * El atleta solo puede contestar tres cosas — `disponible`, `duda` y
 * `no_disponible` (ver convocatoria-responder y player-event-sheet) — así que
 * el coach tiene que ver exactamente eso y no un vocabulario paralelo.
 * Los valores de plantel que aparecen en el `from` son datos viejos: se
 * mapean al bucket que les corresponde para que no queden sin contar.
 */
const RESPONSE_BUCKETS = [
  { key: 'voy',           label: 'Voy',           color: '#166534', bg: '#dcfce7', from: ['disponible', 'disponible_restriccion'] },
  { key: 'duda',          label: 'Duda',          color: '#B76A00', bg: '#FFF4DE', from: ['duda'] },
  { key: 'no_voy',        label: 'No voy',        color: '#9f1239', bg: '#ffe4e6', from: ['no_disponible', 'lesionado', 'recuperacion', 'suspendido', 'ausente'] },
  { key: 'sin_responder', label: 'Sin responder', color: '#737373', bg: '#F7F8F6', from: [] },
] as const

type ResponseBucket = (typeof RESPONSE_BUCKETS)[number]

function bucketFor(declared: string | null): ResponseBucket {
  const found = RESPONSE_BUCKETS.find((b) => (b.from as readonly string[]).includes(declared ?? ''))
  return found ?? RESPONSE_BUCKETS[3]
}

type SemaforoSlice = { key: string; label: string; color: string; count: number }

/**
 * El semáforo tiene que cerrar contra el total del plantel, siempre. Si algún
 * jugador quedó con un estado que no conocemos (por ejemplo un `licencia`
 * viejo, si la migración 20260627120000 no se corrió), cae en "Otros" en vez
 * de desaparecer en silencio y dejar las cuentas sin cuadrar.
 */
function buildSemaforo(statusCounts: Record<string, number>, total: number): SemaforoSlice[] {
  const slices: SemaforoSlice[] = SEMAFORO_STATUSES.map((key) => ({
    key,
    label: STATUS_CONFIG[key]!.label,
    color: STATUS_CONFIG[key]!.color,
    count: statusCounts[key] ?? 0,
  }))

  const accounted = slices.reduce((sum, s) => sum + s.count, 0)
  const otros = total - accounted
  if (otros > 0) {
    slices.push({ key: 'otros', label: 'Otros', color: '#737373', count: otros })
  }
  return slices
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-2xl bg-[#E5E5E5]', className)} />
  )
}

// ─── Event Row ────────────────────────────────────────────────────────────────

function EventRow({ event, slug }: { event: ClubEvent; slug: string }) {
  const cfg = getEventConfig(event.type)
  const countdown = formatCountdown(event.starts_at)

  return (
    <Link
      href={`/club/${slug}/calendario`}
      className="group flex items-center gap-3 rounded-xl px-4 py-3.5 transition-colors hover:bg-[#FAFAFA]"
    >
      {/* Tipo dot */}
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-black"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        {cfg.label.slice(0, 2).toUpperCase()}
      </span>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{event.title}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-[12px] text-[#525252]">{cap(formatEventTime(event.starts_at, event.time_tbd))}</span>
          {event.location && (
            <>
              <span className="text-[#e0dfda]">·</span>
              <span className="flex items-center gap-0.5 text-[11px] text-[#b7b6b1]">
                <MapPin className="size-3" />
                {event.location}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Countdown badge */}
      <span
        className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black"
        style={{
          background: countdown.urgent ? '#fee2e2' : '#f0f9f4',
          color: countdown.urgent ? '#dc2626' : '#2a6b4a',
        }}
      >
        {countdown.label}
      </span>

      <ChevronRight className="size-4 shrink-0 text-[#e0dfda] transition-colors group-hover:text-[#737373]" />
    </Link>
  )
}

// ─── Section Header ────────────────────────────────────────────────────────────

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="text-[11px] font-black uppercase tracking-[0.1em] text-[#b7b6b1]">{title}</h2>
      {action}
    </div>
  )
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function Card({
  children,
  className,
  noPad,
}: {
  children: React.ReactNode
  className?: string
  noPad?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[#E5E5E5] bg-white',
        !noPad && 'p-5',
        className,
      )}
    >
      {children}
    </div>
  )
}

// ─── Availability Arc ─────────────────────────────────────────────────────────
// Mini arco SVG que muestra % de disponibilidad declarada

function AvailabilityArc({ pct }: { pct: number }) {
  const r = 28
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ

  const color = pct >= 70 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative flex size-[72px] items-center justify-center">
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
        <circle cx={36} cy={36} r={r} fill="none" stroke="#E5E5E5" strokeWidth={6} />
        <circle
          cx={36} cy={36} r={r} fill="none"
          stroke={color} strokeWidth={6}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <span className="text-[16px] font-black" style={{ color }}>{pct}%</span>
    </div>
  )
}

// ─── Cambiar estado del jugador desde un comentario ───────────────────────────

/**
 * El comentario es el input, el estado del plantel es el output: el atleta
 * avisa "me tiró el isquio" y el coach lo pasa a recuperación sin salir del
 * dashboard. Eso se refleja después en el semáforo y en la convocatoria.
 *
 * Manda `player_status` suelto (y no un `profile` parcial) a propósito: el
 * patch de perfil reescribe notas, ficha y camiseta con lo que reciba.
 */
function PlayerStatusSheet({
  comment,
  token,
  onClose,
  onSaved,
}: {
  comment: AthleteComment
  token: string
  onClose: () => void
  onSaved: () => void
}) {
  const [saving, setSaving] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function save(status: string) {
    setSaving(status)
    setError(null)
    try {
      const res = await fetch(`/api/club/player-profile?player_id=${comment.player_id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ player_status: status }),
      })
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { error?: string } | null
        setError(json?.error ?? 'No se pudo cambiar el estado.')
        return
      }
      onSaved()
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full overflow-hidden rounded-t-2xl border border-[#E5E5E5] bg-white shadow-2xl sm:max-w-md sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[16px] font-black text-[#0A0A0A]">Estado de {comment.athlete_name}</p>
            <p className="mt-0.5 line-clamp-2 text-[12px] italic text-[#525252]">
              &ldquo;{comment.comment}&rdquo;
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#525252] transition-colors hover:bg-[#E5E5E5] hover:text-[#0A0A0A]"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-4">
          {SEMAFORO_STATUSES.map((key) => {
            const cfg = STATUS_CONFIG[key]!
            const isCurrent = comment.player_status === key
            return (
              <button
                key={key}
                type="button"
                disabled={saving !== null || isCurrent}
                onClick={() => save(key)}
                className={cn(
                  'flex min-h-[46px] items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,transform] active:scale-[0.98] disabled:cursor-default',
                  isCurrent ? '' : 'border-[#E5E5E5] bg-white hover:border-[#2a6b4a]/40',
                )}
                style={isCurrent ? { background: cfg.bg, borderColor: cfg.color } : {}}
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: isCurrent ? cfg.color : '#d1d5db' }}
                />
                <span
                  className="text-[13px] font-semibold"
                  style={{ color: isCurrent ? cfg.color : '#302f2b' }}
                >
                  {cfg.label}
                </span>
                {isCurrent && (
                  <span className="ml-auto text-[10px] font-bold uppercase" style={{ color: cfg.color }}>
                    Actual
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {error && (
          <p className="px-5 pb-4 text-[12px] font-semibold text-[#B42318]">{error}</p>
        )}
      </div>
    </div>
  )
}

// ─── COMPONENTE PRINCIPAL ─────────────────────────────────────────────────────

export function ClubDashboardClient({ slug }: { slug: string }) {
  const { supabase, session } = useClubCtx()
  const { setItems } = useBreadcrumb()

  const [data, setData] = React.useState<DashboardData | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [refreshKey, setRefreshKey] = React.useState(0)
  const [refreshing, setRefreshing] = React.useState(false)
  // Comentario sobre el que el coach quiere accionar cambiando el estado del
  // jugador — el motivo por el que el feed vive acá y no solo en el perfil.
  const [statusTarget, setStatusTarget] = React.useState<AthleteComment | null>(null)

  // El panel de atención está en testing: se prende por cuenta con
  // `{"atencion": true}` en `trainers.features`. Apagado, queda el bloque de
  // siempre (fichas + bajas), que no se borra hasta que el nuevo esté validado.
  //
  // Se lee `dbFeatures` CRUDO y no `useFeatures()` a propósito: el hook pasa
  // por `resolveFeatures`, que le devuelve TODAS las features a una cuenta
  // superadmin (features.config.ts). El servidor, en cambio, exige el flag
  // explícito en el JSONB (`hasAtencionFeature`). Con el hook, una cuenta
  // superadmin sin el flag montaba el panel y comía un 404 en cada carga.
  // Acá cliente y servidor tienen que preguntar exactamente lo mismo.
  const { dbFeatures } = useCoach()
  const atencionEnabled = dbFeatures.atencion === true

  // Un solo pedido del snapshot para toda la pantalla: lo comparten la franja
  // de tendencia (full-width, arriba) y el panel de casos (más abajo).
  const intel = useClubIntelligence(
    atencionEnabled ? (data?.clubId ?? null) : null,
    session.access_token,
  )

  // El splash de carga espera a que esto termine, así al levantarse ya se ve
  // el dashboard en vez de los skeletons.
  useSplashGate(!loading)

  // Saludo dinámico
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches'
  const firstName = (
    session.user.user_metadata?.full_name ||
    session.user.user_metadata?.name ||
    session.user.email?.split('@')[0] ||
    'profe'
  ).split(' ')[0]

  const today = new Date()
  const dateLabel = cap(format(today, "EEEE d 'de' MMMM", { locale: es }))

  // ── Carga de datos ────────────────────────────────────────────────────────
  React.useEffect(() => {
    let cancelled = false

    async function load() {
      if (refreshKey > 0) setRefreshing(true)
      setError(null)

      try {
        // 1. Resolver club_id desde slug — mismo patrón que plantel y calendario
        let clubId: string | null = null
        const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
        if (typeof rpcId === 'string') {
          clubId = rpcId
        } else {
          const { data: clubRow } = await supabase.from('clubs').select('id').eq('slug', slug).maybeSingle()
          clubId = (clubRow?.id as string | undefined) ?? null
        }

        if (!clubId) {
          if (!cancelled) setError('Club no encontrado.')
          return
        }

        // 2. Cargar todo en paralelo
        const now = new Date()
        const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)

        const [infoRes, eventsRes, playersRes, fedRes, rpeRes] = await Promise.all([
          // Info del club + permisos
          supabase.rpc('get_club_info', { p_club_id: clubId }),
          // Próximos eventos (14 días)
          supabase
            .from('club_events')
            .select('id, type, title, starts_at, ends_at, location, opponent, is_home, competition, squad_id, availability_window_opened')
            .eq('club_id', clubId)
            .gte('starts_at', now.toISOString())
            .lte('starts_at', in14Days.toISOString())
            .order('starts_at', { ascending: true })
            .limit(8),
          // Status del plantel — con nombre, para poder listar las bajas y no
          // solo contarlas.
          supabase
            .from('players')
            .select('id, full_name, player_status')
            .eq('club_id', clubId),
          // Fichas por vencer (próximos 30 días)
          supabase
            .from('players')
            .select('player_id:id, full_name, federation_expiry')
            .eq('club_id', clubId)
            .not('federation_expiry', 'is', null)
            .lte('federation_expiry', new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .gte('federation_expiry', now.toISOString().split('T')[0])
            .order('federation_expiry', { ascending: true })
            .limit(5),
          // Pulso del plantel: check-ins de RPE respondidos del último año (RLS staff)
          supabase
            .from('event_checkins')
            .select('rpe, responded_at')
            .eq('club_id', clubId)
            .eq('status', 'responded')
            .not('rpe', 'is', null)
            .gte('responded_at', yearAgo.toISOString())
            .order('responded_at', { ascending: true }),
        ])

        if (cancelled) return

        const clubInfo = (infoRes.data as ClubInfo) ?? { ok: false }
        // El nombre del club viene de get_club_info (SECURITY DEFINER — no falla por RLS)
        const clubName = clubInfo.club?.name ?? slug
        const upcomingEvents = (eventsRes.data ?? []) as ClubEvent[]

        // Conteo de status del plantel
        const statusCounts: Record<string, number> = {}
        const allPlayers = (playersRes.data ?? []) as { id: string; full_name: string | null; player_status: string }[]
        for (const p of allPlayers) {
          statusCounts[p.player_status] = (statusCounts[p.player_status] ?? 0) + 1
        }
        const totalPlayers = allPlayers.length

        // Bajas con nombre — lo que va a "Requiere tu atención".
        const bajaPlayers = allPlayers
          .filter((p) => esBaja(p.player_status))
          .map((p) => ({
            player_id: p.id,
            full_name: p.full_name?.trim() || 'Jugador',
            player_status: p.player_status,
          }))
          .sort((a, b) => a.full_name.localeCompare(b.full_name, 'es'))

        // Alertas de ficha
        const fedAlerts = (fedRes.data ?? []) as FedAlert[]

        // Pulso del plantel (RPE): mapeamos responded_at → logged_at para el chart.
        const rpeCheckins = ((rpeRes.data ?? []) as { rpe: number; responded_at: string }[])
          .map((r) => ({ rpe: r.rpe, logged_at: r.responded_at }))

        // Disponibilidad: próximo partido y próximo entrenamiento (conviven).
        const buildBlock = async (ev: ClubEvent | null): Promise<AvailabilityBlock | null> => {
          if (!ev) return null
          const { data: callUps } = await supabase
            .from('event_call_ups')
            .select('availability_declared, availability_declared_at, players!inner(full_name)')
            .eq('event_id', ev.id)
            .order('availability_declared_at', { ascending: false, nullsFirst: false })

          if (!callUps || callUps.length === 0) return null

          const av: AvailabilityStats = {
            total: callUps.length,
            disponible: 0, disponible_restriccion: 0,
            lesionado: 0, recuperacion: 0,
            suspendido: 0, ausente: 0,
            no_disponible: 0, duda: 0,
            sin_respuesta: 0,
          }
          const responses: AvailabilityResponse[] = []
          for (const cu of callUps as { availability_declared: string | null; availability_declared_at: string | null; players: { full_name: string } | { full_name: string }[] }[]) {
            const d = cu.availability_declared
            const playerName = Array.isArray(cu.players) ? (cu.players[0]?.full_name ?? '?') : cu.players.full_name
            if (d === 'disponible') av.disponible++
            else if (d === 'disponible_restriccion') av.disponible_restriccion++
            else if (d === 'lesionado') av.lesionado++
            else if (d === 'recuperacion') av.recuperacion++
            else if (d === 'suspendido') av.suspendido++
            else if (d === 'ausente') av.ausente++
            else if (d === 'no_disponible') av.no_disponible++
            else if (d === 'duda') av.duda++
            else av.sin_respuesta++
            if (d) {
              responses.push({ player_name: playerName, availability_declared: d, availability_declared_at: cu.availability_declared_at })
            }
          }
          return { event: ev, availability: av, allResponses: responses }
        }

        const nextMatchEvent    = upcomingEvents.find((e) => e.type === 'partido') ?? null
        const nextTrainingEvent = upcomingEvents.find((e) => e.type === 'entrenamiento') ?? null
        const blocks = (await Promise.all([buildBlock(nextMatchEvent), buildBlock(nextTrainingEvent)]))
          .filter((b): b is AvailabilityBlock => b !== null && b.availability.total > 0)

        // Comentarios de los atletas. Van por route handler y no por el cliente
        // de browser porque los session_logs pertenecen por RLS al coach dueño,
        // no al club — mismo motivo que /api/club/player-profile.
        const comments = await fetch(`/api/club/comentarios?club_id=${clubId}`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        })
          .then((r) => (r.ok ? r.json() : { items: [] }))
          .then((j) => ((j as { items?: AthleteComment[] }).items ?? []))
          .catch(() => [] as AthleteComment[])

        if (cancelled) return

        if (!cancelled) {
          setData({
            clubId,
            clubInfo,
            upcomingEvents,
            statusCounts,
            fedAlerts,
            availabilityBlocks: blocks,
            totalPlayers,
            rpeCheckins,
            bajaPlayers,
            comments,
          })
          setItems([
            { label: clubName || slug, href: `/club/${slug}/dashboard` },
            { label: 'Dashboard' },
          ])
        }
      } catch {
        if (!cancelled) setError('No se pudo cargar el dashboard. Intentá de nuevo.')
      } finally {
        if (!cancelled) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }

    void load()
    return () => { cancelled = true }
  }, [supabase, slug, refreshKey, setItems, session])

  // ─── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex flex-col gap-5 px-5 py-6 md:px-6" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
        <div className="mb-2">
          <SkeletonCard className="h-7 w-48 mb-2" />
          <SkeletonCard className="h-4 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0,1,2,3].map((i) => <SkeletonCard key={i} className="h-32" />)}
        </div>
        <SkeletonCard className="h-48" />
        <SkeletonCard className="h-64" />
      </div>
    )
  }

  // ─── Error ────────────────────────────────────────────────────────────────
  if (error || !data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#fef2f2]">
          <AlertTriangle className="size-7 text-[#dc2626]" strokeWidth={1.75} />
        </div>
        <p className="text-[15px] font-semibold text-[#0A0A0A]">{error ?? 'Algo salió mal'}</p>
        <button
          onClick={() => setRefreshKey((k) => k + 1)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
        >
          <RefreshCw className="size-4" />
          Reintentar
        </button>
      </div>
    )
  }

  const { upcomingEvents, statusCounts, fedAlerts, availabilityBlocks, totalPlayers, rpeCheckins, bajaPlayers, comments } = data

  const semaforo = buildSemaforo(statusCounts, totalPlayers)

  // Alertas críticas (jugadores con ficha vencida en ≤7 días)
  const criticalFed = fedAlerts.filter((f) => fedDaysLeft(f.federation_expiry) <= 7)
  const warningFed  = fedAlerts.filter((f) => fedDaysLeft(f.federation_expiry) > 7)

  // "Requiere tu atención" reemplaza a las tarjetas con números: un nombre se
  // puede accionar, un contador no.
  //
  // Solo gobierna el bloque legacy: con el motor prendido, el panel nuevo va
  // full-width y decide solo qué mostrar.
  const hasAttention = fedAlerts.length > 0 || bajaPlayers.length > 0

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      className="flex flex-col gap-5 px-5 py-6 pb-12 md:px-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >

      {/* ── Header saludo ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-black leading-tight text-[#0A0A0A]">
            {greeting}, {firstName}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#525252]">{dateLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={refreshing}
          className="flex size-9 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:bg-[#FAFAFA] hover:text-[#0A0A0A] disabled:opacity-40"
          aria-label="Actualizar"
        >
          <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
        </button>
      </div>

      {/* ── Semáforo del plantel ──────────────────────────────────────────── */}
      {/* Única fuente del estado del plantel en el dashboard: cierra contra el
          total y por eso reemplaza a las tarjetas de conteo que había antes. */}
      {totalPlayers > 0 && (
        <Card noPad>
          <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-[#f0f9f4]">
                <TrendingUp className="size-3.5 text-[#2a6b4a]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#0A0A0A]">Semáforo del plantel</p>
                <p className="text-[11px] text-[#525252]">
                  {totalPlayers} {totalPlayers === 1 ? 'jugador' : 'jugadores'} en total
                </p>
              </div>
            </div>
            <Link
              href={`/club/${slug}/plantel`}
              className="text-[12px] font-semibold text-[#2a6b4a] hover:underline"
            >
              Ver plantel →
            </Link>
          </div>

          {/* Barra de proporción — el vistazo rápido, sin leer los números */}
          <div className="px-5 pt-4">
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F5F5F5]">
              {semaforo.filter((s) => s.count > 0).map((s) => (
                <div
                  key={s.key}
                  title={`${s.label}: ${s.count}`}
                  style={{ background: s.color, width: `${(s.count / totalPlayers) * 100}%` }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-y-1 px-2 py-4 sm:grid-cols-6">
            {semaforo.map((s) => (
              <div key={s.key} className="flex flex-col items-center gap-1 px-1.5 py-1 text-center">
                <span className="text-[20px] font-black leading-none" style={{ color: s.color }}>
                  {s.count}
                </span>
                <span
                  className="text-[9px] font-bold uppercase leading-tight tracking-wide"
                  style={{ color: s.color, opacity: 0.7 }}
                >
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Cómo viene el plantel ─────────────────────────────────────────── */}
      {/* Reemplaza al "Pulso del plantel" cuando el motor está prendido: son la
          misma información y la regla es que cada cifra viva en un solo lugar.
          La franja además cubre bienestar y respuesta, no solo esfuerzo. */}
      {atencionEnabled && <AttentionTrendStrip topics={intel.snapshot?.trends ?? []} />}

      {/* ── Pulso del plantel (RPE) ───────────────────────────────────────── */}
      {!atencionEnabled && (
      <div>
        <SectionHeader title="Pulso del plantel" />
        {rpeCheckins.length > 0 ? (
          <RpeTrendChart
            sessions={rpeCheckins}
            title="Esfuerzo promedio (RPE)"
            aggregate
            showYear
          />
        ) : (
          <Card>
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
                <TrendingUp className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0A0A0A]">Todavía sin datos de esfuerzo</p>
                <p className="mt-0.5 text-[12px] text-[#525252]">
                  Cuando los jugadores respondan el check-in de RPE después de los eventos, vas a ver acá el promedio del plantel y su evolución.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
      )}

      {/* ── Requiere tu atención ──────────────────────────────────────────── */}
      {/* Full-width y arriba de los comentarios: es lo que hay que decidir hoy,
          y con los casos agrupados en grilla ya no entra en media pantalla. */}
      {atencionEnabled && (
        <ClubAttentionPanel
          snapshot={intel.snapshot}
          ctx={intel.ctx}
          loading={intel.loading}
          clubId={data.clubId}
          slug={slug}
          token={session.access_token}
        />
      )}

      {/* ── Lo que dicen los atletas ──────────────────────────────────────── */}
      <AthleteCommentsFeed
        items={comments}
        profileHref={() => `/club/${slug}/plantel`}
        onChangeStatus={(item) => setStatusTarget(item)}
      />

      {!atencionEnabled && hasAttention && (
        <div>
          <SectionHeader title="Requiere tu atención" />
          <Card noPad>
            <div className="divide-y divide-[#F5F5F5]">
              {criticalFed.map((f) => {
                const days = fedDaysLeft(f.federation_expiry)
                return (
                  <Link
                    key={`fed-${f.player_id}`}
                    href={`/club/${slug}/plantel`}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFA]"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fee2e2] text-[11px] font-black text-[#dc2626]">
                      {initials(f.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{f.full_name}</p>
                      <p className="text-[12px] text-[#dc2626]">
                        {days === 0 ? 'La ficha vence hoy' : days < 0 ? 'Ficha vencida' : `La ficha vence en ${days}d`}
                      </p>
                    </div>
                    <ShieldAlert className="size-4 shrink-0 text-[#dc2626]" />
                  </Link>
                )
              })}
              {warningFed.map((f) => {
                const days = fedDaysLeft(f.federation_expiry)
                return (
                  <Link
                    key={`fedw-${f.player_id}`}
                    href={`/club/${slug}/plantel`}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFA]"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fef3c7] text-[11px] font-black text-[#92400e]">
                      {initials(f.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{f.full_name}</p>
                      <p className="text-[12px] text-[#92400e]">
                        Ficha en {days}d · {format(new Date(f.federation_expiry), 'd MMM', { locale: es })}
                      </p>
                    </div>
                    <FileWarning className="size-4 shrink-0 text-[#d97706]" />
                  </Link>
                )
              })}
              {bajaPlayers.map((p) => {
                const cfg = STATUS_CONFIG[p.player_status]
                // El ícono lo pone el propio estado (venda, flecha de vuelta,
                // prohibido): así dice qué le pasa al jugador en vez de un
                // genérico de "persona dada de baja", que no se entendía.
                const StatusIcon = cfg?.icon
                return (
                  <Link
                    key={`baja-${p.player_id}`}
                    href={`/club/${slug}/plantel`}
                    className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#FAFAFA]"
                  >
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-black"
                      style={{ background: cfg?.bg ?? '#F2F4F3', color: cfg?.color ?? '#525252' }}
                    >
                      {initials(p.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{p.full_name}</p>
                      <p className="text-[12px]" style={{ color: cfg?.color ?? '#525252' }}>
                        {cfg?.label ?? p.player_status}
                      </p>
                    </div>
                    {StatusIcon && (
                      <StatusIcon
                        className="size-4 shrink-0"
                        style={{ color: cfg?.color ?? '#737373' }}
                        stroke={1.75}
                      />
                    )}
                  </Link>
                )
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ── Respuestas: próximo partido y entrenamiento (conviven) ─────────── */}
      {availabilityBlocks.map((block) => (
        <AvailabilityCard key={block.event.id} block={block} slug={slug} />
      ))}


      {/* ── Próximos eventos ────────────────────────────────────────────────── */}
      <div>
        <SectionHeader
          title="Próximos eventos"
          action={
            <Link
              href={`/club/${slug}/calendario`}
              className="text-[12px] font-semibold text-[#2a6b4a] hover:underline"
            >
              Ver calendario →
            </Link>
          }
        />
        {upcomingEvents.length === 0 ? (
          <Card>
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F5F5F5]">
                <CalendarDays className="size-6 text-[#737373]" strokeWidth={1.5} />
              </div>
              <p className="text-[14px] font-semibold text-[#0A0A0A]">Sin eventos en los próximos 14 días</p>
              <p className="text-[12px] text-[#525252]">Creá un evento desde el calendario para empezar.</p>
              <Link
                href={`/club/${slug}/calendario`}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
              >
                Ir al calendario
              </Link>
            </div>
          </Card>
        ) : (
          <Card noPad>
            <div className="divide-y divide-[#F5F5F5]">
              {upcomingEvents.slice(0, 6).map((event) => (
                <EventRow key={event.id} event={event} slug={slug} />
              ))}
            </div>
            {upcomingEvents.length > 6 && (
              <div className="border-t border-[#F5F5F5] px-4 py-3">
                <Link
                  href={`/club/${slug}/calendario`}
                  className="text-[13px] font-semibold text-[#2a6b4a] hover:underline"
                >
                  +{upcomingEvents.length - 6} eventos más →
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* ── Cambiar estado desde un comentario ──────────────────────────────── */}
      {statusTarget?.player_id && (
        <PlayerStatusSheet
          comment={statusTarget}
          token={session.access_token}
          onClose={() => setStatusTarget(null)}
          onSaved={() => { setStatusTarget(null); setRefreshKey((k) => k + 1) }}
        />
      )}

      {/* ── Estado vacío global ─────────────────────────────────────────────── */}
      {totalPlayers === 0 && upcomingEvents.length === 0 && (
        <Card>
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <Users className="size-8 text-[#2a6b4a]" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[17px] font-black text-[#0A0A0A]">El panel está listo</p>
              <p className="mt-1 max-w-[280px] text-[13px] leading-5 text-[#525252]">
                Cuando agregues jugadores y eventos, acá vas a ver el estado del club en tiempo real.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href={`/club/${slug}/plantel`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
              >
                <Users className="size-4" />
                Ver plantel
              </Link>
              <Link
                href={`/club/${slug}/calendario`}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-5 text-[13px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
              >
                <CalendarDays className="size-4" />
                Crear evento
              </Link>
            </div>
          </div>
        </Card>
      )}

    </div>
  )
}

// ─── Card de disponibilidad (reutilizable: partido o entrenamiento) ───────────

function AvailabilityCard({ block, slug }: { block: AvailabilityBlock; slug: string }) {
  const [showDetail, setShowDetail] = React.useState(false)
  const { event, availability, allResponses } = block
  const cfg = getEventConfig(event.type)
  const isPartido = event.type === 'partido'
  const dateStr = format(new Date(event.starts_at), 'd MMM', { locale: es })

  // Un conteo por bucket, sumando también los valores viejos que caen en cada
  // uno. "Sin responder" no se deduce del `from`: es el que nunca contestó.
  const counts: Record<string, number> = {}
  for (const bucket of RESPONSE_BUCKETS) {
    counts[bucket.key] = bucket.key === 'sin_responder'
      ? availability.sin_respuesta
      : bucket.from.reduce(
          (sum, k) => sum + ((availability as Record<string, number>)[k] ?? 0),
          0,
        )
  }
  const voyPct = availability.total > 0
    ? Math.round((counts.voy! / availability.total) * 100)
    : 0

  return (
    <>
      <Card noPad>
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg" style={{ background: cfg.bg }}>
              <CheckCircle2 className="size-3.5" style={{ color: cfg.color }} />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#0A0A0A]">Respuestas · {cfg.label}</p>
              <p className="text-[11px] text-[#525252]">
                {event.title}{isPartido && event.opponent ? ` vs. ${event.opponent}` : ''}{' · '}{dateStr}
              </p>
            </div>
          </div>
          {/* En el partido lo que el coach quiere hacer desde acá es armar la
              convocatoria, no mirar el evento: va como acción principal. */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/club/${slug}/calendario`}
              className="text-[12px] font-semibold text-[#525252] hover:underline"
            >
              Ver evento
            </Link>
            {isPartido && (
              <Link
                href={`/club/${slug}/calendario/${event.id}/convocatoria`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
              >
                <ClipboardList className="size-3.5" /> Armar convocatoria
              </Link>
            )}
          </div>
        </div>

        {/* Sin "últimas respuestas": quién contestó qué es el detalle completo,
            y en la tarjeta solo distraía del número, que es lo que el coach
            mira de un vistazo. */}
        <div className="flex flex-col gap-4 px-5 py-5">
          <div className="flex items-center gap-5">
            <AvailabilityArc pct={voyPct} />
            <div className="min-w-0 flex-1 space-y-1.5">
              {RESPONSE_BUCKETS.map((bucket) => (
                <div key={bucket.key} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: bucket.color }} />
                    <span className="text-[12px] text-[#525252]">{bucket.label}</span>
                  </div>
                  <span
                    className="text-[13px] font-black"
                    style={{ color: counts[bucket.key] > 0 ? bucket.color : '#737373' }}
                  >
                    {counts[bucket.key]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <div className="flex flex-1 items-center justify-between rounded-xl bg-[#f0f9f4] px-4 py-2.5">
              <span className="text-[12px] font-bold text-[#2a6b4a]">
                {isPartido ? 'Total convocados' : 'Total plantel'}
              </span>
              <span className="text-[18px] font-black text-[#2a6b4a]">{availability.total}</span>
            </div>
            {allResponses.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDetail(true)}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-[#2a6b4a]/20 bg-white px-4 py-2.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                <Users className="size-3.5" />
                Ver detalle ({allResponses.length})
              </button>
            )}
          </div>
        </div>
      </Card>

      {showDetail && (
        <AvailabilityDetailModal
          event={event}
          responses={allResponses}
          onClose={() => setShowDetail(false)}
          slug={slug}
        />
      )}
    </>
  )
}

// ─── Modal de detalle de disponibilidad ──────────────────────────────────────

type AvailabilityFilterTab = 'todos' | 'voy' | 'duda' | 'no_voy'

function AvailabilityDetailModal({
  event,
  responses,
  onClose,
  slug,
}: {
  event: ClubEvent
  responses: { player_name: string; availability_declared: string; availability_declared_at: string | null }[]
  onClose: () => void
  slug: string
}) {
  const [tab, setTab] = React.useState<AvailabilityFilterTab>('todos')

  // Mismo vocabulario que la tarjeta y que la app del atleta.
  const inTab = (declared: string, t: AvailabilityFilterTab) =>
    t === 'todos' || bucketFor(declared).key === t

  const filtered = responses.filter((r) => inTab(r.availability_declared, tab))

  const tabs: { value: AvailabilityFilterTab; label: string; count: number }[] = [
    { value: 'todos',  label: 'Todos',  count: responses.length },
    { value: 'voy',    label: 'Voy',    count: responses.filter((r) => inTab(r.availability_declared, 'voy')).length },
    { value: 'duda',   label: 'Duda',   count: responses.filter((r) => inTab(r.availability_declared, 'duda')).length },
    { value: 'no_voy', label: 'No voy', count: responses.filter((r) => inTab(r.availability_declared, 'no_voy')).length },
  ]

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#E5E5E5] bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E5E5E5] px-5 py-4">
          <div>
            <p className="text-[16px] font-black text-[#0A0A0A]">Detalle de disponibilidad</p>
            <p className="text-[11px] text-[#525252]">
              {event.title}
              {event.opponent && ` vs. ${event.opponent}`}
              {' · '}
              {format(new Date(event.starts_at), "d MMM", { locale: es })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#525252] transition-colors hover:bg-[#E5E5E5] hover:text-[#0A0A0A]"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#E5E5E5] px-5 pt-3 pb-0">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              className={cn(
                'flex items-center gap-1.5 rounded-t-lg px-3 py-2 text-[12px] font-bold transition-colors',
                tab === t.value
                  ? 'border-b-2 border-[#2a6b4a] text-[#2a6b4a]'
                  : 'text-[#525252] hover:text-[#0A0A0A]',
              )}
            >
              {t.label}
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-black"
                style={{
                  background: tab === t.value ? '#dcfce7' : '#f3f4f6',
                  color: tab === t.value ? '#166534' : '#6b7280',
                }}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Lista */}
        <div className="overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <Users className="size-8 text-[#737373]" strokeWidth={1.5} />
              <p className="text-[13px] text-[#525252]">Sin respuestas en esta categoría</p>
            </div>
          ) : (
            <div className="divide-y divide-[#F5F5F5]">
              {filtered.map((r, i) => {
                const bucket = bucketFor(r.availability_declared)
                return (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                    {/* Avatar */}
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[12px] font-black"
                      style={{ background: bucket.bg, color: bucket.color }}
                    >
                      {r.player_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0A0A0A]">{r.player_name}</p>
                      {r.availability_declared_at && (
                        <p className="text-[11px] text-[#b7b6b1]">
                          {format(new Date(r.availability_declared_at), "d MMM · HH:mm", { locale: es })}
                        </p>
                      )}
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-black"
                      style={{ background: bucket.bg, color: bucket.color }}
                    >
                      {bucket.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E5E5E5] px-5 py-4">
          <Link
            href={`/club/${slug}/calendario`}
            className="flex w-full items-center justify-center rounded-xl bg-[var(--admin-btn)] py-2.5 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            Ver evento en calendario
          </Link>
        </div>
      </div>
    </div>
  )
}
