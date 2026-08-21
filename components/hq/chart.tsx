'use client'

/**
 * HQ — Gráfico de series semanales.
 *
 * Recharts ya está en el proyecto, así que no suma peso nuevo. Un solo
 * componente para todo el dashboard: líneas sobre semanas, sin decoración.
 */

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export type ChartSeries = { key: string; label: string; color: string }

type Props = {
  data: Record<string, string | number>[]
  series: ChartSeries[]
  height?: number
}

export function HqChart({ data, series, height = 260 }: Props) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`hq-grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.32} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="#252a33" strokeDasharray="2 4" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#626d7c', fontSize: 11 }}
            axisLine={{ stroke: '#252a33' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#626d7c', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={44}
          />
          <Tooltip
            contentStyle={{
              background: '#13161b',
              border: '1px solid #252a33',
              borderRadius: 10,
              fontSize: 12,
              color: '#e9edf3',
            }}
            labelStyle={{ color: '#98a2b1', marginBottom: 4 }}
            labelFormatter={(label) => `Semana del ${label}`}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: '#98a2b1', paddingTop: 8 }}
            iconType="plainline"
            iconSize={14}
          />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#hq-grad-${s.key})`}
              dot={false}
              activeDot={{ r: 3.5 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
