'use client'

/**
 * RpeTrendChart — Gráfico de puntos SVG para tendencia de esfuerzo (RPE).
 *
 * Inspirado en la referencia "Cómo fue tu ánimo": eje Y categórico (1-10),
 * puntos coloreados por intensidad, línea suave conectora, grilla punteada.
 *
 * Props:
 *   sessions — array de { rpe, logged_at } ordenadas de más vieja a más nueva
 *   title    — título del bloque (default: "Tendencia de esfuerzo")
 *   showFilter — mostrar segment control semanal/mensual
 */

import * as React from 'react'
import { format, subDays, subMonths, isAfter, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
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
}

// ─── Color por RPE ────────────────────────────────────────────────────────────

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
    <div
      className={cn(
        'flex rounded-xl p-0.5',
        dark ? 'bg-white/10' : 'bg-[#f0efea]',
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex-1 rounded-[10px] px-3 py-1.5 text-[12px] font-bold transition-all',
              active
                ? dark
                  ? 'bg-white text-[#0c1e14] shadow-sm'
                  : 'bg-white text-[#302f2b] shadow-sm'
                : dark
                  ? 'text-white/60 hover:text-white/80'
                  : 'text-[#8f8e8b] hover:text-[#302f2b]',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

// ─── Tooltip ─────────────────────────────────────────────────────────────────

function Tooltip({
  x, y, rpe, date, dark,
}: {
  x: number; y: number; rpe: number; date: string; dark?: boolean
}) {
  return (
    <g>
      <foreignObject
        x={x - 52}
        y={y - 68}
        width={104}
        height={56}
        style={{ overflow: 'visible' }}
      >
        <div
          className="flex flex-col items-center rounded-xl px-3 py-2 shadow-lg"
          style={{
            background: dark ? 'rgba(12,30,20,0.95)' : '#302f2b',
            border: `2px solid ${rpeColor(rpe)}`,
          }}
        >
          <span className="text-[18px] font-black leading-none" style={{ color: rpeColor(rpe) }}>
            {rpe}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wide text-white/60">
            {rpeLabel(rpe)}
          </span>
          <span className="mt-0.5 text-[10px] text-white/40">{date}</span>
        </div>
      </foreignObject>
      {/* Triángulo del tooltip */}
      <polygon
        points={`${x - 6},${y - 14} ${x + 6},${y - 14} ${x},${y - 6}`}
        fill={rpeColor(rpe)}
      />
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
}: RpeTrendChartProps) {
  const [filter, setFilter] = React.useState<'semanal' | 'mensual'>('mensual')
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)

  // ── Filtrar sesiones según período + ordenar cronológico (viejo → nuevo) ────
  // Ordenamos acá adentro para que el eje X lea siempre izquierda = pasado,
  // sin importar en qué orden lleguen las sesiones (club/coach/atleta difieren).
  const cutoff = filter === 'semanal' ? subDays(new Date(), 7) : subMonths(new Date(), 1)
  const filtered = React.useMemo(
    () =>
      sessions
        .filter((s) => s.rpe != null && isAfter(parseISO(s.logged_at), cutoff))
        .sort((a, b) => parseISO(a.logged_at).getTime() - parseISO(b.logged_at).getTime()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions, filter],
  )

  // ── Dimensiones del SVG ───────────────────────────────────────────────────
  const W = 480
  const H = 180
  const PAD_L = 32   // espacio eje Y
  const PAD_R = 16
  const PAD_T = 24
  const PAD_B = 36   // espacio eje X

  const chartW = W - PAD_L - PAD_R
  const chartH = H - PAD_T - PAD_B

  const RPE_MIN = 1
  const RPE_MAX = 10
  const rpeRange = RPE_MAX - RPE_MIN

  // ── Mapeo de coordenadas ─────────────────────────────────────────────────
  function toX(i: number): number {
    if (filtered.length <= 1) return PAD_L + chartW / 2
    return PAD_L + (i / (filtered.length - 1)) * chartW
  }

  function toY(rpe: number): number {
    return PAD_T + chartH - ((rpe - RPE_MIN) / rpeRange) * chartH
  }

  // ── Polilínea ─────────────────────────────────────────────────────────────
  const polyPoints = filtered
    .map((s, i) => `${toX(i)},${toY(s.rpe)}`)
    .join(' ')

  // ── Líneas de grilla Y ───────────────────────────────────────────────────
  const gridLevels = [2, 4, 6, 8, 10]

  // ── Promedio ──────────────────────────────────────────────────────────────
  const avg = filtered.length > 0
    ? (filtered.reduce((acc, s) => acc + s.rpe, 0) / filtered.length).toFixed(1)
    : null

  // ── Colores según modo ────────────────────────────────────────────────────
  const textMuted   = dark ? 'rgba(255,255,255,0.35)' : '#b7b6b1'
  const gridColor   = dark ? 'rgba(255,255,255,0.07)' : '#f0efea'
  const bgCard      = dark ? 'transparent' : '#ffffff'
  const borderCard  = dark ? 'rgba(255,255,255,0.10)' : '#edece7'
  const titleColor  = dark ? '#ffffff' : '#302f2b'
  const subColor    = dark ? 'rgba(255,255,255,0.5)' : '#8f8e8b'

  // ── Estado vacío ─────────────────────────────────────────────────────────
  if (filtered.length === 0) {
    return (
      <div
        className={cn('rounded-2xl border p-5', className)}
        style={{ background: bgCard, borderColor: borderCard }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[13px] font-bold" style={{ color: titleColor }}>{title}</p>
            <p className="mt-0.5 text-[11px]" style={{ color: subColor }}>Sin registros con RPE</p>
          </div>
          {showFilter && (
            <SegmentControl
              options={[{ value: 'semanal', label: 'Semana' }, { value: 'mensual', label: 'Mes' }]}
              value={filter}
              onChange={setFilter}
              dark={dark}
            />
          )}
        </div>
        <div className="flex h-[120px] items-center justify-center rounded-xl" style={{ background: dark ? 'rgba(255,255,255,0.04)' : '#fafaf8' }}>
          <p className="text-[12px]" style={{ color: subColor }}>Sin datos para el período seleccionado</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn('rounded-2xl border p-5', className)}
      style={{ background: bgCard, borderColor: borderCard }}
    >
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div>
            <p className="text-[13px] font-bold" style={{ color: titleColor }}>{title}</p>
            <p className="mt-0.5 text-[11px]" style={{ color: subColor }}>
              {filter === 'semanal' ? 'Últimos 7 días' : 'Último mes'} · {filtered.length} registros
            </p>
          </div>
          {/* Promedio */}
          {avg && (
            <div
              className="flex flex-col items-center rounded-xl px-3 py-1.5"
              style={{ background: rpeBg(parseFloat(avg)) }}
            >
              <span className="text-[20px] font-black leading-none" style={{ color: rpeColor(parseFloat(avg)) }}>
                {avg}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest" style={{ color: rpeColor(parseFloat(avg)) }}>
                PROM.
              </span>
            </div>
          )}
        </div>
        {showFilter && (
          <SegmentControl
            options={[{ value: 'semanal', label: 'Semana' }, { value: 'mensual', label: 'Mes' }]}
            value={filter}
            onChange={setFilter}
            dark={dark}
          />
        )}
      </div>

      {/* SVG */}
      <div className="relative w-full overflow-hidden" style={{ height: H }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          style={{ overflow: 'visible' }}
        >
          {/* Grilla horizontal punteada */}
          {gridLevels.map((lvl) => (
            <g key={lvl}>
              <line
                x1={PAD_L}
                x2={W - PAD_R}
                y1={toY(lvl)}
                y2={toY(lvl)}
                stroke={gridColor}
                strokeWidth={1}
                strokeDasharray="4 4"
              />
              <text
                x={PAD_L - 6}
                y={toY(lvl) + 4}
                textAnchor="end"
                fontSize={10}
                fill={textMuted}
                fontFamily="'Satoshi', system-ui, sans-serif"
                fontWeight={600}
              >
                {lvl}
              </text>
            </g>
          ))}

          {/* Línea conectora (gradiente de color) */}
          {filtered.length > 1 && (
            <polyline
              points={polyPoints}
              fill="none"
              stroke={dark ? 'rgba(255,255,255,0.15)' : '#e5e4df'}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Puntos */}
          {filtered.map((s, i) => {
            const cx = toX(i)
            const cy = toY(s.rpe)
            const hovered = hoveredIdx === i
            const dateLabel = format(parseISO(s.logged_at), 'd MMM', { locale: es })
            const color = rpeColor(s.rpe)

            return (
              <g key={s.id ?? i}>
                {/* Halo de hover */}
                {hovered && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={14}
                    fill={color}
                    opacity={0.12}
                  />
                )}
                {/* Anillo exterior */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={hovered ? 9 : 7}
                  fill="white"
                  stroke={color}
                  strokeWidth={hovered ? 3 : 2.5}
                  style={{ transition: 'r 0.15s ease, stroke-width 0.15s ease' }}
                />
                {/* Punto interior */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={hovered ? 5 : 3.5}
                  fill={color}
                  style={{ transition: 'r 0.15s ease' }}
                />
                {/* Área de hover (invisible, más grande para UX) */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={18}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
                {/* Etiqueta X (fecha) */}
                {(i === 0 || i === filtered.length - 1 || i % Math.ceil(filtered.length / 4) === 0) && (
                  <text
                    x={cx}
                    y={H - 4}
                    textAnchor="middle"
                    fontSize={9}
                    fill={textMuted}
                    fontFamily="'Satoshi', system-ui, sans-serif"
                  >
                    {dateLabel}
                  </text>
                )}
              </g>
            )
          })}

          {/* Tooltip del punto hover */}
          {hoveredIdx !== null && filtered[hoveredIdx] && (
            <Tooltip
              x={toX(hoveredIdx)}
              y={toY(filtered[hoveredIdx]!.rpe)}
              rpe={filtered[hoveredIdx]!.rpe}
              date={format(parseISO(filtered[hoveredIdx]!.logged_at), 'd MMM', { locale: es })}
              dark={dark}
            />
          )}
        </svg>
      </div>
    </div>
  )
}
