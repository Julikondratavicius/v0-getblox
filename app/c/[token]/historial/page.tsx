import { notFound } from 'next/navigation'
import { CheckCircle2, Clock, Flame } from 'lucide-react'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatDuration(min: number) {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

function RpeBadge({ rpe }: { rpe: number }) {
  const color = rpe <= 4 ? '#2a6b4a' : rpe <= 7 ? '#d4a024' : '#e04a6b'
  const bg = rpe <= 4 ? '#f0f9f4' : rpe <= 7 ? '#fdf8ec' : '#fdf0f3'
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-bold"
      style={{ color, background: bg }}
    >
      RPE {rpe}
    </span>
  )
}

function SessionCard({ s }: { s: SessionLogRow }) {
  const exList = Array.isArray(s.exercises_completed) ? s.exercises_completed : []
  return (
    <li className="rounded-2xl border border-[#edece7] bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-bold capitalize text-[#302f2b]">
            {formatDate(s.logged_at)}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {s.duration_minutes != null && (
              <span className="flex items-center gap-1 text-[12px] text-[#8f8e8b]">
                <Clock className="size-3.5" />
                {formatDuration(s.duration_minutes)}
              </span>
            )}
            {s.rpe != null && <RpeBadge rpe={s.rpe} />}
          </div>
        </div>
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#2a6b4a]" />
      </div>

      {exList.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-[#f3f4f2] pt-3">
          {exList.map((ex, i) => (
            <li key={i} className="flex items-center justify-between text-[13px]">
              <span className="text-[#302f2b]">{ex.exercise_name}</span>
              <span className="text-[#8f8e8b]">
                {ex.sets_done} series
                {ex.weight_used ? ` · ${ex.weight_used} kg` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      {s.comments && (
        <p className="mt-3 border-t border-[#f3f4f2] pt-3 text-[12px] leading-snug text-[#5e5d5c]">
          "{s.comments}"
        </p>
      )}
    </li>
  )
}

export default async function ClientHistorialPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getClientAppData(token)
  if (!data) notFound()

  const { client, recentSessions } = data
  const firstName = client.name.split(' ')[0]

  return (
    <div className="px-4 pb-8 pt-7">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold text-[#302f2b]">Tu historial</h1>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          {recentSessions.length > 0
            ? `${recentSessions.length} sesión${recentSessions.length !== 1 ? 'es' : ''} registrada${recentSessions.length !== 1 ? 's' : ''}`
            : `Hola ${firstName}, acá va a aparecer tu historial de entrenamientos.`}
        </p>
      </header>

      {/* Stat rápido */}
      {recentSessions.length > 0 && (
        <div className="mb-6 flex gap-3">
          <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-[#edece7] bg-white py-4">
            <Flame className="size-5 text-[#e85d2a]" />
            <p className="text-[20px] font-bold text-[#302f2b]">{recentSessions.length}</p>
            <p className="text-[11px] text-[#8f8e8b]">sesiones</p>
          </div>
          {(() => {
            const withRpe = recentSessions.filter((s) => s.rpe != null)
            const avg = withRpe.length
              ? Math.round(withRpe.reduce((n, s) => n + (s.rpe ?? 0), 0) / withRpe.length)
              : null
            return avg != null ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-[#edece7] bg-white py-4">
                <span className="text-[18px]">💪</span>
                <p className="text-[20px] font-bold text-[#302f2b]">{avg}/10</p>
                <p className="text-[11px] text-[#8f8e8b]">RPE promedio</p>
              </div>
            ) : null
          })()}
        </div>
      )}

      {/* Lista */}
      {recentSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#edece7] px-5 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#302f2b]">
            Todavía no hay sesiones registradas
          </p>
          <p className="mt-2 text-[13px] text-[#8f8e8b]">
            Completá tu primer entrenamiento y aparecerá acá.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {recentSessions.map((s) => (
            <SessionCard key={s.id} s={s} />
          ))}
        </ul>
      )}
    </div>
  )
}
