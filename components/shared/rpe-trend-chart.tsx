'use client'

/**
 * RpeTrendChart — Tendencia de esfuerzo (RPE) sobre Recharts.
 *
 * Curva de área con puntos coloreados por intensidad (zonas RPE), tooltip
 * propio y filtro semanal/mensual. Themeado con los tokens del design system
 * de Blox (wellness green) — ver BLOX_TOKENS abajo.
 *
 * Props:
 *   sessions — array de { rpe, logged_at } (cualquier orden; se ordena adentro)
 *   title    — título del bloque (default: "Tendencia de esfuerzo")
 *   showFilter — mostrar segment control semanal/mensual
 *   dark     — variante para fondos oscuros (hero verde, etc.)
 */

import * as React from 'react'
import { format, subDays, subMonths, startOfMonth, isAfter, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { cn } from '@/lib/utils'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface RpeSession {
  rpe: number
  logged_at: string
  id?: string
}

interface RpeTrendChartProps {
  sessions: RpeSession[]
  title?: string
  showFilter?: boolean
  className?: string
  /** Modo oscuro (para contexto club dark hero, etc.) */
  dark?: boolean
  /** Agrega la opción "Año" al segment control (semana/mes/año). */
  showYear?: boolean
  /**
   * Promedia los puntos por bucket temporal (día para semana/mes, mes para año)
   * en vez de graficar cada registro. Útil para ver el promedio de un plantel
   * completo en vez de sesiones individuales. El número "PROM." sigue siendo el
   * promedio real (crudo) del período.
   */
  aggregate?: boolean
}

type RpeFilter = 'semanal' | 'mensual' | 'anual'

// ─── Design tokens (Blox) ───────────────────────────────────────────────────
// El acento de la marca; las zonas de RPE van de suave (verde) a máximo (rojo).
const BLOX = {
  brand: '#2a6b4a',
  brandLight: '#72e0a0',
}

function rpeColor(rpe: number): string {
  if (rpe <= 3) return '#22c55e'
  if (rpe <= 5) return '#84cc16'
  if (rpe <= 6) return '#f59e0b'
  if (rpe <= 7) return '#f97316'
  if (rpe <= 8) return '#ef4444'
  return '#dc2626'
}

function rpeBg(rpe: number): string {
  if (rpe <= 3) return '#f0fdf4'
  if (rpe <= 5) return '#f7fee7'
  if (rpe <= 6) return '#fffbeb'
  if (rpe <= 7) return '#fff7ed'
  if (rpe <= 8) return '#fef2f2'
  return '#fee2e2'
}

function rpeLabel(rpe: number): string {
  if (rpe <= 3) return 'Suave'
  if (rpe <= 5) return 'Moderado'
  if (rpe <= 6) return 'Medio'
  if (rpe <= 7) return 'Intenso'
  if (rpe <= 8) return 'Muy intenso'
  return 'Máximo'
}

// ─── Segment Control ──────────────────────────────────────────────────────────

function SegmentControl<T extends string>({
  options,
  value,
  onChange,
  dark,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
  dark?: boolean
}) {
  return (
    <div className={cn('flex rounded-xl p-0.5', dark ? 'bg-white/10' : 'bg-[#f0efea]')}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'min-h-[34px] flex-1 rounded-[10px] px-3 text-[12px] font-bold transition-all',
              active
                ? dark
                  ? 'bg-white text-[#0c1e14] shadow-sm'
                  : 'bg-white text-[#302f2b] shadow-sm'
                : dark
                  ? 'text-white/60 hover:text-white/80'
                  : 'text-[#726f6b] hover:text-[#302f2b]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── Tooltip propio ───────────────────────────────────────────────────────────

interface ChartPoint {
  ts: number
  rpe: number
  label: string
  fullDate: string
}

function RpeTooltip({
  active,
  payload,
  dark,
}: {
  active?: boolean
  payload?: { payload: ChartPoint }[]
  dark?: boolean
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]!.payload
  const color = rpeColor(point.rpe)
  return (
    <div
      className="flex flex-col items-center rounded-xl px-3 py-2 shadow-lg"
      style={{ background: dark ? 'rgba(12,30,20,0.96)' : '#302f2b', border: `2px solid ${color}` }}
    >
      <span className="text-[18px] font-black leading-none" style={{ color }}>
        {point.rpe}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-wide text-white/60">
        {rpeLabel(point.rpe)}
      </span>
      <span className="mt-0.5 text-[10px] text-white/40">{point.fullDate}</span>
    </div>
  )
}

// ─── Punto coloreado por zona ─────────────────────────────────────────────────

function RpeDot(props: {
  cx?: number
  cy?: number
  payload?: ChartPoint
  active?: boolean
}) {
  const { cx, cy, payload, active } = props
  if (cx == null || cy == null || !payload) return <g />
  const color = rpeColor(payload.rpe)
  return (
    <g>
      {active && <circle cx={cx} cy={cy} r={14} fill={color} opacity={0.12} />}
      <circle cx={cx} cy={cy} r={active ? 9 : 7} fill="white" stroke={color} strokeWidth={active ? 3 : 2.5} />
      <circle cx={cx} cy={cy} r={active ? 5 : 3.5} fill={color} />
    </g>
  )
}

// ─── Componente Principal ─────────────────────────────────────────────────────

export function RpeTrendChart({
  sessions,
  title = 'Tendencia de esfuerzo',
  showFilter = true,
  className,
  dark = false,
  showYear = false,
  aggregate = false,
}: RpeTrendChartProps) {
  const [filter, setFilter] = React.useState<RpeFilter>('mensual')
  const gradientId = React.useId()

  // La app del atleta togglea `.app-dark` sobre <html> (scope propio, no
  // next-themes). El chart lo detecta para seguir el modo noche sin depender de
  // que cada página server-rendered le pase la prop `dark`.
  const [appDark, setAppDark] = React.useState(false)
  React.useEffect(() => {
    const el = document.documentElement
    const sync = () => setAppDark(el.classList.contains('app-dark'))
    sync()
    const obs = new MutationObserver(sync)
    obs.observe(el, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  const isDark = dark || appDark

  // Registros del período seleccionado, ordenados cronológico (viejo → nuevo).
  const cutoff =
    filter === 'semanal' ? subDays(new Date(), 7)
    : filter === 'mensual' ? subMonths(new Date(), 1)
    : subMonths(new Date(), 12)

  const filtered = React.useMemo(
    () =>
      sessions
        .filter((s) => s.rpe != null && isAfter(parseISO(s.logged_at), cutoff))
        .sort((a, b) => parseISO(a.logged_at).getTime() - parseISO(b.logged_at).getTime()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, filter],
  )

  // Puntos a graficar: crudos, o promediados por bucket (día / mes) si aggregate.
  const data = React.useMemo<ChartPoint[]>(() => {
    if (!aggregate) {
      return filtered.map((s) => {
        const d = parseISO(s.logged_at)
        return { ts: d.getTime(), rpe: s.rpe, label: format(d, 'd MMM', { locale: es }), fullDate: format(d, 'd MMM', { locale: es }) }
      })
    }
    const byMonth = filter === 'anual'
    const buckets = new Map<string, { sum: number; n: number; ts: number }>()
    for (const s of filtered) {
      const d = parseISO(s.logged_at)
      const key = byMonth ? format(d, 'yyyy-MM') : format(d, 'yyyy-MM-dd')
      const prev = buckets.get(key) ?? { sum: 0, n: 0, ts: (byMonth ? startOfMonth(d) : d).getTime() }
      prev.sum += s.rpe
      prev.n += 1
      buckets.set(key, prev)
    }
    return Array.from(buckets.values())
      .sort((a, b) => a.ts - b.ts)
      .map((b) => {
        const d = new Date(b.ts)
        return {
          ts: b.ts,
          rpe: Math.round((b.sum / b.n) * 10) / 10,
          label: byMonth ? format(d, 'MMM', { locale: es }) : format(d, 'd MMM', { locale: es }),
          fullDate: byMonth ? format(d, 'MMMM yyyy', { locale: es }) : format(d, 'd MMM', { locale: es }),
        }
      })
  }, [filtered, aggregate, filter])

  // Promedio real (crudo) del período — no el promedio de los buckets.
  const avg =
    filtered.length > 0 ? (filtered.reduce((acc, s) => acc + s.rpe, 0) / filtered.length).toFixed(1) : null

  // ── Tokens según modo ──────────────────────────────────────────────────────
  // `dark` (prop) = hero de club → card transparente. `appDark` = modo noche de
  // la app del atleta → card con superficie oscura propia. Ambos oscurecen los
  // ejes/grid/tooltip (isDark), pero solo el hero es transparente.
  const gridColor  = isDark ? 'rgba(255,255,255,0.08)' : '#f0efea'
  const axisColor  = isDark ? 'rgba(255,255,255,0.35)' : '#b7b6b1'
  const bgCard     = dark ? 'transparent' : appDark ? '#141b16' : '#ffffff'
  const borderCard = dark ? 'rgba(255,255,255,0.10)' : appDark ? 'rgba(233,240,233,0.09)' : '#edece7'
  const titleColor = isDark ? '#eef1ec' : '#302f2b'
  const subColor   = isDark ? 'rgba(238,241,236,0.55)' : '#726f6b'

  const header = (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <div>
          <p className="text-[13px] font-bold" style={{ color: titleColor }}>{title}</p>
          <p className="mt-0.5 text-[11px]" style={{ color: subColor }}>
            {filter === 'semanal' ? 'Últimos 7 días' : filter === 'mensual' ? 'Último mes' : 'Último año'}
            {filtered.length > 0 && ` · ${filtered.length} ${filtered.length === 1 ? 'registro' : 'registros'}`}
          </p>
        </div>
        {avg && (
          <div className="flex flex-col items-center rounded-xl px-3 py-1.5" style={{ background: rpeBg(parseFloat(avg)) }}>
            <span className="text-[20px] font-black leading-none" style={{ color: rpeColor(parseFloat(avg)) }}>{avg}</span>
            <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: rpeColor(parseFloat(avg)) }}>PROM.</span>
          </div>
        )}
      </div>
      {showFilter && (
        <SegmentControl
          options={
            showYear
              ? [{ value: 'semanal', label: 'Semana' }, { value: 'mensual', label: 'Mes' }, { value: 'anual', label: 'Año' }]
              : [{ value: 'semanal', label: 'Semana' }, { value: 'mensual', label: 'Mes' }]
          }
          value={filter}
          onChange={setFilter}
          dark={isDark}
        />
      )}
    </div>
  )

  return (
    <div className={cn('rounded-lg border p-5', className)} style={{ background: bgCard, borderColor: borderCard }}>
      {header}

      {data.length === 0 ? (
        <div
          className="flex h-[160px] items-center justify-center rounded-lg"
          style={{ background: isDark ? 'rgba(255,255,255,0.04)' : '#fafaf8' }}
        >
          <p className="text-[12px]" style={{ color: subColor }}>Sin datos para el período seleccionado</p>
        </div>
      ) : (
        <div className="h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={BLOX.brandLight} stopOpacity={isDark ? 0.35 : 0.28} />
                  <stop offset="100%" stopColor={BLOX.brandLight} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="4 4" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fill: axisColor, fontSize: 10 }}
                minTickGap={24}
                interval="preserveStartEnd"
                dy={6}
              />
              <YAxis
                domain={[1, 10]}
                ticks={[2, 4, 6, 8, 10]}
                tickLine={false}
                axisLine={false}
                tick={{ fill: axisColor, fontSize: 10 }}
                width={32}
              />
              <Tooltip
                cursor={{ stroke: gridColor, strokeWidth: 1 }}
                content={<RpeTooltip dark={isDark} />}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="rpe"
                stroke={BLOX.brand}
                strokeWidth={2.5}
                fill={`url(#${gradientId})`}
                dot={<RpeDot />}
                activeDot={<RpeDot active />}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
