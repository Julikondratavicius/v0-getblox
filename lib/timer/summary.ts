// ════════════════════════════════════════════════════════════════════════════
// Timer — el resultado de una corrida.
//
// Cuando el atleta toca "Finalizar", el reloj se resetea y la pantalla que
// sigue necesita saber qué pasó. Estos números se congelan ANTES del reset:
// el motor no guarda historia, y no queremos que la guarde.
// ════════════════════════════════════════════════════════════════════════════

import { describeSpec } from './engine'
import { timerModeMeta } from './presets'
import type { Timeline, TimerPosition, TimerSpec } from './types'

export type TimerResult = {
  spec: TimerSpec
  /** "Tabata", "EMOM", "Cronómetro" — como se llamaba en la pantalla. */
  title: string
  /** "20s/10s × 8" — el formato, en una línea. */
  description: string
  /** Tiempo entrenado, sin la cuenta atrás previa. */
  workedMs: number
  /** Rondas hechas: las que marcó el atleta o las que completó el timer. */
  rounds: number | null
  /** Rondas planificadas, si el modo las tenía. */
  totalRounds: number | null
  laps: number[]
  /** Llegó hasta el final solo, sin cortarlo a mano. */
  completed: boolean
}

/**
 * Congela lo que hizo el atleta en esta corrida.
 *
 * El tiempo sale del reloj, no de la suma de los tramos: si cortó un AMRAP a
 * los 6 minutos, el resumen dice 6 minutos y no 20.
 */
export function buildTimerResult({
  spec,
  timeline,
  position,
  rounds,
  laps,
  completed,
}: {
  spec: TimerSpec
  timeline: Timeline
  position: TimerPosition
  rounds: number
  laps: number[]
  completed: boolean
}): TimerResult {
  const prepare = timeline.segments[0]
  const prepareMs = prepare?.kind === 'prepare' ? (prepare.durationMs ?? 0) : 0

  // Las rondas manuales las tapea el atleta (AMRAP, For Time); las de los modos
  // por rondas las lleva el timer. Si no tapeó ninguna, no hay fila que mostrar:
  // "Rondas 0" en un cronómetro libre es ruido, no información.
  const roundsDone = timeline.countsRounds
    ? rounds > 0 ? rounds : null
    : timeline.totalRounds !== null
      ? completed
        ? timeline.totalRounds
        : position.round
      : null

  return {
    spec,
    title: spec.label || timerModeMeta(spec.mode).label,
    description: describeSpec(spec),
    workedMs: Math.max(0, position.totalElapsedMs - prepareMs),
    rounds: roundsDone,
    totalRounds: timeline.totalRounds,
    laps,
    completed,
  }
}

/**
 * El título de la pantalla de cierre. Dice QUÉ terminó, con el nombre que el
 * atleta eligió en el menú: "Terminaste tu Tabata" pega distinto que
 * "Sesión completada".
 */
export function finishHeadline(result: TimerResult): string {
  const { spec, title } = result

  if (spec.mode === 'stopwatch') return 'Terminaste tu sesión'
  if (spec.mode === 'rest') return 'Descanso terminado'
  if (spec.mode === 'countdown' && !spec.label) return 'Terminaste tu cuenta atrás'
  return `Terminaste tu ${title}`
}
