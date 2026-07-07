'use client'

import * as React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts'
import { formatTonnage, type PeriodizationSummary } from '@/lib/blox-admin/periodization'

const GREEN = '#3a8b60'
const AMBER = '#d97706'

/* ── Tooltip personalizado ── */
function PeriodTooltip({
  active,
  payload,
  primaryMetric,
}: {
  active?: boolean
  payload?: { payload: ChartRow }[]
  primaryMetric: 'tonnage' | 'sets'
}) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div
      className="rounded-xl border border-[#E7EAE6] bg-white px-3 py-2.5 shadow-lg"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      <p className="text-[12px] font-bold text-[#0C0E0C]">Semana {d.week}</p>
      {d.isDeload && (
        <p className="text-[11px] font-semibold text-[#d97706]">↓ Deload</p>
      )}
      <p className="mt-0.5 text-[12px] text-[#667069]">
        {primaryMetric === 'tonnage'
          ? `${formatTonnage(d.rawValue)} kg`
          : `${d.rawValue} series`}
      </p>
    </div>
  )
}

/* ── Label encima de cada barra ── */
function BarLabel(props: {
  x?: number; y?: number; width?: number; value?: string; isDeload?: boolean
}) {
  const { x = 0, y = 0, width = 0, value, isDeload } = props
  if (!value || value === '—') return null
  return (
    <text
      x={x + width / 2}
      y={y - 5}
      textAnchor="middle"
      fontSize={10}
      fontWeight={700}
      fill={isDeload ? AMBER : '#0C0E0C'}
    >
      {value}
    </text>
  )
}

type ChartRow = {
  week: number
  value: number
  rawValue: number
  label: string
  isDeload: boolean
  xLabel: string
}

export function PeriodizationChart({ summary }: { summary: PeriodizationSummary }) {
  const { weeks, primaryMetric } = summary

  const data: ChartRow[] = weeks.map((w) => {
    const raw = primaryMetric === 'tonnage' ? w.tonnage : w.totalSets
    return {
      week: w.week,
      value: raw,
      rawValue: raw,
      label: raw > 0 ? (primaryMetric === 'tonnage' ? formatTonnage(raw) : String(raw)) : '—',
      isDeload: w.isDeload,
      xLabel: w.isDeload ? `S${w.week}↓` : `S${w.week}`,
    }
  })

  return (
    <div className="w-full" role="img" aria-label="Curva de carga del programa por semana">
      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} barSize={22} margin={{ top: 22, right: 8, left: 8, bottom: 0 }}>
          <XAxis
            dataKey="xLabel"
            tick={{ fontSize: 10, fontWeight: 600, fill: '#667069' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={(props) => (
              <PeriodTooltip
                active={props.active}
                payload={props.payload as { payload: ChartRow }[]}
                primaryMetric={primaryMetric}
              />
            )}
            cursor={{ fill: '#F3F5F2', radius: 6 }}
          />
          <Bar dataKey="value" radius={[6, 6, 3, 3]} isAnimationActive={false}>
            <LabelList
              content={(props) => {
                const idx = typeof props.index === 'number' ? props.index : -1
                const row = data[idx]
                return (
                  <BarLabel
                    x={Number(props.x)}
                    y={Number(props.y)}
                    width={Number(props.width)}
                    value={row?.label}
                    isDeload={row?.isDeload}
                  />
                )
              }}
            />
            {data.map((row, idx) => (
              <Cell key={idx} fill={row.isDeload ? AMBER : GREEN} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      {/* Leyenda */}
      <div className="mt-1 flex items-center justify-center gap-4 text-[11px] text-[#667069]">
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
