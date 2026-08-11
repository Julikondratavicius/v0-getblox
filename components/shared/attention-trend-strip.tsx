'use client'

/**
 * Cómo viene el plantel.
 *
 * Responde una pregunta distinta a la de la lista de casos. La lista dice **a
 * quién** mirar; esto dice **cómo viene el conjunto**, que es lo que te hace
 * entender si los tres casos de hoy son un mal día o el final de una escalada.
 *
 * ─── Dos correcciones sobre la versión anterior ──────────────────────────────
 *
 * 1. **Recharts, no SVG a mano.** La primera versión dibujaba sparklines a
 *    mano; además de ser trabajo duplicado (la librería ya está en el
 *    proyecto), el `preserveAspectRatio="none"` deformaba el punto final en una
 *    elipse. Nada de gráficos hechos a mano.
 *
 * 2. **Un número solo no cuenta nada.** "Esfuerzo 4,3/10" no dice si eso es
 *    alto, bajo o normal para ESTE plantel. Por eso cada métrica lleva su
 *    palabra ("Moderado"), su comparación contra la media del período — que se
 *    dibuja como línea punteada — y el techo alcanzado.
 *
 * Sigue el lenguaje visual de `rpe-trend-chart.tsx`: área con gradiente verde
 * Blox, puntos coloreados por zona y tooltip propio.
 */

import * as React from 'react'
import { format, parseISO, startOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconChevronDown as ChevronDown } from '@tabler/icons-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  RANGE_DAYS,
  resumir,
  tieneDatos,
  type TrendKey,
  type TrendRange,
  type TrendTopic,
} from '@/lib/intelligence/trends'
import { cn } from '@/lib/utils'

const BLOX = {
  brand: '#2a6b4a',
  brandLight: '#72e0a0',
}

const AXIS = '#A3A3A3'
const GRID = '#E5E5E5'

/**
 * Qué significa el número, en una palabra.
 *
 * Es la diferencia entre un dato y una lectura: "4,3/10" obliga a pensar,
 * "Moderado" ya te dice si tenés que hacer algo. La escala de esfuerzo es la
 * misma que usa el chart de RPE del club, para que un mismo valor no se llame
 * distinto en dos pantallas.
 */
const READINGS: Record<TrendKey, (v: number) => { label: string; color: string; bg: string }> = {
  esfuerzo: (v) =>
    v <= 3 ? { label: 'Suave',       color: '#22c55e', bg: '#f0fdf4' }
    : v <= 5 ? { label: 'Moderado',  color: '#84cc16', bg: '#f7fee7' }
    : v <= 6 ? { label: 'Medio',     color: '#f59e0b', bg: '#fffbeb' }
    : v <= 7 ? { label: 'Intenso',   color: '#f97316', bg: '#fff7ed' }
    : v <= 8 ? { label: 'Muy intenso', color: '#ef4444', bg: '#fef2f2' }
    :          { label: 'Máximo',    color: '#dc2626', bg: '#fee2e2' },

  bienestar: (v) =>
    v >= 4.2 ? { label: 'Muy bien',  color: '#22c55e', bg: '#f0fdf4' }
    : v >= 3.5 ? { label: 'Bien',    color: '#84cc16', bg: '#f7fee7' }
    : v >= 2.8 ? { label: 'Regular', color: '#f59e0b', bg: '#fffbeb' }
    : v >= 2   ? { label: 'Bajo',    color: '#f97316', bg: '#fff7ed' }
    :            { label: 'Muy bajo', color: '#ef4444', bg: '#fef2f2' },

  respuesta: (v) =>
    v >= 70 ? { label: 'Buena',      color: '#22c55e', bg: '#f0fdf4' }
    : v >= 50 ? { label: 'Aceptable', color: '#84cc16', bg: '#f7fee7' }
    : v >= 30 ? { label: 'Floja',    color: '#f59e0b', bg: '#fffbeb' }
    :           { label: 'Muy floja', color: '#ef4444', bg: '#fef2f2' },

  // Unidades de carga por sesión (RPE × minutos). Los cortes salen de lo
  // habitual en sRPE: una sesión de 60' a RPE 7 son 420 UA.
  carga: (v) =>
    v <= 200 ? { label: 'Suave',     color: '#22c55e', bg: '#f0fdf4' }
    : v <= 400 ? { label: 'Moderada', color: '#84cc16', bg: '#f7fee7' }
    : v <= 600 ? { label: 'Alta',     color: '#f59e0b', bg: '#fffbeb' }
    :            { label: 'Muy alta', color: '#ef4444', bg: '#fef2f2' },
}

type ChartPoint = { value: number; label: string; fullDate: string }

function TrendTooltip({
  active,
  payload,
  topic,
}: {
  active?: boolean
  payload?: { payload: ChartPoint }[]
  topic: TrendTopic
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]!.payload
  const read = READINGS[topic.key](point.value)

  return (
    <div
      className="flex flex-col items-center rounded-xl px-3 py-2 shadow-lg"
      style={{ background: '#0A0A0A', border: `2px solid ${read.color}` }}
    >
      <span className="text-[18px] font-black leading-none" style={{ color: read.color }}>
        {point.value}
        <span className="text-[11px] font-bold">{topic.unit}</span>
      </span>
      <span className="text-[10px] font-bold uppercase tracking-wide text-white/60">
        {read.label}
      </span>
      <span className="mt-0.5 text-[10px] text-white/40">{point.fullDate}</span>
    </div>
  )
}

function TrendDot(props: {
  cx?: number
  cy?: number
  payload?: ChartPoint
  active?: boolean
  topicKey: TrendKey
}) {
  const { cx, cy, payload, active, topicKey } = props
  if (cx == null || cy == null || !payload) return <g />
  const color = READINGS[topicKey](payload.value).color
  return (
    <g>
      {active && <circle cx={cx} cy={cy} r={14} fill={color} opacity={0.12} />}
      <circle cx={cx} cy={cy} r={active ? 8 : 6} fill="white" stroke={color} strokeWidth={active ? 3 : 2.5} />
      <circle cx={cx} cy={cy} r={active ? 4 : 3} fill={color} />
    </g>
  )
}

/**
 * Una métrica, completa: su número, su lectura y su evolución.
 *
 * Cada métrica tiene su propio gráfico y se ven todas a la vez. La versión
 * anterior compartía UN gráfico entre las tres y obligaba a tocar una pestaña
 * para ver la otra — o sea, a filtrar para comparar, que es exactamente lo
 * contrario de lo que hace falta para leer el estado del plantel de un vistazo.
 */
/**
 * Los puntos que se grafican para un rango.
 *
 * Semana y mes muestran los días tal cual. El año agrupa por mes: 365 puntos
 * en 300px no es un gráfico, es una mancha.
 */
function puntosDe(topic: TrendTopic, range: TrendRange, now: number): ChartPoint[] {
  const desde = now - RANGE_DAYS[range] * 24 * 60 * 60 * 1000
  const enRango = topic.samples.filter((s) => new Date(s.at).getTime() >= desde)

  if (range !== 'anio') {
    return enRango.map((s) => {
      const d = parseISO(s.at)
      return {
        value: s.value,
        label: format(d, 'd MMM', { locale: es }),
        fullDate: format(d, "d 'de' MMMM", { locale: es }),
      }
    })
  }

  const meses = new Map<string, { suma: number; n: number; ts: number }>()
  for (const s of enRango) {
    const d = parseISO(s.at)
    const key = format(d, 'yyyy-MM')
    const prev = meses.get(key) ?? { suma: 0, n: 0, ts: startOfMonth(d).getTime() }
    prev.suma += s.value
    prev.n += 1
    meses.set(key, prev)
  }

  return Array.from(meses.values())
    .sort((a, b) => a.ts - b.ts)
    .map((m) => {
      const d = new Date(m.ts)
      return {
        value: Math.round((m.suma / m.n) * 10) / 10,
        label: format(d, 'MMM', { locale: es }),
        fullDate: format(d, 'MMMM yyyy', { locale: es }),
      }
    })
}

function MetricCard({ topic, range }: { topic: TrendTopic; range: TrendRange }) {
  const gradientId = React.useId()

  const now = Date.now()
  const { current, previous, max, mean } = resumir(topic, range, now)
  const read = current != null ? READINGS[topic.key](current) : null
  const delta = current != null && previous != null ? current - previous : null
  const mejora = delta == null || delta === 0 ? null : (delta > 0) === topic.higherIsBetter

  const data = puntosDe(topic, range, now)

  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-[#E5E5E5] bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-[12px] font-semibold text-[#525252]">{topic.label}</p>
        {delta != null && delta !== 0 && (
          <span
            className={cn(
              'shrink-0 text-[11px] font-semibold tabular-nums',
              mejora ? 'text-[#007633]' : 'text-[#B42318]',
            )}
          >
            {delta > 0 ? '↑' : '↓'} {Math.abs(Math.round(delta * 10) / 10)}
          </span>
        )}
      </div>

      <div className="mt-1.5 flex items-end gap-2">
        <p className="text-[28px] font-bold leading-none tracking-[-0.02em] text-[#0A0A0A] tabular-nums">
          {current == null ? '—' : current}
          <span className="ml-0.5 text-[14px] font-semibold text-[#A3A3A3]">{topic.unit}</span>
        </p>
        {/* La palabra es lo que convierte el número en una lectura: "4,3/10"
            no dice si eso es alto para este plantel; "Moderado" sí. */}
        {read && (
          <span
            className="mb-0.5 rounded-lg px-2 py-0.5 text-[11px] font-bold"
            style={{ background: read.bg, color: read.color }}
          >
            {read.label}
          </span>
        )}
      </div>

      {data.length < 2 ? (
        <div className="mt-3 flex h-[92px] items-center justify-center rounded-lg bg-[#FAFAFA] px-3 text-center">
          <p className="text-[11px] leading-4 text-[#737373]">
            Faltan respuestas para dibujar la evolución
          </p>
        </div>
      ) : (
        <div className="mt-3 h-[92px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BLOX.brandLight} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={BLOX.brandLight} stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="4 4" />
              <XAxis dataKey="label" hide />
              <YAxis domain={topic.domain ?? ['auto', 'auto']} hide />
              <Tooltip
                cursor={{ stroke: GRID, strokeWidth: 1 }}
                content={<TrendTooltip topic={topic} />}
                isAnimationActive={false}
              />

              {/* La media dibujada: es la referencia contra la que se lee todo
                  lo demás, así que tiene que estar EN el gráfico, no al lado. */}
              {mean != null && (
                <ReferenceLine
                  y={mean}
                  stroke="#f59e0b"
                  strokeDasharray="5 5"
                  strokeWidth={1.5}
                />
              )}

              <Area
                type="monotone"
                dataKey="value"
                stroke={BLOX.brand}
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                dot={<TrendDot topicKey={topic.key} />}
                activeDot={<TrendDot topicKey={topic.key} active />}
                isAnimationActive={false}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#F5F5F5] pt-2">
        <Dato label="Antes" value={previous} unit={topic.unit} />
        <Dato label="Techo" value={max}      unit={topic.unit} />
        <Dato label="Media" value={mean}     unit={topic.unit} />
      </div>
    </div>
  )
}

const RANGES: { value: TrendRange; label: string }[] = [
  { value: 'semana', label: 'Semana' },
  { value: 'mes',    label: 'Mes' },
  { value: 'anio',   label: 'Año' },
]

export function AttentionTrendStrip({ topics }: { topics: TrendTopic[] }) {
  const [range, setRange] = React.useState<TrendRange>('mes')
  // Replegada la sección queda en una línea. El estado del plantel importa,
  // pero no todos los días: cuando ya lo miraste, lo que querés es el espacio
  // para los casos.
  const [abierta, setAbierta] = React.useState(true)

  if (topics.length === 0) return null

  // Sin datos suficientes en ESTE rango no se dibuja el tópico: un gráfico de
  // dos puntos ocupa el mismo lugar que uno útil y afirma lo que no puede.
  const visibles = topics.filter((t) => tieneDatos(resumir(t, range)))

  return (
    <section className="mb-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={() => setAbierta((v) => !v)}
          aria-expanded={abierta}
          className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3] transition-colors hover:text-[#525252]"
        >
          <ChevronDown className={cn('size-3.5 transition-transform', !abierta && '-rotate-90')} />
          Cómo viene el plantel
        </button>

        {abierta && (
          <div className="flex rounded-xl bg-[#F5F5F5] p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRange(r.value)}
                aria-pressed={range === r.value}
                className={cn(
                  'cursor-pointer rounded-[10px] px-3 py-1 text-[12px] font-bold transition-colors',
                  range === r.value
                    ? 'bg-white text-[#0A0A0A] shadow-sm'
                    : 'text-[#525252] hover:text-[#0A0A0A]',
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {abierta && (
        visibles.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E5E5] bg-white px-5 py-8 text-center">
            <p className="text-[12px] text-[#525252]">
              Todavía no hay respuestas suficientes en este período
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:flex-row">
            {visibles.map((t) => (
              <MetricCard key={t.key} topic={t} range={range} />
            ))}
          </div>
        )
      )}
    </section>
  )
}

function Dato({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase leading-4 tracking-wide text-[#A3A3A3]">{label}</p>
      <p className="text-[13px] font-semibold leading-4 text-[#525252] tabular-nums">
        {value == null ? '—' : `${value}${unit}`}
      </p>
    </div>
  )
}
