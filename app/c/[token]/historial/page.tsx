import { notFound } from 'next/navigation'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import { WeeklySessionsChart } from '@/components/client-app/weekly-sessions-chart'
import { CheckCircle2, Clock, TrendingUp, Dumbbell, Award, CalendarDays } from 'lucide-react'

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
  if (rpe <= 3) return { text: '#2a6b4a', bg: '#f0f9f4', label: 'Fácil' }
  if (rpe <= 5) return { text: '#3b82f6', bg: '#eff6ff', label: 'Moderado' }
  if (rpe <= 7) return { text: '#f59e0b', bg: '#fffbeb', label: 'Exigente' }
  return { text: '#ef4444', bg: '#fef2f2', label: 'Máximo' }
}

function RpeTrend({ sessions }: { sessions: SessionLogRow[] }) {
  const entries = sessions.filter((s) => s.rpe != null).slice(0, 12).reverse()
  if (entries.length < 2) return null

  const avg = Math.round((entries.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / entries.length) * 10) / 10
  const last = entries[entries.length - 1]?.rpe ?? null

  return (
    <div className="px-4 pb-5">
      <div className="rounded-2xl border border-[#edece7] bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-black text-[#302f2b]">Tendencia RPE</p>
            <p className="mt-0.5 text-[11px] text-[#8f8e8b]">Últimos {entries.length} registros de esfuerzo</p>
          </div>
          <div className="rounded-xl bg-[#f0f9f4] px-3 py-2 text-right">
            <p className="text-[17px] font-black text-[#2a6b4a]">{avg}</p>
            <p className="text-[9px] font-bold uppercase tracking-wide text-[#2a6b4a]">prom.</p>
          </div>
        </div>
        <div className="flex h-24 items-end gap-1.5">
          {entries.map((s) => {
            const rpe = s.rpe ?? 0
            const tone = rpeColor(rpe)
            return (
              <div key={s.id} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-md"
                  style={{ height: `${Math.max(12, rpe * 8)}px`, background: tone.text }}
                  title={`RPE ${rpe}`}
                />
                <span className="text-[9px] font-bold tabular-nums text-[#8f8e8b]">{rpe}</span>
              </div>
            )
          })}
        </div>
        {last != null && (
          <p className="mt-3 text-[12px] text-[#8f8e8b]">
            Último registro: <span className="font-bold" style={{ color: rpeColor(last).text }}>RPE {last} · {rpeColor(last).label}</span>
          </p>
        )}
      </div>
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
          style={{ background: isCalendar ? '#f0f9f4' : 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
        >
          {isCalendar
            ? <CalendarDays className="size-4 text-[#2a6b4a]" strokeWidth={2} />
            : <CheckCircle2 className="size-4 text-white" strokeWidth={2} />}
        </div>
        {!isLast && (
          <div className="mt-1 w-px flex-1 bg-[#edece7]" style={{ minHeight: 24 }} />
        )}
      </div>

      {/* Content */}
      <div className={`min-w-0 flex-1 ${isLast ? '' : 'pb-4'}`}>
        <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[13px] font-bold capitalize text-[#302f2b]">
                {title ?? formatDateLong(s.logged_at)}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                {isCalendar && (
                  <span className="flex items-center gap-1 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2a6b4a]">
                    Pulse calendario
                  </span>
                )}
                {isCalendar && (
                  <span className="text-[11px] capitalize text-[#8f8e8b]">{formatDateLong(s.logged_at)}</span>
                )}
                {s.duration_minutes != null && (
                  <span className="flex items-center gap-1 text-[11px] text-[#8f8e8b]">
                    <Clock className="size-3" strokeWidth={1.75} />
                    {formatDuration(s.duration_minutes)}
                  </span>
                )}
                {exList.length > 0 && (
                  <span className="flex items-center gap-1 text-[11px] text-[#8f8e8b]">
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

          {/* Exercises */}
          {exList.length > 0 && (
            <div className="border-t border-[#f3f4f2] px-4 py-3">
              <div className="space-y-1.5">
                {exList.slice(0, 5).map((ex, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate text-[#5e5d5c]">{ex.exercise_name}</span>
                    <span className="shrink-0 font-semibold text-[#8f8e8b]">
                      {ex.sets_done > 0 ? `${ex.sets_done} series` : ''}
                      {ex.weight_used ? ` · ${ex.weight_used} kg` : ''}
                    </span>
                  </div>
                ))}
                {exList.length > 5 && (
                  <p className="text-[11px] text-[#c1c0bb]">+{exList.length - 5} más</p>
                )}
              </div>
            </div>
          )}

          {/* Comment */}
          {s.comments && (
            <div className="border-t border-[#f3f4f2] px-4 py-3">
              <p className="text-[12px] italic leading-snug text-[#8f8e8b]">"{s.comments}"</p>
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

  // ── Stats generales ────────────────────────────────────────────────────────
  const withRpe = recentSessions.filter((s) => s.rpe != null)
  const avgRpe = withRpe.length
    ? Math.round(withRpe.reduce((n, s) => n + (s.rpe ?? 0), 0) / withRpe.length * 10) / 10
    : null
  const totalMinutes = recentSessions
    .filter((s) => s.duration_minutes != null)
    .reduce((n, s) => n + (s.duration_minutes ?? 0), 0)

  const grouped = groupByMonth(recentSessions)

  return (
    <div
      className="min-h-screen pb-8"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-6 pt-10"
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#8f8e8b]">Historial</p>
        <h1 className="mt-1 text-[26px] font-black text-[#302f2b]">Mis sesiones</h1>
      </div>

      {/* ── Stats rápidas ────────────────────────────────────────────────────── */}
      {recentSessions.length > 0 && (
        <div className="px-4 pb-5">
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#edece7] bg-white py-4">
              <Dumbbell className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-[#302f2b]">{recentSessions.length}</p>
              <p className="text-[10px] font-medium text-[#8f8e8b]">sesiones</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#edece7] bg-white py-4">
              <Award className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-[#302f2b]">
                {avgRpe != null ? avgRpe : '—'}
              </p>
              <p className="text-[10px] font-medium text-[#8f8e8b]">RPE prom.</p>
            </div>
            <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#edece7] bg-white py-4">
              <TrendingUp className="size-5 text-[#2a6b4a]" strokeWidth={1.75} />
              <p className="text-[20px] font-black text-[#302f2b]">
                {totalMinutes > 0 ? `${Math.round(totalMinutes / 60)}h` : '—'}
              </p>
              <p className="text-[10px] font-medium text-[#8f8e8b]">tiempo total</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Constancia (sesiones por semana) ─────────────────────────────────── */}
      {recentSessions.length > 0 && (
        <div className="px-4 pb-5">
          <WeeklySessionsChart sessions={recentSessions} />
        </div>
      )}

      <RpeTrend sessions={recentSessions} />

      {/* ── Timeline ─────────────────────────────────────────────────────────── */}
      {recentSessions.length === 0 ? (
        <div className="mx-4 rounded-2xl border border-dashed border-[#edece7] px-5 py-14 text-center">
          <div
            className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl"
            style={{ background: '#f0f9f4' }}
          >
            <Dumbbell className="size-7 text-[#2a6b4a]" strokeWidth={1.5} />
          </div>
          <p className="text-[15px] font-bold text-[#302f2b]">
            Todavía no hay sesiones
          </p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">
            Completá tu primer entrenamiento y aparecerá acá.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 px-4">
          {grouped.map(({ month, items }) => (
            <div key={month}>
              {/* Month pill */}
              <div className="mb-3 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#edece7]" />
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-bold capitalize text-[#2a6b4a]"
                  style={{ background: '#f0f9f4' }}
                >
                  {formatDateMonth(items[0]!.logged_at)}
                </span>
                <div className="h-px flex-1 bg-[#edece7]" />
              </div>

              {/* Sessions */}
              <div>
                {items.map((s, i) => (
                  <SessionItem key={s.id} s={s} isLast={i === items.length - 1} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
