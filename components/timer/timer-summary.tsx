'use client'

/**
 * El cierre del timer.
 *
 * Antes el timer terminaba y no pasaba nada: el reloj quedaba en cero, el botón
 * de play apagado, y el atleta se iba con la ✕. Terminar un Tabata merece más
 * que eso — es el momento de mayor emoción de la pantalla.
 *
 * Sigue la misma gramática que el cierre de sesión (components/client-app/
 * session-close.tsx): ícono, titular, evidencia en números, y una salida clara.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import confetti from 'canvas-confetti'
import {
  IconCheck, IconClock, IconRepeat, IconFlag, IconHome, IconStopwatch,
} from '@tabler/icons-react'
import { formatClock } from '@/lib/timer/engine'
import { finishHeadline, type TimerResult } from '@/lib/timer/summary'

export function TimerSummary({
  result,
  token,
  onAgain,
}: {
  result: TimerResult
  token: string
  onAgain: () => void
}) {
  const [mounted, setMounted] = useState(false)

  // Confetti una sola vez, apenas entra. Respeta a quien pidió menos
  // movimiento en el sistema: ahí la pantalla entra igual, sin fiesta.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true))
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const t = window.setTimeout(() => {
      if (!reduce) {
        confetti({
          particleCount: 70,
          spread: 72,
          origin: { y: 0.42 },
          colors: ['#2a6b4a', '#3db870', '#72e0a0', '#F0F2EF'],
        })
      }
      navigator.vibrate?.([40, 20, 40])
    }, 220)

    return () => { cancelAnimationFrame(raf); window.clearTimeout(t) }
  }, [])

  // "6 de 8" cuando había un plan: si cortó antes, el resumen lo dice.
  const roundsLine =
    result.rounds === null
      ? null
      : result.totalRounds !== null
        ? `${result.rounds} de ${result.totalRounds}`
        : String(result.rounds)

  const bestLap = result.laps.length > 1
    ? Math.min(...result.laps.slice(1).map((ms, i) => ms - result.laps[i]!))
    : null

  return (
    // Overlay a pantalla completa, igual que el reloj: la nav de abajo no tiene
    // nada que hacer en el cierre.
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col overflow-y-auto bg-(--app-bg) px-6 pb-8 text-center">
      <div
        className="flex flex-1 flex-col"
        style={{ paddingTop: 'max(56px, env(safe-area-inset-top, 56px))' }}
      >
        <div
          className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl transition-transform duration-500"
          style={{
            background: 'var(--app-accent-soft)',
            transform: mounted ? 'scale(1)' : 'scale(0.8)',
          }}
        >
          <IconCheck className="size-8 text-(color:--app-accent-fg)" stroke={2.5} />
        </div>

        <h2 className="text-[24px] font-black leading-tight text-(color:--app-text)">
          {finishHeadline(result)}
        </h2>
        <p className="mt-1.5 text-[13px] font-medium text-(color:--app-text-muted)">
          {result.description}
        </p>

        <div className="mt-7 space-y-2 text-left">
          <StatRow
            icon={<IconClock className="size-[18px]" stroke={2} />}
            label="Tiempo"
            value={formatClock(result.workedMs)}
          />
          {roundsLine && (
            <StatRow
              icon={<IconRepeat className="size-[18px]" stroke={2} />}
              label="Rondas"
              value={roundsLine}
            />
          )}
          {result.laps.length > 0 && (
            <StatRow
              icon={<IconStopwatch className="size-[18px]" stroke={2} />}
              label="Vueltas"
              value={String(result.laps.length)}
            />
          )}
          {bestLap !== null && (
            <StatRow
              icon={<IconFlag className="size-[18px]" stroke={2} />}
              label="Vuelta más rápida"
              value={formatClock(bestLap)}
            />
          )}
        </div>
      </div>

      <div className="mt-8 space-y-2">
        <Link
          href={`/c/${token}`}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-black transition-transform active:scale-[0.98]"
          style={{ background: 'var(--app-btn)', color: 'var(--app-btn-fg)' }}
        >
          <IconHome className="size-4" stroke={2.25} />
          Ir al inicio
        </Link>
        <button
          type="button"
          onClick={onAgain}
          className="block w-full py-2.5 text-[13px] font-bold text-(color:--app-accent-fg) active:opacity-60"
        >
          Hacer otro timer
        </button>
      </div>
    </div>
  )
}

function StatRow({
  icon, label, value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-(--app-border) bg-(--app-surface) px-4 py-3.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-(--app-accent-soft) text-(color:--app-accent-fg)">
        {icon}
      </span>
      <p className="flex-1 text-[13px] font-semibold text-(color:--app-text-muted)">{label}</p>
      <p className="text-[16px] font-black tabular-nums text-(color:--app-text)">{value}</p>
    </div>
  )
}
