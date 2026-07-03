/**
 * WeeklySessionsChart — constancia en lenguaje de atleta (no técnico).
 * Barras de "sesiones por semana" + racha de semanas seguidas entrenando.
 * Reemplaza el heatmap estilo "contribuciones" (jerga de programadores).
 * Server component, mobile-first 360px.
 */

import { IconFlame } from '@tabler/icons-react'

const WEEKS = 10

function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dayIdx = (x.getDay() + 6) % 7 // Lun=0
  x.setDate(x.getDate() - dayIdx)
  return x
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function WeeklySessionsChart({ sessions }: { sessions: { logged_at: string }[] }) {
  // Conteo por semana (clave = inicio de semana)
  const weekStart = startOfWeek(new Date())
  const buckets: { start: Date; count: number }[] = []
  for (let i = WEEKS - 1; i >= 0; i--) {
    const start = new Date(weekStart)
    start.setDate(start.getDate() - i * 7)
    buckets.push({ start, count: 0 })
  }

  for (const s of sessions) {
    const ws = startOfWeek(new Date(s.logged_at)).getTime()
    const b = buckets.find((x) => x.start.getTime() === ws)
    if (b) b.count++
  }

  const max = Math.max(1, ...buckets.map((b) => b.count))

  // Racha: semanas seguidas con ≥1 sesión (la semana actual en curso no rompe)
  let i = buckets.length - 1
  if (buckets[i]!.count === 0) i-- // semana actual sin sesiones todavía → en curso
  let streak = 0
  while (i >= 0 && buckets[i]!.count > 0) { streak++; i-- }

  const thisWeek = buckets[buckets.length - 1]!.count

  return (
    <div className="rounded-2xl border border-(color:--app-border) bg-(--app-surface) p-4">
      {/* Headline */}
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[13px] font-black text-(color:--app-text)">Tu constancia</p>
          <p className="mt-0.5 text-[12px] text-(color:--app-text-muted)">
            {thisWeek > 0
              ? `${thisWeek} ${thisWeek === 1 ? 'sesión' : 'sesiones'} esta semana`
              : 'Todavía sin sesiones esta semana'}
          </p>
        </div>
        {streak >= 1 ? (
          <div className="flex items-center gap-1.5 rounded-full bg-(--app-accent-soft) px-3 py-1.5">
            <IconFlame className="size-4 shrink-0 text-(color:--app-accent-fg)" stroke={1.75} />
            <span className="text-[13px] font-black text-(color:--app-accent-fg)">
              {streak} {streak === 1 ? 'semana' : 'semanas'}
            </span>
          </div>
        ) : (
          <div className="rounded-full bg-(--app-bg) px-3 py-1.5">
            <span className="text-[12px] font-bold text-(color:--app-text-muted)">Empezá tu racha</span>
          </div>
        )}
      </div>

      {/* Barras por semana */}
      <div className="flex items-end justify-between gap-1.5" style={{ height: 76 }}>
        {buckets.map((b, idx) => {
          const isCurrent = idx === buckets.length - 1
          const h = b.count === 0 ? 4 : Math.round((b.count / max) * 64) + 8
          return (
            <div key={idx} className="flex flex-1 flex-col items-center justify-end gap-1">
              {b.count > 0 && (
                <span className={`text-[10px] font-black ${isCurrent ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)'}`}>
                  {b.count}
                </span>
              )}
              <div
                className="w-full rounded-md"
                style={{
                  height: h,
                  background: b.count === 0
                    ? 'var(--app-surface-4)'
                    : isCurrent
                      ? 'linear-gradient(180deg, #3db870 0%, var(--app-accent) 100%)'
                      : '#c8ecd8',
                }}
              />
            </div>
          )
        })}
      </div>

      {/* Eje: etiqueta de semana inicial y "Esta semana" */}
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-(color:--app-text-faint)">
        <span>{buckets[0]!.start.getDate()} {MONTHS[buckets[0]!.start.getMonth()]}</span>
        <span className="font-semibold text-(color:--app-accent-fg)">Esta semana</span>
      </div>
    </div>
  )
}
