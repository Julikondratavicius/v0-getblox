import { notFound } from 'next/navigation'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import { WeeklySessionsChart } from '@/components/client-app/weekly-sessions-chart'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
import { IconCircleCheck as CheckCircle2, IconClock as Clock, IconTrendingUp as TrendingUp, IconBarbell as Dumbbell, IconAward as Award, IconCalendarMonth as CalendarDays } from '@tabler/icons-react'// Ventana de historial que se le muestra al atleta (en meses).
const VISIBLE_MONTHS = 6

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateLong(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function formatDateMonth(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  })
}

function formatDuration(min: number) {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function monthKey(iso: string) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function groupByMonth(sessions: SessionLogRow[]): { month: string; items: SessionLogRow[] }[] {
  const groups: { month: string; items: SessionLogRow[] }[] = []
  for (const s of sessions) {
    const key = monthKey(s.logged_at)
    const last = groups[groups.length - 1]
    if (last && last.month === key) last.items.push(s)
    else groups.push({ month: key, items: [s] })
  }
  return groups
}

// ─── RPE color ────────────────────────────────────────────────────────────────

function rpeColor(rpe: number): { text: string; bg: string; label: string } {
  if (rpe <= 3) return { text: 'var(--app-accent)', bg: 'var(--app-accent-soft)', label: 'Fácil' }
  if (rpe <= 5) return { text: '#3b82f6', bg: '#eff6ff', label: 'Moderado' }
  if (rpe <= 7) return { text: '#f59e0b', bg: '#fffbeb', label: 'Exigente' }
  return { text: '#ef4444', bg: '#fef2f2', label: 'Máximo' }
}

function RpeTrend({ sessions }: { sessions: SessionLogRow[] }) {
  const entries = sessions.filter((s) => s.rpe != null)
  if (entries.length < 2) return null

  return (
    <div className="px-4 pb-5">
      <RpeTrendChart
        sessions={entries.map((s) => ({ id: s.id, rpe: s.rpe!, logged_at: s.logged_at }))}
        title="Tendencia RPE"
        showFilter
      />
    </div>
  )
}

// ─── Session item ─────────────────────────────────────────────────────────────

function SessionItem({ s, isLast }: { s: SessionLogRow; isLast: boolean }) {
  const exList = Array.isArray(s.exercises_completed) ? s.exercises_completed : []
  const rpe = s.rpe
  const isCalendar = s.source === 'calendar'
  const title = isCalendar ? (s.event_title ?? 'Entrenamiento del calendario') : null

  return (
    <div className="flex gap-3">
      {/* Timeline column */}
      <div className="flex flex-col items-center">
        <div
          className="flex size-8 shrink-0 items-center justify-center rounded-full"
          style={{ background: isCalendar ? 'var(--app-accent-soft)' : '#1a3829' }}
        >
          {isCalendar
            ? <CalendarDays className="size-4 text-(color:--app-accent-fg)" strokeWidth={2} />
            : <CheckCircle2 className="size-4 text-white" strokeWidth={2} />}
        </div>
        {!isLast && (
          <div className="mt-1 w-px flex-1 bg-(--app-border)" style={{ minHeight: 24 }} />
        )}
      </div>

      {/* Content */}
      <div className={`min-w-0 flex-1 ${isLast ? '' : 'pb-4'}`}>
        <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[13px] font-bold capitalize text-(color:--app-text)">
                {title ?? formatDateLong(s.logged_at)}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                {isCalendar && (
                  <span className="flex items-center gap-1 rounded-full bg-(--app-accent-soft) px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-(color:--app-accent-fg)">
                    Pulse calendario
                  </span>
                )}
                {isCalendar && (
                  <span className="text-[11px] capitalize text-(color:--app-text-muted)">{formatDateLong(s.logged_at)}</span>
                )}
                {s.duration_minutes != null && (
                  <span className="flex items-center gap-1 text-[11px] text-(color:--app-text-muted)">
                    <Clock className="size-3" strokeWidth={1.75} />
                    {formatDuration(s.duration_minutes)}
                  </span>
                )}
                {exList.length > 0 && (
                  <span className="flex items-center gap-1 text-[11px] text-(color:--app-text-muted)">
                    <Dumbbell className="size-3" strokeWidth={1.75} />
                    {exList.length} ejercicios
                  </span>
                )}
              </div>
            </div>
            {rpe != null && (
              <div
                className="flex shrink-0 flex-col items-center rounded-xl px-2.5 py-1.5"
                style={{ background: rpeColor(rpe).bg }}
              >
                <span className="text-[14px] font-black" style={{ color: rpeColor(rpe).text }}>
                  {rpe}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: rpeColor(rpe).text }}>
                  RPE
                </span>
              </div>
            )}
          </div>

          {/* Comment */}
          {s.comments && (
            <div className="border-t border-(color:--app-surface-3) px-4 py-3">
              <p className="text-[12px] italic leading-snug text-(color:--app-text-muted)">"{s.comments}"</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function ClientHistorialPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getClientAppData(token)
  if (!data) notFound()

  const { recentSessions } = data

  // ── Ventana visible: últimos 6 meses ──────────────────────────────────────
  // Regla simple para acotar el historial. Stats, charts y lista usan esta
  // misma ventana para que todo sea consistente.
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - VISIBLE_MONTHS)
  const sessions = recentSessions.filter((s) => new Date(s.logged_at) >= cutoff)
  const hasOlder = sessions.length < recentSessions.length

  // ── Stats generales ────────────────────────────────────────────────────────
  const withRpe = sessions.filter((s) => s.rpe != null)
  const avgRpe = withRpe.length
    ? Math.round(withRpe.reduce((n, s) => n + (s.rpe ?? 0), 0) / withRpe.length * 10) / 10
    : null
  const totalMinutes = sessions
    .filter((s) => s.duration_minutes != null)
    .reduce((n, s) => n + (s.duration_minutes ?? 0), 0)

  const grouped = groupByMonth(sessions)

  return (
    <div
      className="min-h-screen pb-8"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-6 pt-10"
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">Historial</p>
        <h1 className="mt-1 text-[26px] font-black text-(color:--app-text)">Mis sesiones</h1>
      </div>

      {/* ── Stats rápidas ────────────────────────────────────────────────────── */}
      {sessions.length > 0 && (
        <div className="px-4 pb-5">
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center gap-1 rounded-lg border border-(color:--app-border) bg-(--app-surface) py-4">
              <Dumbbell className="size-5 text-(color:--app-accent-fg)" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-(color:--app-text)">{sessions.length}</p>
              <p className="text-[10px] font-medium text-(color:--app-text-muted)">sesiones</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-lg border border-(color:--app-border) bg-(--app-surface) py-4">
              <Award className="size-5 text-(color:--app-accent-fg)" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-(color:--app-text)">
                {avgRpe != null ? avgRpe : '—'}
              </p>
              <p className="text-[10px] font-medium text-(color:--app-text-muted)">RPE prom.</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-lg border border-(color:--app-border) bg-(--app-surface) py-4">
              <TrendingUp className="size-5 text-(color:--app-accent-fg)" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-(color:--app-text)">
                {totalMinutes > 0 ? `${Math.round(totalMinutes / 60)}h` : '—'}
              </p>
              <p className="text-[10px] font-medium text-(color:--app-text-muted)">tiempo total</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Constancia (sesiones por semana) ─────────────────────────────────── */}
      {sessions.length > 0 && (
        <div className="px-4 pb-5">
          <WeeklySessionsChart sessions={sessions} />
        </div>
      )}

      <RpeTrend sessions={sessions} />

      {/* ── Timeline ─────────────────────────────────────────────────────────── */}
      {sessions.length === 0 ? (
        <div className="mx-4 rounded-lg border border-dashed border-(color:--app-border) px-5 py-14 text-center">
          <div
            className="mx-auto mb-4 flex size-14 items-center justify-center rounded-lg"
            style={{ background: 'var(--app-accent-soft)' }}
          >
            <Dumbbell className="size-7 text-(color:--app-accent-fg)" strokeWidth={1.5} />
          </div>
          <p className="text-[15px] font-bold text-(color:--app-text)">
            Todavía no hay sesiones
          </p>
          <p className="mt-1 text-[13px] text-(color:--app-text-muted)">
            Completá tu primer entrenamiento y aparecerá acá.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-4">
          {grouped.map(({ month, items }) => (
            <div key={month}>
              {/* Month pill */}
              <div className="mb-3 flex items-center gap-3">
                <div className="h-px flex-1 bg-(--app-border)" />
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-bold capitalize text-(color:--app-accent-fg)"
                  style={{ background: 'var(--app-accent-soft)' }}
                >
                  {formatDateMonth(items[0]!.logged_at)}
                </span>
                <div className="h-px flex-1 bg-(--app-border)" />
              </div>

              {/* Sessions */}
              <div>
                {items.map((s, i) => (
                  <SessionItem key={s.id} s={s} isLast={i === items.length - 1} />
                ))}
              </div>
            </div>
          ))}

          {hasOlder && (
            <p className="pb-2 pt-1 text-center text-[12px] text-(color:--app-text-faint)">
              Mostrando los últimos {VISIBLE_MONTHS} meses
            </p>
          )}
        </div>
      )}
    </div>
  )
}
