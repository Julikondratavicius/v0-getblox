'use client'

import * as React from 'react'
import Link from 'next/link'
import { IconAlertTriangle as AlertTriangle, IconBook as BookOpen, IconPlus as Plus, IconTrendingUp as TrendingUp, IconUsers as Users, IconBolt as Zap, IconClock as Clock, IconRefresh as RefreshCw } from '@tabler/icons-react'
import { listClientsByTrainer, type ClientRow as SupabaseClientRow } from '@/lib/supabase/clientsRepo'
import { listLastSessionPerClient, listRecentComments, listRpeSessions, type ClientLastSession, type RpeDataPoint } from '@/lib/supabase/sessionLogsRepo'
import { listExpiringAssignments, type ExpiringAssignment } from '@/lib/supabase/routinesRepo'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
import { AthleteCommentsFeed } from '@/components/shared/athlete-comments-feed'
import { normalizeComment, sortByRecent, COMMENTS_MAX_ITEMS, type AthleteComment } from '@/lib/feedback/athlete-comments'
import { useSplashGate } from '@/lib/ui/splash-gate'
import { SIN_REGISTRO_DIAS } from '@/lib/intelligence/thresholds'
import { useCoach } from '@/components/blox-admin/coach-context'

const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

// ── Helpers ──────────────────────────────────────────────────────────────────

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24))
}

function formatRelativeDate(iso: string): string {
  const d = daysSince(iso)
  if (d === 0) return 'Hoy'
  if (d === 1) return 'Ayer'
  if (d < 7) return `Hace ${d} días`
  return `Hace ${Math.floor(d / 7)} sem.`
}

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  const a = p[0]?.[0] ?? ''
  const b = p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : ''
  return (a + b).toUpperCase() || '?'
}

const AVATAR_COLORS = [
  { bg: '#f0fdf4', color: '#166534' },
  { bg: '#eff6ff', color: '#1d4ed8' },
  { bg: '#fdf4ff', color: '#7e22ce' },
  { bg: '#fff7ed', color: '#9a3412' },
  { bg: '#f0fdfa', color: '#0f766e' },
  { bg: '#fef2f2', color: '#991b1b' },
  { bg: '#f8fafc', color: '#334155' },
]

function avatarColor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!
}

// ── Componente ───────────────────────────────────────────────────────────────

type ClientSummary = {
  id: string
  name: string
  lastSession: ClientLastSession | undefined
}

export function BloxAdminDashboardClient() {
  const { trainerId, supabase, name: coachName } = useCoach()
  const [clients, setClients] = React.useState<SupabaseClientRow[]>([])
  const [sessionMap, setSessionMap] = React.useState<Map<string, ClientLastSession>>(new Map())
  const [expiring, setExpiring] = React.useState<ExpiringAssignment[]>([])
  const [rpeSessions, setRpeSessions] = React.useState<RpeDataPoint[]>([])
  const [comments, setComments] = React.useState<AthleteComment[]>([])
  const [loading, setLoading] = React.useState(true)

  // El splash de carga espera a que esto termine, así al levantarse ya se ve
  // el dashboard en vez de las tarjetas en skeleton.
  useSplashGate(!loading)

  React.useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      listClientsByTrainer(supabase, trainerId),
      listExpiringAssignments(supabase, trainerId, 7),
    ])
      .then(async ([rows, expiringRows]) => {
        if (cancelled) return
        setClients(rows)
        setExpiring(expiringRows)
        if (rows.length === 0) { setLoading(false); return }
        const ids = rows.map((r) => r.id)
        // Última sesión por atleta + pulso de esfuerzo (RPE) + lo que
        // escribieron al cerrar la sesión, en paralelo.
        const [sessions, rpe, commentRows] = await Promise.all([
          listLastSessionPerClient(supabase, ids).catch(() => [] as ClientLastSession[]),
          listRpeSessions(supabase, ids).catch(() => [] as RpeDataPoint[]),
          listRecentComments(supabase, ids).catch(() => []),
        ])
        if (!cancelled) {
          setSessionMap(new Map(sessions.map((s) => [s.client_id, s])))
          setRpeSessions(rpe)

          // El nombre y la foto ya los tenemos de `clients`: no hace falta join.
          const clientById = new Map(rows.map((r) => [r.id, r]))
          setComments(
            sortByRecent(
              commentRows.flatMap((row) => {
                const comment = normalizeComment(row.comments)
                const client = clientById.get(row.client_id)
                if (!comment || !client) return []
                return [{
                  id: `sl-${row.id}`,
                  client_id: row.client_id,
                  athlete_name: client.name?.trim() || 'Atleta',
                  avatar_url: client.avatar_url,
                  at: row.logged_at,
                  comment,
                  rpe: row.rpe,
                  duration_minutes: row.duration_minutes,
                  // El bienestar solo lo carga el Pulse del calendario de club.
                  feeling: null,
                  source: 'routine' as const,
                  event_title: null,
                  whatsapp: client.whatsapp || null,
                }]
              }),
            ).slice(0, COMMENTS_MAX_ITEMS),
          )
        }
        if (!cancelled) setLoading(false)
      })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [trainerId, supabase])

  // ── Métricas ────────────────────────────────────────────────────────────
  const totalClients = clients.length

  const activeThisWeek = React.useMemo(
    () => [...sessionMap.values()].filter((s) => daysSince(s.last_logged_at) < SIN_REGISTRO_DIAS).length,
    [sessionMap],
  )

  const atRisk = React.useMemo(
    () => clients.filter((c) => {
      const s = sessionMap.get(c.id)
      if (!s) return true // nunca entrenó
      return daysSince(s.last_logged_at) >= SIN_REGISTRO_DIAS
    }).length,
    [clients, sessionMap],
  )

  const totalSessions = React.useMemo(
    () => [...sessionMap.values()].reduce((acc, s) => acc + s.total_sessions, 0),
    [sessionMap],
  )

  // Últimas 5 sesiones (clientes ordenados por última actividad)
  const recentActivity: ClientSummary[] = React.useMemo(() => {
    return clients
      .map((c) => ({ id: c.id, name: c.name, lastSession: sessionMap.get(c.id) }))
      .filter((x) => x.lastSession != null)
      .sort((a, b) =>
        new Date(b.lastSession!.last_logged_at).getTime() -
        new Date(a.lastSession!.last_logged_at).getTime(),
      )
      .slice(0, 5)
  }, [clients, sessionMap])

  const greetingHour = new Date().getHours()
  const greeting =
    greetingHour < 12 ? 'Buenos días' : greetingHour < 19 ? 'Buenas tardes' : 'Buenas noches'
  const firstName = coachName?.split(' ')[0] ?? 'profe'

  return (
    <div className="p-6" style={font}>
      {/* Saludo */}
      <div className="mb-6">
        <h1 className="text-[24px] font-medium text-[#0A0A0A]">
          {greeting}, {firstName}
        </h1>
        <p className="mt-0.5 text-[14px] text-[#9ca3af]">
          {new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
      </div>

      {/* Tarjetas de métricas */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-lg border border-[#E5E5E5] bg-[#f7f7f5]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <MetricCard
            icon={<Users className="size-5" strokeWidth={1.75} />}
            label="Atletas"
            value={totalClients}
            sub={totalClients === 0 ? 'Agregá tu primer atleta' : `${totalClients} en seguimiento`}
            accent="#2a6b4a"
          />
          <MetricCard
            icon={<Zap className="size-5" strokeWidth={1.75} />}
            label="Entrenando esta semana"
            value={activeThisWeek}
            sub={totalClients > 0 ? `${Math.round((activeThisWeek / Math.max(totalClients, 1)) * 100)}% de tus atletas` : '—'}
            accent="#0d9488"
          />
          <MetricCard
            icon={<TrendingUp className="size-5" strokeWidth={1.75} />}
            label="Sesiones registradas"
            value={totalSessions}
            sub="desde la app de atletas"
            accent="#7c3aed"
          />
          <MetricCard
            icon={<AlertTriangle className="size-5" strokeWidth={1.75} />}
            label="En riesgo"
            value={atRisk}
            sub={atRisk > 0 ? `Más de ${SIN_REGISTRO_DIAS} días sin entrenar` : 'Todo en orden'}
            accent={atRisk > 0 ? '#b45309' : '#2a6b4a'}
            highlight={atRisk > 0}
          />
        </div>
      )}

      {/* Pulso de tus atletas (RPE agregado desde la app de atletas) */}
      {!loading && totalClients > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            Pulso de tus atletas
          </h2>
          {rpeSessions.length > 0 ? (
            <RpeTrendChart
              sessions={rpeSessions}
              title="Esfuerzo promedio (RPE)"
              aggregate
              showYear
            />
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-[#E5E5E5] bg-white p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#f0f9f4]">
                <TrendingUp className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[#0A0A0A]">Todavía sin datos de esfuerzo</p>
                <p className="mt-0.5 text-[12px] text-[#9ca3af]">
                  Cuando tus atletas registren el RPE de sus sesiones desde la app, vas a ver acá el promedio y su evolución.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Lo que dicen los atletas — comentarios que dejaron al cerrar la sesión */}
      {!loading && totalClients > 0 && (
        <AthleteCommentsFeed
          className="mt-8"
          title="Lo que dicen tus atletas"
          items={comments}
          profileHref={(item) => `/blox/admin/clientes/${item.client_id}`}
        />
      )}

      {/* Acciones rápidas */}
      <div className="mt-8">
        <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          Acciones rápidas
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/blox/admin/rutinas/nueva"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nueva rutina
          </Link>
          <Link
            href="/blox/admin/clientes"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-5 text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
          >
            <Users className="size-4" strokeWidth={2} />
            Ver atletas
          </Link>
          {atRisk > 0 && (
            <Link
              href="/blox/admin/clientes?filter=riesgo"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-5 text-[14px] font-semibold text-[#92400e] transition-colors hover:bg-[#fef3c7]"
            >
              <AlertTriangle className="size-4" strokeWidth={2} />
              {atRisk} {atRisk === 1 ? 'atleta' : 'atletas'} en riesgo
            </Link>
          )}
        </div>
      </div>

      {/* Alertas: rutinas por vencer */}
      {!loading && expiring.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            Rutinas por vencer
          </h2>
          <div className="overflow-hidden rounded-lg border border-[#fde68a] bg-[#fffbeb]">
            {expiring.map((e, i) => (
              <div
                key={`${e.clientId}-${e.routineName}`}
                className={`flex items-center gap-3 px-5 py-3.5 ${i < expiring.length - 1 ? 'border-b border-[#fef3c7]' : ''}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fef3c7]">
                  <Clock className="size-4 text-[#92400e]" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-[#92400e]">{e.clientName}</p>
                  <p className="text-[12px] text-[#a16207]">
                    {e.routineName} ·{' '}
                    {e.daysLeft <= 0
                      ? 'Vencida'
                      : e.daysLeft === 1
                      ? 'Vence mañana'
                      : `Vence en ${e.daysLeft} días`}
                  </p>
                </div>
                <Link
                  href={`/blox/admin/clientes/${e.clientId}`}
                  className="shrink-0 flex items-center gap-1 text-[12px] font-semibold text-[#92400e] hover:underline"
                >
                  <RefreshCw className="size-3.5" />
                  Renovar
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actividad reciente */}
      {recentActivity.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-[#9ca3af]">
            Actividad reciente
          </h2>
          <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
            {recentActivity.map((item, i) => {
              const ac = avatarColor(item.id)
              const s = item.lastSession!
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-4 px-5 py-3.5 ${i < recentActivity.length - 1 ? 'border-b border-[#f3f4f6]' : ''}`}
                >
                  <span
                    className="flex size-9 shrink-0 items-center justify-center rounded-full"
                    style={{ background: ac.bg, color: ac.color }}
                  >
                    <span className="text-[12px] font-bold leading-none">{initials(item.name)}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-[#111827]">{item.name}</p>
                    <p className="text-[12px] text-[#9ca3af]">
                      Entrenó {formatRelativeDate(s.last_logged_at).toLowerCase()}
                      {s.last_rpe !== null && ` · RPE ${s.last_rpe}`}
                    </p>
                  </div>
                  <Link
                    href={`/blox/admin/clientes/${item.id}`}
                    className="shrink-0 text-[12px] font-medium text-[#2a6b4a] hover:underline"
                  >
                    Ver perfil
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Estado vacío — sin clientes */}
      {!loading && totalClients === 0 && (
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <div className="flex size-16 items-center justify-center rounded-lg bg-[#f0f9f4]">
            <BookOpen className="size-8 text-[#2a6b4a]" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[17px] font-semibold text-[#0A0A0A]">
              Todo listo para arrancar
            </p>
            <p className="mt-1 max-w-xs text-[14px] text-[#9ca3af]">
              Agregá tu primer atleta para empezar a asignar rutinas y hacer seguimiento.
            </p>
          </div>
          <Link
            href="/blox/admin/clientes"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Agregar primer atleta
          </Link>
        </div>
      )}
    </div>
  )
}

// ── MetricCard ────────────────────────────────────────────────────────────────

function MetricCard({
  icon,
  label,
  value,
  sub,
  accent,
  highlight = false,
}: {
  icon: React.ReactNode
  label: string
  value: number
  sub: string
  accent: string
  highlight?: boolean
}) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-lg border p-5 transition-shadow hover:shadow-sm ${
        highlight ? 'border-[#fde68a] bg-[#fffbeb]' : 'border-[#E5E5E5] bg-white'
      }`}
    >
      <span style={{ color: accent }}>{icon}</span>
      <div>
        <p className="text-[28px] font-bold leading-none text-[#0A0A0A]">{value}</p>
        <p className="mt-1 text-[12px] font-semibold uppercase tracking-wider text-[#9ca3af]">
          {label}
        </p>
        <p className="mt-0.5 text-[12px] text-[#9ca3af]">{sub}</p>
      </div>
    </div>
  )
}
