'use client'

import { cn } from '@/lib/utils'
import { formatClock } from '@/lib/timer/engine'
import type { SegmentKind } from '@/lib/timer/types'

/**
 * El anillo: progreso del tramo actual + el número grande.
 *
 * El color dice qué te toca hacer sin que tengas que leer. El número no cambia
 * nunca de ancho (tabular-nums) para que no baile a dos metros de distancia.
 */

export const SEGMENT_COLOR: Record<SegmentKind, string> = {
  prepare: 'var(--status-recovery-text)',
  work:    'var(--app-accent-fg)',
  rest:    'var(--status-restriction-text)',
  open:    'var(--app-accent-fg)',
}

const R = 45
const CIRC = 2 * Math.PI * R

export function TimerRing({
  displayMs,
  progress,
  kind,
  label,
  countingIn,
  done,
  hint,
}: {
  displayMs: number
  /** 0 → 1. Null cuando el tramo es abierto (no hay contra qué medir). */
  progress: number | null
  kind: SegmentKind
  label: string
  countingIn: boolean
  done: boolean
  /** Línea chica bajo el número: "12 reps", "Ronda 3", etc. */
  hint?: string | null
}) {
  const color = done ? 'var(--app-accent-fg)' : SEGMENT_COLOR[kind]
  const text = formatClock(displayMs)

  // El reloj pasa de "4:22" a "1:04:22": achicamos para que nunca desborde.
  const size = text.length >= 7 ? 'text-[44px]' : text.length >= 5 ? 'text-[58px]' : 'text-[68px]'

  const dash = progress === null ? CIRC : CIRC * (1 - Math.min(1, Math.max(0, progress)))

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[280px]">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        {/* Riel */}
        <circle
          cx="50" cy="50" r={R}
          fill="none"
          stroke="var(--app-surface-4)"
          strokeWidth="4"
        />
        {/* Progreso */}
        <circle
          cx="50" cy="50" r={R}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={done ? 0 : dash}
          className={cn(
            'transition-[stroke-dashoffset] duration-100 ease-linear',
            progress === null && !done && 'opacity-25',
          )}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={cn(
            'font-black leading-none tabular-nums transition-transform duration-150',
            size,
            countingIn && 'scale-110',
          )}
          style={{ color: countingIn ? color : 'var(--app-text)' }}
        >
          {text}
        </span>
        <span
          className="mt-2 text-[12px] font-bold uppercase tracking-[0.14em]"
          style={{ color }}
        >
          {done ? 'Terminado' : label}
        </span>
        {hint && (
          <span className="mt-1 text-[13px] font-semibold text-(color:--app-text-muted)">
            {hint}
          </span>
        )}
      </div>
    </div>
  )
}
