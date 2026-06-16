'use client'

import * as React from 'react'
import { formatTonnage, type PeriodizationSummary } from '@/lib/blox-admin/periodization'

/* ─── Chart de periodización ───────────────────────────────────────────────
   SVG hecho a mano (sin libs) con la paleta Blox. Muestra la "onda" de carga
   del mesociclo: una barra por semana, con el deload resaltado en ámbar. */

const GREEN = '#2a6b4a'
const GREEN_LIGHT = '#3a8b60'
const AMBER = '#d97706'
const AMBER_LIGHT = '#f59e0b'
const TRACK = '#edece7'

export function PeriodizationChart({ summary }: { summary: PeriodizationSummary }) {
  const { weeks, primaryMetric, maxTonnage, maxSets } = summary
  const max = primaryMetric === 'tonnage' ? maxTonnage : maxSets
  const valueOf = (w: PeriodizationSummary['weeks'][number]) =>
    primaryMetric === 'tonnage' ? w.tonnage : w.totalSets
  const labelOf = (v: number) =>
    primaryMetric === 'tonnage' ? formatTonnage(v) : String(v)

  // Layout en coordenadas SVG; el viewBox lo escala al ancho del contenedor.
  const H = 150
  const TOP = 22       // espacio para la etiqueta de valor
  const BOTTOM = 22    // espacio para "S1, S2…"
  const COL = 46       // ancho por semana
  const BAR_W = 26
  const W = Math.max(weeks.length * COL, COL)
  const plotH = H - TOP - BOTTOM
  const safeMax = max > 0 ? max : 1

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Curva de carga del programa por semana"
        style={{ display: 'block' }}
      >
        <defs>
          <linearGradient id="bloxGreenBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GREEN_LIGHT} />
            <stop offset="100%" stopColor={GREEN} />
          </linearGradient>
          <linearGradient id="bloxAmberBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={AMBER_LIGHT} />
            <stop offset="100%" stopColor={AMBER} />
          </linearGradient>
        </defs>

        {/* Línea base */}
        <line x1={0} y1={TOP + plotH} x2={W} y2={TOP + plotH} stroke={TRACK} strokeWidth={1} />

        {weeks.map((w, i) => {
          const v = valueOf(w)
          const barH = Math.max((v / safeMax) * plotH, v > 0 ? 4 : 0)
          const x = i * COL + (COL - BAR_W) / 2
          const y = TOP + plotH - barH
          const cx = i * COL + COL / 2
          return (
            <g key={w.week}>
              {/* Track tenue de la barra */}
              <rect x={x} y={TOP} width={BAR_W} height={plotH} rx={6} fill={TRACK} opacity={0.35} />
              {/* Barra */}
              {barH > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={BAR_W}
                  height={barH}
                  rx={6}
                  fill={w.isDeload ? 'url(#bloxAmberBar)' : 'url(#bloxGreenBar)'}
                />
              )}
              {/* Valor arriba */}
              <text
                x={cx}
                y={y - 6}
                textAnchor="middle"
                fontSize={11}
                fontWeight={700}
                fill={w.isDeload ? AMBER : '#302f2b'}
              >
                {v > 0 ? labelOf(v) : '—'}
              </text>
              {/* Etiqueta de semana */}
              <text
                x={cx}
                y={H - 7}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill={w.isDeload ? AMBER : '#8f8e8b'}
              >
                {w.isDeload ? `S${w.week}↓` : `S${w.week}`}
              </text>
            </g>
          )
        })}
      </svg>

      {/* Leyenda */}
      <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-[#8f8e8b]">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm" style={{ background: GREEN }} />
          {primaryMetric === 'tonnage' ? 'Tonelaje (kg×reps)' : 'Series totales'}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-sm" style={{ background: AMBER }} />
          Deload
        </span>
      </div>
    </div>
  )
}
