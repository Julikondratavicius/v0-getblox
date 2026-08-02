'use client'

/**
 * ClubDashboardClient — Centro de mando del cuerpo técnico.
 *
 * Diseño: dark card con glassmorphism sobre fondo #FAFBF8.
 * Sin depender de ninguna librería de animaciones — CSS puro + keyframes inline.
 *
 * Datos que carga en una sola pasada paralela:
 *  1. get_club_info → club meta + permisos del usuario
 *  2. club_events (próximos 14 días) → próximo evento + cuenta regresiva
 *  3. event_call_ups del próximo partido → disponibilidad declarada
 *  4. players count por status → semáforo del plantel
 *  5. players con federation_expiry próxima → alertas de ficha
 *  6. club_events de hoy → agenda del día
 */

import * as React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { format, isToday, isTomorrow, differenceInHours, differenceInMinutes } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconAlertTriangle as AlertTriangle, IconCalendarMonth as CalendarDays, IconCircleCheck as CheckCircle2, IconChevronRight as ChevronRight, IconClock as Clock, IconMapPin as MapPin, IconShield as Shield, IconUsers as Users, IconBolt as Zap, IconTrendingUp as TrendingUp, IconCircle as Circle, IconLoader2 as Loader2, IconRefresh as RefreshCw, IconShieldExclamation as ShieldAlert, IconUserX as UserX, IconFileAlert as FileWarning, IconX as X, IconClipboardList as ClipboardList } from '@tabler/icons-react'
import { useClubCtx } from '@/components/club/club-session-context'
import { useBreadcrumb } from '@/components/shared/breadcrumb-context'
import { STATUS_CONFIG, FED_STATUS_CONFIG, AVAILABILITY_OPTIONS } from '@/components/club/brand'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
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
  last5Responses: AvailabilityResponse[]
  allResponses: AvailabilityResponse[]
}

type DashboardData = {
  clubInfo: ClubInfo
  upcomingEvents: ClubEvent[]
  todayEvents: ClubEvent[]
  statusCounts: Record<string, number>
  fedAlerts: FedAlert[]
  availabilityBlocks: AvailabilityBlock[]
  totalPlayers: number
  rpeCheckins: { rpe: number; logged_at: string }[]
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

function formatEventTime(startsAt: string): string {
  const d = new Date(startsAt)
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

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-2xl bg-[#E7EAE6]', className)} />
  )
}

// ─── Stat Pill ────────────────────────────────────────────────────────────────

function StatPill({
  value,
  label,
  color,
  bg,
}: {
  value: number
  label: string
  color: string
  bg: string
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-3 text-center"
      style={{ background: bg }}
    >
      <span className="text-[20px] font-black leading-none" style={{ color }}>{value}</span>
      <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color, opacity: 0.7 }}>{label}</span>
    </div>
  )
}

// ─── Event Row ────────────────────────────────────────────────────────────────

function EventRow({ event, slug }: { event: ClubEvent; slug: string }) {
  const cfg = getEventConfig(event.type)
  const countdown = formatCountdown(event.starts_at)

  return (
    <Link
      href={`/club/${slug}/calendario`}
      className="group flex items-center gap-3 rounded-xl px-4 py-3.5 transition-colors hover:bg-[#FAFBF8]"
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
        <p className="truncate text-[14px] font-bold text-[#0C0E0C]">{event.title}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-[12px] text-[#667069]">{cap(formatEventTime(event.starts_at))}</span>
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

      <ChevronRight className="size-4 shrink-0 text-[#e0dfda] transition-colors group-hover:text-[#8A928C]" />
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
        'rounded-2xl border border-[#E7EAE6] bg-white',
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

function AvailabilityArc({ stats }: { stats: AvailabilityStats }) {
  const pct = stats.total > 0
    ? Math.round((stats.disponible / stats.total) * 100)
    : 0

  const r = 28
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ

  const color = pct >= 70 ? '#22c55e' : pct >= 40 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative flex size-[72px] items-center justify-center">
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
        <circle cx={36} cy={36} r={r} fill="none" stroke="#E7EAE6" strokeWidth={6} />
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

// ─── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  icon,
  label,
  value,
  sub,
  accent,
  alert = false,
  href,
  slug,
}: {
  icon: React.ReactNode
  label: string
  value: number | string
  sub: string
  accent: string
  alert?: boolean
  href?: string
  slug: string
}) {
  const inner = (
    <div
      className={cn(
        'group flex flex-col gap-3 rounded-2xl border p-4 transition-all',
        alert
          ? 'border-[#fde68a] bg-[#fffbeb] hover:shadow-[0_2px_12px_rgba(234,179,8,0.15)]'
          : 'border-[#E7EAE6] bg-white hover:shadow-[0_2px_12px_rgba(0,0,0,0.06)]',
      )}
    >
      <div className="flex items-start justify-between">
        <span
          className="flex size-9 items-center justify-center rounded-xl"
          style={{ background: alert ? '#fef3c7' : `${accent}18`, color: accent }}
        >
          {icon}
        </span>
        {href && (
          <ChevronRight className="size-4 text-[#e0dfda] transition-colors group-hover:text-[#8A928C]" />
        )}
      </div>
      <div>
        <p
          className="text-[28px] font-black leading-none"
          style={{ color: alert && Number(value) > 0 ? '#92400e' : '#0C0E0C' }}
        >
          {value}
        </p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-[#8A928C]">{label}</p>
        <p className="mt-0.5 text-[12px] text-[#667069]">{sub}</p>
      </div>
    </div>
  )

  if (href) {
    return <Link href={`/club/${slug}/${href}`}>{inner}</Link>
  }
  return inner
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
        const todayStart = new Date(now)
        todayStart.setHours(0, 0, 0, 0)
        const todayEnd = new Date(now)
        todayEnd.setHours(23, 59, 59, 999)

        const yearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)

        const [infoRes, eventsRes, todayEvRes, playersRes, fedRes, rpeRes] = await Promise.all([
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
          // Eventos de hoy
          supabase
            .from('club_events')
            .select('id, type, title, starts_at, ends_at, location, opponent, is_home, competition, squad_id, availability_window_opened')
            .eq('club_id', clubId)
            .gte('starts_at', todayStart.toISOString())
            .lte('starts_at', todayEnd.toISOString())
            .order('starts_at', { ascending: true }),
          // Status del plantel
          supabase
            .from('players')
            .select('player_status')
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
        const todayEvents = (todayEvRes.data ?? []) as ClubEvent[]

        // Conteo de status del plantel
        const statusCounts: Record<string, number> = {}
        const allPlayers = (playersRes.data ?? []) as { player_status: string }[]
        for (const p of allPlayers) {
          statusCounts[p.player_status] = (statusCounts[p.player_status] ?? 0) + 1
        }
        const totalPlayers = allPlayers.length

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
          return { event: ev, availability: av, last5Responses: responses.slice(0, 5), allResponses: responses }
        }

        const nextMatchEvent    = upcomingEvents.find((e) => e.type === 'partido') ?? null
        const nextTrainingEvent = upcomingEvents.find((e) => e.type === 'entrenamiento') ?? null
        const blocks = (await Promise.all([buildBlock(nextMatchEvent), buildBlock(nextTrainingEvent)]))
          .filter((b): b is AvailabilityBlock => b !== null && b.availability.total > 0)

        if (!cancelled) {
          setData({
            clubInfo,
            upcomingEvents,
            todayEvents,
            statusCounts,
            fedAlerts,
            availabilityBlocks: blocks,
            totalPlayers,
            rpeCheckins,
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
        <p className="text-[15px] font-semibold text-[#0C0E0C]">{error ?? 'Algo salió mal'}</p>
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

  const { upcomingEvents, todayEvents, statusCounts, fedAlerts, availabilityBlocks, totalPlayers, rpeCheckins } = data

  const disponibles = statusCounts.disponible ?? 0
  const lesionados = statusCounts.lesionado ?? 0
  const enRecuperacion = statusCounts.recuperacion ?? 0
  const suspendidos = statusCounts.suspendido ?? 0
  const bajas = lesionados + enRecuperacion + suspendidos

  // Alertas críticas (jugadores con ficha vencida en ≤7 días)
  const criticalFed = fedAlerts.filter((f) => fedDaysLeft(f.federation_expiry) <= 7)
  const warningFed  = fedAlerts.filter((f) => fedDaysLeft(f.federation_expiry) > 7)

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div
      className="flex flex-col gap-5 px-5 py-6 pb-12 md:px-6"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >

      {/* ── Header saludo ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[22px] font-black leading-tight text-[#0C0E0C]">
            {greeting}, {firstName}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#667069]">{dateLabel}</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          disabled={refreshing}
          className="flex size-9 items-center justify-center rounded-xl border border-[#E7EAE6] bg-white text-[#667069] transition-colors hover:bg-[#FAFBF8] hover:text-[#0C0E0C] disabled:opacity-40"
          aria-label="Actualizar"
        >
          <RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
        </button>
      </div>

      {/* ── Agenda de hoy ────────────────────────────────────────────────────── */}
      {todayEvents.length > 0 && (
        <div>
          {/* Banner de evento activo */}
          {todayEvents.map((event) => {
            const cfg = getEventConfig(event.type)
            const countdown = formatCountdown(event.starts_at)
            return (
              <Link
                key={event.id}
                href={`/club/${slug}/calendario`}
                className="group mb-3 flex items-center justify-between gap-4 overflow-hidden rounded-2xl p-5 transition-all last:mb-0"
                style={{
                  background: `#1a3829`,
                  boxShadow: '0 4px 24px rgba(42,107,74,0.2)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest"
                      style={{ background: cfg.bg, color: cfg.color }}
                    >
                      {cfg.label}
                    </span>
                    {countdown.urgent && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-[#72e0a0]">
                        <Circle className="size-1.5 fill-[#72e0a0]" />
                        AHORA
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[17px] font-black text-white">{event.title}</p>
                  {event.opponent && (
                    <p className="mt-0.5 text-[13px] text-[#72e0a0]/80">
                      vs. {event.opponent} · {event.is_home ? 'Local' : 'Visitante'}
                    </p>
                  )}
                  {event.location && (
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-white/50">
                      <MapPin className="size-3" />
                      {event.location}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className="text-[24px] font-black leading-none"
                    style={{ color: countdown.urgent ? '#72e0a0' : '#ffffff' }}
                  >
                    {countdown.label}
                  </span>
                  <span className="text-[11px] font-medium text-white/40">
                    {format(new Date(event.starts_at), 'HH:mm')}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {/* ── Métricas del plantel ──────────────────────────────────────────── */}
      <div>
        <SectionHeader title="Estado del plantel" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard
            icon={<Users className="size-5" strokeWidth={1.75} />}
            label="Jugadores"
            value={totalPlayers}
            sub={`${disponibles} disponibles hoy`}
            accent="#2a6b4a"
            href="plantel"
            slug={slug}
          />
          <MetricCard
            icon={<Zap className="size-5" strokeWidth={1.75} />}
            label="Disponibles"
            value={disponibles}
            sub={totalPlayers > 0 ? `${Math.round((disponibles / totalPlayers) * 100)}% del plantel` : '—'}
            accent="#16a34a"
            href="plantel"
            slug={slug}
          />
          <MetricCard
            icon={<AlertTriangle className="size-5" strokeWidth={1.75} />}
            label="Bajas"
            value={bajas}
            sub={bajas === 0 ? 'Plantel completo' : `${lesionados} lesionados · ${suspendidos} susp.`}
            accent={bajas > 0 ? '#dc2626' : '#2a6b4a'}
            alert={bajas > 0}
            href="plantel"
            slug={slug}
          />
          <MetricCard
            icon={<Shield className="size-5" strokeWidth={1.75} />}
            label="Fichas vencen"
            value={fedAlerts.length}
            sub={fedAlerts.length === 0 ? 'Todo al día' : `${criticalFed.length} críticas esta semana`}
            accent={criticalFed.length > 0 ? '#dc2626' : fedAlerts.length > 0 ? '#d97706' : '#2a6b4a'}
            alert={criticalFed.length > 0}
            href="plantel"
            slug={slug}
          />
        </div>
      </div>

      {/* ── Pulso del plantel (RPE) ───────────────────────────────────────── */}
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
                <p className="text-[14px] font-bold text-[#0C0E0C]">Todavía sin datos de esfuerzo</p>
                <p className="mt-0.5 text-[12px] text-[#667069]">
                  Cuando los jugadores respondan el check-in de RPE después de los eventos, vas a ver acá el promedio del plantel y su evolución.
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* ── Semáforo del plantel ──────────────────────────────────────────── */}
      {totalPlayers > 0 && (
        <Card noPad>
          <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-[#f0f9f4]">
                <TrendingUp className="size-3.5 text-[#2a6b4a]" />
              </div>
              <span className="text-[14px] font-bold text-[#0C0E0C]">Semáforo del plantel</span>
            </div>
            <Link
              href={`/club/${slug}/plantel`}
              className="text-[12px] font-semibold text-[#2a6b4a] hover:underline"
            >
              Ver todos →
            </Link>
          </div>
          <div className="grid grid-cols-4 divide-x divide-[#E7EAE6] sm:grid-cols-7">
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <div key={key} className="flex flex-col items-center gap-1 px-1.5 py-4 text-center">
                <span
                  className="text-[20px] font-black leading-none"
                  style={{ color: cfg.color }}
                >
                  {statusCounts[key] ?? 0}
                </span>
                <span
                  className="text-[9px] font-bold uppercase leading-tight tracking-wide"
                  style={{ color: cfg.color, opacity: 0.7 }}
                >
                  {cfg.label}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Disponibilidad: próximo partido y entrenamiento (conviven) ─────── */}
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
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[#F3F5F2]">
                <CalendarDays className="size-6 text-[#8A928C]" strokeWidth={1.5} />
              </div>
              <p className="text-[14px] font-semibold text-[#0C0E0C]">Sin eventos en los próximos 14 días</p>
              <p className="text-[12px] text-[#667069]">Creá un evento desde el calendario para empezar.</p>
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
            <div className="divide-y divide-[#F3F5F2]">
              {upcomingEvents.slice(0, 6).map((event) => (
                <EventRow key={event.id} event={event} slug={slug} />
              ))}
            </div>
            {upcomingEvents.length > 6 && (
              <div className="border-t border-[#F3F5F2] px-4 py-3">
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

      {/* ── Alertas de ficha federativa ─────────────────────────────────────── */}
      {fedAlerts.length > 0 && (
        <div>
          <SectionHeader
            title="Alertas de ficha"
            action={
              <Link
                href={`/club/${slug}/plantel`}
                className="text-[12px] font-semibold text-[#2a6b4a] hover:underline"
              >
                Ver plantel →
              </Link>
            }
          />
          <Card noPad>
            <div className="divide-y divide-[#F3F5F2]">
              {criticalFed.map((f) => {
                const days = fedDaysLeft(f.federation_expiry)
                return (
                  <div key={f.player_id} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fee2e2] text-[11px] font-black text-[#dc2626]">
                      {initials(f.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0C0E0C]">{f.full_name}</p>
                      <p className="text-[12px] text-[#dc2626]">
                        {days === 0 ? 'Vence hoy' : days < 0 ? 'Ficha vencida' : `Vence en ${days}d`}
                      </p>
                    </div>
                    <ShieldAlert className="size-4 shrink-0 text-[#dc2626]" />
                  </div>
                )
              })}
              {warningFed.map((f) => {
                const days = fedDaysLeft(f.federation_expiry)
                return (
                  <div key={f.player_id} className="flex items-center gap-3 px-4 py-3.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#fef3c7] text-[11px] font-black text-[#92400e]">
                      {initials(f.full_name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0C0E0C]">{f.full_name}</p>
                      <p className="text-[12px] text-[#92400e]">Vence en {days}d · {format(new Date(f.federation_expiry), 'd MMM', { locale: es })}</p>
                    </div>
                    <FileWarning className="size-4 shrink-0 text-[#d97706]" />
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ── Estado vacío global ─────────────────────────────────────────────── */}
      {totalPlayers === 0 && upcomingEvents.length === 0 && (
        <Card>
          <div className="flex flex-col items-center gap-4 py-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-[#f0f9f4]">
              <Users className="size-8 text-[#2a6b4a]" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-[17px] font-black text-[#0C0E0C]">El panel está listo</p>
              <p className="mt-1 max-w-[280px] text-[13px] leading-5 text-[#667069]">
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
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-5 text-[13px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8]"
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
  const { event, availability, last5Responses, allResponses } = block
  const cfg = getEventConfig(event.type)
  const isPartido = event.type === 'partido'
  const dateStr = format(new Date(event.starts_at), 'd MMM', { locale: es })

  return (
    <>
      <Card noPad>
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg" style={{ background: cfg.bg }}>
              <CheckCircle2 className="size-3.5" style={{ color: cfg.color }} />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#0C0E0C]">Disponibilidad · {cfg.label}</p>
              <p className="text-[11px] text-[#667069]">
                {event.title}{isPartido && event.opponent ? ` vs. ${event.opponent}` : ''}{' · '}{dateStr}
              </p>
            </div>
          </div>
          {/* En el partido lo que el coach quiere hacer desde acá es armar la
              convocatoria, no mirar el evento: va como acción principal. */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/club/${slug}/calendario`}
              className="text-[12px] font-semibold text-[#667069] hover:underline"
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

        <div className="grid grid-cols-1 gap-0 sm:grid-cols-2">
          {/* Col izquierda: arco + stats + total */}
          <div className="flex flex-col items-center gap-4 border-b border-[#E7EAE6] px-5 py-5 sm:border-b-0 sm:border-r">
            <AvailabilityArc stats={availability} />
            <div className="w-full space-y-1.5">
              {AVAILABILITY_OPTIONS.map((opt) => {
                const count = (availability as Record<string, number>)[opt.value] ?? 0
                return (
                  <div key={opt.value} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <opt.icon className="size-3.5 shrink-0" style={{ color: opt.color }} stroke={1.75} />
                      <span className="text-[12px] text-[#667069]">{opt.label}</span>
                    </div>
                    <span className="text-[13px] font-black" style={{ color: count > 0 ? opt.color : '#8A928C' }}>
                      {count}
                    </span>
                  </div>
                )
              })}
              <div className="flex items-center justify-between border-t border-[#E7EAE6] pt-1.5">
                <span className="text-[12px] text-[#667069]">Sin respuesta</span>
                <span className="text-[13px] font-black text-[#8A928C]">{availability.sin_respuesta}</span>
              </div>
            </div>
            <div className="w-full rounded-xl bg-[#f0f9f4] px-4 py-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#2a6b4a]">{isPartido ? 'Total convocados' : 'Total plantel'}</span>
                <span className="text-[18px] font-black text-[#2a6b4a]">{availability.total}</span>
              </div>
            </div>
          </div>

          {/* Col derecha: últimas respuestas */}
          <div className="flex flex-col gap-0 px-5 py-5">
            <p className="mb-3 text-[11px] font-black uppercase tracking-widest text-[#b7b6b1]">Últimas respuestas</p>
            {last5Responses.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-6">
                <p className="text-[12px] text-[#8A928C]">Sin respuestas todavía</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {last5Responses.map((r, i) => {
                  const opt = AVAILABILITY_OPTIONS.find((o) => o.value === r.availability_declared)
                  return (
                    <div key={i} className="flex items-center gap-2.5">
                      <span
                        className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-black"
                        style={{ background: opt?.bg ?? '#f3f4f6', color: opt?.color ?? '#6b7280' }}
                      >
                        {r.player_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-bold text-[#0C0E0C]">{r.player_name}</p>
                      </div>
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black"
                        style={{ background: opt?.bg ?? '#F2F4F3', color: opt?.color ?? '#667069' }}
                      >
                        {opt?.icon && <opt.icon className="size-3 shrink-0" stroke={1.75} />}
                        {opt?.label ?? r.availability_declared}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
            {allResponses.length > 0 && (
              <button
                type="button"
                onClick={() => setShowDetail(true)}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2a6b4a]/20 bg-[#f0f9f4] py-2.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#e6f4ed]"
              >
                <Users className="size-3.5" />
                Ver detalle completo ({allResponses.length})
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

type AvailabilityFilterTab = 'todos' | 'disponibles' | 'bajas' | 'sin_respuesta'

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

  const POSITIVE = ['disponible', 'disponible_restriccion']
  const NEGATIVE = ['lesionado', 'recuperacion', 'suspendido', 'ausente', 'no_disponible']

  const filtered = responses.filter((r) => {
    if (tab === 'todos') return true
    if (tab === 'disponibles') return POSITIVE.includes(r.availability_declared)
    if (tab === 'bajas') return NEGATIVE.includes(r.availability_declared)
    if (tab === 'sin_respuesta') return !r.availability_declared
    return true
  })

  const tabs: { value: AvailabilityFilterTab; label: string; count: number }[] = [
    { value: 'todos', label: 'Todos', count: responses.length },
    { value: 'disponibles', label: 'Disponibles', count: responses.filter((r) => POSITIVE.includes(r.availability_declared)).length },
    { value: 'bajas', label: 'Bajas', count: responses.filter((r) => NEGATIVE.includes(r.availability_declared)).length },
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
        className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-[#E7EAE6] bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div>
            <p className="text-[16px] font-black text-[#0C0E0C]">Detalle de disponibilidad</p>
            <p className="text-[11px] text-[#667069]">
              {event.title}
              {event.opponent && ` vs. ${event.opponent}`}
              {' · '}
              {format(new Date(event.starts_at), "d MMM", { locale: es })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#E7EAE6] hover:text-[#0C0E0C]"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#E7EAE6] px-5 pt-3 pb-0">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              className={cn(
                'flex items-center gap-1.5 rounded-t-lg px-3 py-2 text-[12px] font-bold transition-colors',
                tab === t.value
                  ? 'border-b-2 border-[#2a6b4a] text-[#2a6b4a]'
                  : 'text-[#667069] hover:text-[#0C0E0C]',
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
              <Users className="size-8 text-[#8A928C]" strokeWidth={1.5} />
              <p className="text-[13px] text-[#667069]">Sin respuestas en esta categoría</p>
            </div>
          ) : (
            <div className="divide-y divide-[#F3F5F2]">
              {filtered.map((r, i) => {
                const opt = AVAILABILITY_OPTIONS.find((o) => o.value === r.availability_declared)
                return (
                  <div key={i} className="flex items-center gap-3 px-5 py-3.5">
                    {/* Avatar */}
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[12px] font-black"
                      style={{ background: opt?.bg ?? '#f3f4f6', color: opt?.color ?? '#6b7280' }}
                    >
                      {r.player_name.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0C0E0C]">{r.player_name}</p>
                      {r.availability_declared_at && (
                        <p className="text-[11px] text-[#b7b6b1]">
                          {format(new Date(r.availability_declared_at), "d MMM · HH:mm", { locale: es })}
                        </p>
                      )}
                    </div>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
                      style={{ background: opt?.bg ?? '#F2F4F3', color: opt?.color ?? '#667069' }}
                    >
                      {opt?.icon && <opt.icon className="size-3 shrink-0" stroke={1.75} />}
                      {opt?.label ?? r.availability_declared}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E7EAE6] px-5 py-4">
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
