'use client'

/**
 * TrainingLoadPanel — evolución de la carga de entrenamiento (método sRPE, Foster).
 *
 * Convierte el número suelto de "carga semanal" en una lectura:
 *  - Barras de UA (tiempo × RPE) de las últimas 8 semanas.
 *  - Línea de base del propio atleta (promedio de las semanas previas) → el
 *    número solo cobra sentido comparado contra su propio hábito.
 *  - % de la semana actual vs. su base (la señal).
 *  - Distribución de la semana (repartida vs. concentrada) — la intuición de
 *    monotonía de Foster, sin el ruido de un ratio con pocas sesiones.
 *  - Una lectura en lenguaje plano que sugiere la decisión.
 *
 * Compartido a propósito: se reusa igual en coach, club y (más adelante) la app
 * del atleta. Solo recibe sesiones; no consulta la DB.
 */

import * as React from 'react'
import { localDateKey } from '@/lib/timezone'

export type LoadSession = {
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
}

const WEEKS = 8
const DAYS = WEEKS * 7

/** UA de la sesión: tiempo × RPE. 0 si falta cualquiera de los dos. */
function ua(s: LoadSession): number {
  if (s.rpe == null || s.duration_minutes == null || s.duration_minutes <= 0) return 0
  return s.rpe * s.duration_minutes
}

/** Últimos N días como YYYY-MM-DD (más antiguo primero, el último = hoy). */
function lastDays(n: number): string[] {
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push(localDateKey(d))
  }
  return out
}

type Computed = {
  weeks: number[] // UA por semana, [0] = más antigua … [7] = actual
  current: number
  baseline: number | null
  deltaPct: number | null
  trainingDaysThisWeek: number
  totalWithLoad: number
}

function compute(sessions: LoadSession[]): Computed {
  const dayUA = new Map<string, number>()
  let totalWithLoad = 0
  for (const s of sessions) {
    const v = ua(s)
    if (!v) continue
    totalWithLoad++
    const k = localDateKey(new Date(s.logged_at))
    dayUA.set(k, (dayUA.get(k) ?? 0) + v)
  }

  const days = lastDays(DAYS)
  const weekUA = Array(WEEKS).fill(0)
  const currentWeekDaily = Array(7).fill(0)

  days.forEach((k, i) => {
    const fromToday = DAYS - 1 - i // 0 = hoy
    const w = WEEKS - 1 - Math.floor(fromToday / 7) // 7 = semana actual
    const v = dayUA.get(k) ?? 0
    weekUA[w] += v
    if (w === WEEKS - 1) currentWeekDaily[6 - (fromToday % 7)] = v
  })

  const current = weekUA[WEEKS - 1]
  const prior = weekUA.slice(0, WEEKS - 1).filter((v) => v > 0)
  const baseline = prior.length >= 2 ? prior.reduce((a, b) => a + b, 0) / prior.length : null
  const deltaPct = baseline && baseline > 0 ? Math.round(((current - baseline) / baseline) * 100) : null
  const trainingDaysThisWeek = currentWeekDaily.filter((v) => v > 0).length

  return { weeks: weekUA, current, baseline, deltaPct, trainingDaysThisWeek, totalWithLoad }
}

// ── Lectura en lenguaje plano ────────────────────────────────────────────────

function readout(c: Computed): { text: string; tone: 'ok' | 'warn' | 'info' } {
  if (c.totalWithLoad === 0) {
    return {
      tone: 'info',
      text: 'Cuando el atleta registre sesiones con tiempo y RPE, acá vas a ver la evolución de la carga.',
    }
  }
  if (c.baseline == null) {
    return {
      tone: 'info',
      text: 'Juntando datos. La comparación con su base habitual aparece cuando tengas 2–3 semanas cargadas.',
    }
  }
  if (c.current === 0) {
    return { tone: 'warn', text: 'Semana sin carga registrada. Si no es descanso planificado, revisá qué pasó.' }
  }
  const d = c.deltaPct ?? 0
  const concentrada = c.trainingDaysThisWeek > 0 && c.trainingDaysThisWeek <= 2
  if (d >= 30) {
    return {
      tone: 'warn',
      text: `Carga ${d}% arriba de lo habitual${concentrada ? `, concentrada en ${c.trainingDaysThisWeek} día${c.trainingDaysThisWeek === 1 ? '' : 's'}` : ''}. Semana exigente — convendría repartir el volumen o meter descarga.`,
    }
  }
  if (d <= -30) {
    return {
      tone: 'warn',
      text: `Carga ${Math.abs(d)}% abajo de lo habitual. Si no es una descarga planificada, puede estar desentrenando.`,
    }
  }
  return {
    tone: 'ok',
    text: concentrada
      ? `Carga en línea con lo habitual, pero concentrada en ${c.trainingDaysThisWeek} día${c.trainingDaysThisWeek === 1 ? '' : 's'}. Ojo con repartirla mejor.`
      : 'Carga en línea con lo habitual y bien repartida en la semana.',
  }
}

const TONE = {
  ok: { bg: '#f0f9f4', border: '#d7efdf', text: '#1f5233' },
  warn: { bg: '#fff7ed', border: '#fed7aa', text: '#9a3412' },
  info: { bg: '#FAFBF8', border: '#E7EAE6', text: '#667069' },
} as const

// ── Componente ───────────────────────────────────────────────────────────────

export function TrainingLoadPanel({
  sessions,
  title = 'Carga de entrenamiento',
}: {
  sessions: LoadSession[]
  title?: string
}) {
  const c = React.useMemo(() => compute(sessions), [sessions])
  const read = readout(c)
  const tone = TONE[read.tone]

  // Geometría de las barras
  const max = Math.max(...c.weeks, (c.baseline ?? 0) * 1.15, 1)
  const CH = 132 // alto de plot
  const barY = (v: number) => CH - (v / max) * (CH - 6)
  const baseY = c.baseline != null ? barY(c.baseline) : null

  const deltaColor =
    c.deltaPct == null ? '#8A928C'
    : c.deltaPct >= 30 || c.deltaPct <= -30 ? '#c2410c'
    : '#2a6b4a'

  return (
    <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] font-bold text-[#0C0E0C]">{title}</p>
          <p className="mt-0.5 text-[11px] text-[#8A928C]">UA = tiempo × RPE · últimas 8 semanas</p>
        </div>
        {c.baseline != null && c.current > 0 && (
          <div className="shrink-0 text-right">
            <p className="text-[20px] font-black leading-none" style={{ color: deltaColor }}>
              {c.deltaPct! > 0 ? '+' : ''}{c.deltaPct}%
            </p>
            <p className="text-[10px] text-[#8A928C]">vs. su base</p>
          </div>
        )}
      </div>

      {/* Barras */}
      {c.totalWithLoad === 0 ? (
        <div className="flex h-[132px] items-center justify-center rounded-lg bg-[#FAFBF8] text-center text-[12px] text-[#8A928C]">
          Sin sesiones con tiempo + RPE todavía
        </div>
      ) : (
        <svg viewBox="0 0 320 156" width="100%" role="img" aria-label={`Carga semanal de las últimas ${WEEKS} semanas. ${read.text}`}>
          {/* banda + línea de base */}
          {baseY != null && (
            <>
              <rect x="0" y={barY((c.baseline ?? 0) * 1.12)} width="320" height={barY((c.baseline ?? 0) * 0.88) - barY((c.baseline ?? 0) * 1.12)} fill="#f0f9f4" />
              <line x1="0" y1={baseY} x2="320" y2={baseY} stroke="#9db8a8" strokeDasharray="3 3" strokeWidth="1" />
              <text x="318" y={baseY - 4} textAnchor="end" fontSize="9" fill="#8A928C">base</text>
            </>
          )}

          {/* barras */}
          {c.weeks.map((v, i) => {
            const slot = 320 / WEEKS
            const bw = slot * 0.58
            const x = i * slot + (slot - bw) / 2
            const isCurrent = i === WEEKS - 1
            const y = barY(v)
            const h = Math.max(0, CH - y)
            const fill = isCurrent
              ? (c.deltaPct != null && (c.deltaPct >= 30 || c.deltaPct <= -30) ? '#e08a2a' : '#2a6b4a')
              : '#cbddd0'
            return (
              <g key={i}>
                {v > 0 && <rect x={x} y={y} width={bw} height={h} rx="3" fill={fill} />}
                <text x={x + bw / 2} y="150" textAnchor="middle" fontSize="9" fill="#8A928C">
                  {isCurrent ? 'hoy' : `-${WEEKS - 1 - i}`}
                </text>
              </g>
            )
          })}
        </svg>
      )}

      {/* Chips de señal */}
      {c.totalWithLoad > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="rounded-full bg-[#FAFBF8] px-2.5 py-1 text-[11px] font-semibold text-[#667069]">
            Esta semana: {c.current > 0 ? c.current.toLocaleString('es-AR') : '—'} UA
          </span>
          {c.current > 0 && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={
                c.trainingDaysThisWeek >= 3
                  ? { background: '#f0f9f4', color: '#1f5233' }
                  : { background: '#fff7ed', color: '#9a3412' }
              }
            >
              {c.trainingDaysThisWeek >= 3 ? 'Repartida' : 'Concentrada'} · {c.trainingDaysThisWeek} día{c.trainingDaysThisWeek === 1 ? '' : 's'}
            </span>
          )}
        </div>
      )}

      {/* Lectura */}
      <p
        className="mt-3 rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed"
        style={{ background: tone.bg, border: `1px solid ${tone.border}`, color: tone.text }}
      >
        {read.text}
      </p>
    </div>
  )
}
