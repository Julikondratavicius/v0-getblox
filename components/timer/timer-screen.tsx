'use client'

import { useState } from 'react'
import {
  IconX, IconVolume, IconVolumeOff, IconBulb, IconBulbOff,
  IconPlayerPlayFilled, IconPlayerPauseFilled, IconRotate,
  IconPlayerTrackNextFilled,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { describeSpec, formatClock } from '@/lib/timer/engine'
import { timerModeMeta } from '@/lib/timer/presets'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useMediaSession } from '@/hooks/useMediaSession'
import { TimerRing } from './timer-ring'
import type { UseTimerResult } from '@/hooks/useTimer'

/**
 * La pantalla del cronómetro corriendo.
 *
 * Reglas duras de UX (docs/cronometros.md §9):
 *  · todos los controles en el tercio inferior — se maneja con el pulgar
 *  · el botón de rondas lejos del de pausa: cortar un AMRAP a los 14 minutos
 *    por error es algo que no se perdona
 *  · nada de sombras (los botones de BLOX son flat)
 *  · ningún color hardcodeado: tokens --app-* para que el modo noche funcione
 */
export function TimerScreen({
  timer,
  onClose,
}: {
  timer: UseTimerResult
  onClose: () => void
}) {
  const {
    spec, timeline, position, isIdle, isRunning, isPaused, isDone,
    rounds, laps, muted, setMuted, keepAwake, setKeepAwake,
  } = timer

  const [confirmExit, setConfirmExit] = useState(false)

  const meta = timerModeMeta(spec.mode)
  const title = spec.label || meta.label

  // Pantalla encendida solo mientras corre de verdad.
  const wake = useWakeLock(isRunning && keepAwake)

  const roundLine =
    position.round && position.totalRounds
      ? `Ronda ${position.round} de ${position.totalRounds}`
      : null

  useMediaSession({
    active: !isIdle,
    title,
    subtitle: roundLine ?? describeSpec(spec),
    playing: isRunning,
    onPlay: timer.resume,
    onPause: timer.pause,
    onStop: timer.reset,
    onNext: timeline.segments.length > 1 ? timer.skip : undefined,
  })

  const segProgress =
    position.segment.durationMs === null || position.segment.durationMs === 0
      ? null
      : position.segmentElapsedMs / position.segment.durationMs

  const hint = position.segment.targetReps
    ? `${position.segment.targetReps} reps`
    : null

  // El cronómetro libre lleva vueltas; AMRAP y For Time llevan rondas.
  const bigAction: 'lap' | 'round' | null =
    isIdle || isDone
      ? null
      : spec.mode === 'stopwatch'
        ? 'lap'
        : timeline.countsRounds
          ? 'round'
          : null

  function handleClose() {
    if (isRunning && !confirmExit) { setConfirmExit(true); return }
    timer.reset()
    onClose()
  }

  return (
    // Overlay fijo: tapa la nav de abajo sin que el shell tenga que saber nada
    // del cronómetro. Centrado y acotado igual que el resto de la app.
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col overflow-y-auto bg-(--app-bg)">
      {/* ── Barra superior ──────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-between px-4 pb-2"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))' }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="flex size-10 items-center justify-center rounded-xl bg-(--app-surface) text-(color:--app-text) active:opacity-70"
          aria-label="Cerrar cronómetro"
        >
          <IconX size={20} stroke={2} />
        </button>

        <div className="text-center">
          <p className="text-[15px] font-black text-(color:--app-text)">{title}</p>
          <p className="text-[11px] font-semibold text-(color:--app-text-muted)">
            {describeSpec(spec)}
          </p>
        </div>

        <div className="flex gap-1.5">
          <IconToggle
            on={!muted}
            onClick={() => setMuted(!muted)}
            OnIcon={IconVolume}
            OffIcon={IconVolumeOff}
            label={muted ? 'Activar sonido' : 'Silenciar'}
          />
          <IconToggle
            on={keepAwake && wake.supported}
            disabled={!wake.supported}
            onClick={() => setKeepAwake(!keepAwake)}
            OnIcon={IconBulb}
            OffIcon={IconBulbOff}
            label={keepAwake ? 'Dejar que la pantalla se apague' : 'Mantener la pantalla encendida'}
          />
        </div>
      </div>

      {confirmExit && (
        <div className="mx-4 mb-2 flex items-center gap-3 rounded-xl border border-(--app-border) bg-(--app-surface) px-3 py-2.5">
          <p className="flex-1 text-[13px] font-semibold text-(color:--app-text)">
            El cronómetro está corriendo. ¿Salir igual?
          </p>
          <button
            type="button"
            onClick={() => setConfirmExit(false)}
            className="rounded-lg px-2.5 py-1.5 text-[13px] font-bold text-(color:--app-text-muted)"
          >
            Seguir
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg bg-(--app-btn) px-3 py-1.5 text-[13px] font-bold text-(color:--app-btn-fg)"
          >
            Salir
          </button>
        </div>
      )}

      {/* ── Anillo ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        {roundLine && (
          <p className="mb-5 text-[13px] font-black uppercase tracking-[0.16em] text-(color:--app-text-muted)">
            {roundLine}
          </p>
        )}

        <TimerRing
          displayMs={position.displayMs}
          progress={segProgress}
          kind={position.segment.kind}
          label={position.segment.label}
          countingIn={position.isCountingIn}
          done={isDone}
          hint={hint}
        />

        {timeline.totalMs !== null && !isIdle && (
          <p className="mt-6 text-[13px] font-semibold tabular-nums text-(color:--app-text-muted)">
            {formatClock(position.totalElapsedMs)} / {formatClock(timeline.totalMs)}
          </p>
        )}

        {laps.length > 0 && (
          <div className="mt-4 max-h-24 w-full max-w-[280px] overflow-y-auto">
            {laps.map((ms, i) => (
              <div
                key={i}
                className="flex justify-between border-b border-(--app-border-2) py-1.5 text-[13px]"
              >
                <span className="font-semibold text-(color:--app-text-muted)">Vuelta {i + 1}</span>
                <span className="font-bold tabular-nums text-(color:--app-text)">{formatClock(ms)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Botón grande de rondas/vueltas ──────────────────────────────── */}
      {bigAction && (
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={bigAction === 'lap' ? timer.lap : timer.addRound}
            className="w-full rounded-2xl bg-(--app-surface-3) py-6 text-center active:opacity-70"
          >
            <span className="block text-[13px] font-black uppercase tracking-[0.14em] text-(color:--app-text-muted)">
              {bigAction === 'lap' ? 'Vuelta' : 'Ronda'}
            </span>
            {bigAction === 'round' && (
              <span className="mt-0.5 block text-[34px] font-black leading-none tabular-nums text-(color:--app-text)">
                {rounds}
              </span>
            )}
          </button>
          {bigAction === 'round' && rounds > 0 && (
            <button
              type="button"
              onClick={timer.undoRound}
              className="mt-1.5 w-full py-1 text-[12px] font-bold text-(color:--app-text-faint) active:opacity-60"
            >
              Deshacer una ronda
            </button>
          )}
        </div>
      )}

      {/* ── Controles ───────────────────────────────────────────────────── */}
      <div
        className="flex items-center justify-center gap-8 px-4 pt-2"
        style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom, 24px))' }}
      >
        <button
          type="button"
          onClick={timer.reset}
          disabled={isIdle}
          className="flex size-12 items-center justify-center rounded-full bg-(--app-surface-3) text-(color:--app-text-muted) transition-opacity active:opacity-60 disabled:opacity-30"
          aria-label="Reiniciar"
        >
          <IconRotate size={22} stroke={2} />
        </button>

        <button
          type="button"
          onClick={timer.toggle}
          disabled={isDone}
          className={cn(
            'flex size-[76px] items-center justify-center rounded-full transition-opacity active:opacity-80',
            isDone && 'opacity-30',
          )}
          style={{ background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}
          aria-label={isRunning ? 'Pausar' : 'Empezar'}
        >
          {isRunning
            ? <IconPlayerPauseFilled size={30} />
            : <IconPlayerPlayFilled size={30} className="ml-1" />}
        </button>

        <button
          type="button"
          onClick={timer.skip}
          disabled={isIdle || isDone || timeline.segments.length <= 1}
          className="flex size-12 items-center justify-center rounded-full bg-(--app-surface-3) text-(color:--app-text-muted) transition-opacity active:opacity-60 disabled:opacity-30"
          aria-label="Saltar al siguiente tramo"
        >
          <IconPlayerTrackNextFilled size={20} />
        </button>
      </div>

      {isPaused && (
        <p className="pb-3 text-center text-[12px] font-bold uppercase tracking-[0.16em] text-(color:--app-text-faint)">
          En pausa
        </p>
      )}
    </div>
  )
}

// ── Piezas ──────────────────────────────────────────────────────────────────

function IconToggle({
  on, onClick, OnIcon, OffIcon, label, disabled,
}: {
  on: boolean
  onClick: () => void
  OnIcon: typeof IconVolume
  OffIcon: typeof IconVolume
  label: string
  disabled?: boolean
}) {
  const Icon = on ? OnIcon : OffIcon
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'flex size-10 items-center justify-center rounded-xl bg-(--app-surface) active:opacity-70 disabled:opacity-30',
        on ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)',
      )}
    >
      <Icon size={19} stroke={2} />
    </button>
  )
}
