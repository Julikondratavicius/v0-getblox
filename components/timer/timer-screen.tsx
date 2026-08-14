'use client'

import { useState } from 'react'
import {
  IconX, IconVolume, IconVolumeOff, IconBulb, IconBulbOff,
  IconPlayerPlayFilled, IconPlayerPauseFilled, IconRotate,
  IconPlayerTrackNextFilled,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import {
  Drawer, DrawerContent, DrawerDescription, DrawerTitle,
} from '@/components/ui/drawer'
import { describeSpec, formatClock } from '@/lib/timer/engine'
import { timerModeMeta } from '@/lib/timer/presets'
import { buildTimerResult, type TimerResult } from '@/lib/timer/summary'
import { useWakeLock } from '@/hooks/useWakeLock'
import { useMediaSession } from '@/hooks/useMediaSession'
import { TimerRing } from './timer-ring'
import type { UseTimerResult } from '@/hooks/useTimer'

/**
 * La pantalla del timer corriendo.
 *
 * Reglas duras de UX (docs/cronometros.md §9):
 *  · todos los controles en el tercio inferior — se maneja con el pulgar
 *  · el botón de rondas lejos del de pausa: cortar un AMRAP a los 14 minutos
 *    por error es algo que no se perdona
 *  · nada de sombras (los botones de BLOX son flat)
 *  · ningún color hardcodeado: tokens --app-* para que el modo noche funcione
 *
 * Terminar NO es lo mismo que salir. La ✕ abandona (y avisa si hay cuenta viva);
 * "Finalizar" cierra la corrida y lleva al resumen.
 */
export function TimerScreen({
  timer,
  onClose,
  onFinish,
}: {
  timer: UseTimerResult
  onClose: () => void
  onFinish: (result: TimerResult) => void
}) {
  const {
    spec, timeline, position, isIdle, isRunning, isPaused, isDone,
    rounds, laps, muted, setMuted, keepAwake, setKeepAwake,
  } = timer

  const [confirmExit, setConfirmExit] = useState(false)

  const meta = timerModeMeta(spec.mode)
  const title = spec.label || meta.label
  const description = describeSpec(spec)

  // Pantalla encendida solo mientras corre de verdad.
  const wake = useWakeLock(isRunning && keepAwake)

  // Death by no sabe cuántas rondas tiene: sale "Ronda 3", sin "de N".
  const roundLine = position.round
    ? position.totalRounds
      ? `Ronda ${position.round} de ${position.totalRounds}`
      : `Ronda ${position.round}`
    : null

  // En los modos por rondas, "saltar" es saltar de ronda: se llama así.
  const hasRounds = timeline.totalRounds !== null

  useMediaSession({
    active: !isIdle,
    title,
    subtitle: roundLine ?? description,
    playing: isRunning,
    // La barra de la pantalla de bloqueo mide el timer entero. En los abiertos
    // (cronómetro libre, death by) no hay contra qué medir: va sin barra.
    position: timeline.totalMs
      ? {
          durationSec: timeline.totalMs / 1000,
          positionSec: position.totalElapsedMs / 1000,
        }
      : null,
    // Re-sincronizamos solo al cambiar de tramo o de estado. En el medio cuenta
    // el sistema operativo.
    syncKey: `${position.segmentIndex}:${isRunning}:${isDone}`,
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

  // Los modos abiertos (cronómetro, For Time sin tope) no terminan solos: el
  // que decide que la serie terminó es el atleta, y necesita cómo decirlo.
  const canFinishNow = !isIdle && !isDone && timeline.totalMs === null

  function handleClose() {
    // Solo molestamos con la confirmación si hay una cuenta viva que perder.
    if (isRunning) { setConfirmExit(true); return }
    doExit()
  }

  function doExit() {
    setConfirmExit(false)
    onClose()
  }

  function finish() {
    onFinish(buildTimerResult({
      spec, timeline, position, rounds, laps, completed: isDone,
    }))
  }

  return (
    // Overlay fijo: tapa la nav de abajo sin que el shell tenga que saber nada
    // del timer. Centrado y acotado igual que el resto de la app.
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
          aria-label="Salir del timer"
        >
          <IconX size={20} stroke={2} />
        </button>

        <div className="text-center">
          <p className="text-[15px] font-black text-(color:--app-text)">{title}</p>
          {/* En el cronómetro libre la descripción es igual al título: no la
              repetimos. */}
          {description !== title && (
            <p className="text-[11px] font-semibold text-(color:--app-text-muted)">
              {description}
            </p>
          )}
        </div>

        {/* Con ícono solo, nadie entiende qué hace el foquito. Van con nombre. */}
        <div className="flex gap-1">
          <IconToggle
            on={!muted}
            onClick={() => setMuted(!muted)}
            OnIcon={IconVolume}
            OffIcon={IconVolumeOff}
            caption="Sonido"
            label={muted ? 'Activar sonido' : 'Silenciar'}
          />
          <IconToggle
            on={keepAwake && wake.supported}
            disabled={!wake.supported}
            onClick={() => setKeepAwake(!keepAwake)}
            OnIcon={IconBulb}
            OffIcon={IconBulbOff}
            caption="Pantalla"
            label={keepAwake ? 'Dejar que la pantalla se apague' : 'Mantener la pantalla encendida'}
          />
        </div>
      </div>

      {/* Confirmación con el Drawer del design system, igual que el resto de la
          app del atleta (ver player-event-sheet). Antes era una barra inventada
          acá que no se parecía a nada. */}
      <Drawer open={confirmExit} onOpenChange={(open) => { if (!open) setConfirmExit(false) }}>
        <DrawerContent className="rounded-t-[24px] border-(color:--app-border) bg-(--app-surface) text-(color:--app-text)">
          <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
            <DrawerTitle className="text-left text-[20px] font-black leading-tight text-(color:--app-text)">
              El timer está corriendo
            </DrawerTitle>
            <DrawerDescription className="mt-1.5 text-left text-[14px] font-medium text-(color:--app-text-muted)">
              Si salís ahora se pierde la cuenta. ¿Querés salir igual?
            </DrawerDescription>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={doExit}
                className="w-full rounded-2xl bg-(--app-btn) py-3.5 text-[15px] font-black text-(color:--app-btn-fg) active:opacity-80"
              >
                Salir del timer
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="w-full rounded-2xl py-3 text-[15px] font-bold text-(color:--app-text-muted) active:opacity-60"
              >
                Seguir entrenando
              </button>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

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

      {/* ── Terminó solo: la única acción que importa es cerrar ─────────────
          Nada de un play apagado y un cartel de "listo". El timer se acabó:
          se finaliza y se ve el resumen. Volver a empezar queda abajo, en
          letra chica, para el que quiere otra vuelta del mismo formato. */}
      {isDone && (
        <div
          className="px-4 pt-2"
          style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 20px))' }}
        >
          <button
            type="button"
            onClick={finish}
            className="w-full rounded-2xl py-4 text-[16px] font-black active:opacity-80"
            style={{ background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}
          >
            Finalizar
          </button>
          <button
            type="button"
            onClick={timer.reset}
            className="mt-1.5 w-full py-2 text-[13px] font-bold text-(color:--app-text-muted) active:opacity-60"
          >
            Volver a empezar
          </button>
        </div>
      )}

      {/* ── Controles ───────────────────────────────────────────────────────
          Van con nombre debajo: un ícono de "reiniciar" y otro de "saltar" no
          se distinguen con el pulso a 170. Y NO hay cartel de "en pausa": el
          botón ya muestra play, decirlo dos veces es ruido. */}
      <div
        className={cn('flex items-end justify-center gap-7 px-4 pt-2', isDone && 'hidden')}
        style={{ paddingBottom: canFinishNow ? 8 : 'max(20px, env(safe-area-inset-bottom, 20px))' }}
      >
        <CtrlButton
          onClick={timer.reset}
          disabled={isIdle}
          caption="Reiniciar"
        >
          <IconRotate size={21} stroke={2} />
        </CtrlButton>

        <div className="flex flex-col items-center gap-1.5">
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
          <span className="text-[10px] font-bold text-(color:--app-text-faint)">
            {isRunning ? 'Pausar' : isPaused ? 'Seguir' : 'Empezar'}
          </span>
        </div>

        <CtrlButton
          onClick={timer.skip}
          disabled={isIdle || isDone || timeline.segments.length <= 1}
          caption={hasRounds ? 'Ronda' : 'Saltar'}
        >
          <IconPlayerTrackNextFilled size={19} />
        </CtrlButton>
      </div>

      {/* En los modos abiertos, terminar es una decisión del atleta. Va en
          texto y separado de los controles: nadie quiere cortar su For Time
          con el pulgar de más. */}
      {canFinishNow && (
        <div
          className="px-4"
          style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))' }}
        >
          <button
            type="button"
            onClick={finish}
            className="w-full py-2.5 text-[14px] font-black text-(color:--app-accent-fg) active:opacity-60"
          >
            Finalizar
          </button>
        </div>
      )}
    </div>
  )
}

// ── Piezas ──────────────────────────────────────────────────────────────────

function IconToggle({
  on, onClick, OnIcon, OffIcon, label, caption, disabled,
}: {
  on: boolean
  onClick: () => void
  OnIcon: typeof IconVolume
  OffIcon: typeof IconVolume
  label: string
  caption: string
  disabled?: boolean
}) {
  const Icon = on ? OnIcon : OffIcon
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex w-[52px] flex-col items-center gap-0.5 rounded-xl bg-(--app-surface) py-1.5 active:opacity-70 disabled:opacity-30',
        on ? 'text-(color:--app-accent-fg)' : 'text-(color:--app-text-faint)',
      )}
    >
      <Icon size={18} stroke={2} />
      <span className="text-[8.5px] font-bold leading-none">{caption}</span>
    </button>
  )
}

function CtrlButton({
  children, onClick, disabled, caption,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  caption: string
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={caption}
        className="flex size-12 items-center justify-center rounded-full bg-(--app-surface-3) text-(color:--app-text-muted) transition-opacity active:opacity-60 disabled:opacity-30"
      >
        {children}
      </button>
      <span className="text-[10px] font-bold text-(color:--app-text-faint)">{caption}</span>
    </div>
  )
}
