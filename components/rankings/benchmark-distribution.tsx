'use client'

import * as React from 'react'
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  estimarPercentil,
  formatTime,
  rangoTiempos,
  NIVELES,
  type Division,
} from '@/lib/rankings-data'

export function BenchmarkDistribution({
  division,
  userSeg,
}: {
  division: Division
  userSeg: number | null
}) {
  // Genero ~60 puntos a lo largo del rango de la división para una curva suave
  const data = React.useMemo(() => {
    const { min, max } = rangoTiempos(division)
    const pts: { seg: number; percentil: number }[] = []
    const steps = 60
    for (let i = 0; i <= steps; i++) {
      const seg = min + ((max - min) * i) / steps
      pts.push({ seg: Math.round(seg), percentil: estimarPercentil(seg, division) })
    }
    return pts
  }, [division])

  const bands = NIVELES[division]

  return (
    <div className="w-full">
      <div className="h-[200px] w-full sm:h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: -18 }}>
            <defs>
              <linearGradient id="distFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2a6b4a" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#2a6b4a" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="seg"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(s) => formatTime(s)}
              tick={{ fontSize: 10, fill: 'var(--color-muted-foreground, #8f8e8b)' }}
              tickCount={5}
              stroke="var(--color-border, #edece7)"
            />
            <YAxis
              dataKey="percentil"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 10, fill: 'var(--color-muted-foreground, #8f8e8b)' }}
              tickCount={5}
              stroke="var(--color-border, #edece7)"
            />
            <Tooltip
              formatter={(v: number) => [`Superás al ${v}%`, 'Percentil']}
              labelFormatter={(s: number) => `Tiempo: ${formatTime(s)}`}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid var(--color-border, #edece7)',
                fontSize: 12,
                fontFamily: 'inherit',
              }}
            />
            <Area
              type="monotone"
              dataKey="percentil"
              stroke="#2a6b4a"
              strokeWidth={2}
              fill="url(#distFill)"
            />
            {userSeg !== null && (
              <ReferenceLine
                x={userSeg}
                stroke="#3db870"
                strokeWidth={2}
                strokeDasharray="4 3"
                label={{
                  value: 'Tu tiempo',
                  position: 'top',
                  fontSize: 11,
                  fill: '#2a6b4a',
                  fontWeight: 700,
                }}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Leyenda de bandas de nivel */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        {bands.map((b) => (
          <div key={b.nivel} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: b.color }} />
            <span className="text-[11px] font-medium text-muted-foreground">{b.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground/60">
        Curva estimada a partir de promedios globales de Hyrox. No son datos oficiales.
      </p>
    </div>
  )
}
