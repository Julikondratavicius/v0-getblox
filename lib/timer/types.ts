// ════════════════════════════════════════════════════════════════════════════
// Cronómetro — contratos del motor.
//
// `TimerSpec` es la moneda de cambio entre el builder del coach y la app del
// atleta: un objeto plano, serializable, sin dependencias. Todo lo que corre en
// pantalla (el cronómetro suelto, el bloque de la sesión, el descanso entre
// series) es un TimerSpec distinto entrando al mismo motor.
//
// Ver docs/cronometros.md
// ════════════════════════════════════════════════════════════════════════════

export type TimerMode =
  | 'stopwatch'   // cuenta para arriba, libre
  | 'countdown'   // cuenta para abajo hasta cero
  | 'for_time'    // cuenta para arriba, corta en el time cap
  | 'amrap'       // cuenta para abajo, el atleta suma rondas
  | 'emom'        // reinicia cada X, N veces
  | 'intervals'   // trabajo/descanso × rondas (Tabata es un caso particular)
  | 'death_by'    // intervalo fijo, +N reps por ronda
  | 'rest'        // regresiva corta entre series

/** De dónde salió el spec. Sirve para devolverle el score al bloque (F3). */
export type TimerSource = {
  routineId?: string
  sectionId?: string
  exerciseId?: string
}

export type TimerSpec = {
  mode: TimerMode
  /** Cuenta atrás inicial ("3, 2, 1, ya"). 0 = arranca directo. */
  prepareSec?: number
  /** countdown / amrap / rest: duración. for_time: time cap (opcional). */
  totalSec?: number
  /** emom / intervals / death_by: cantidad de rondas. */
  rounds?: number
  /** emom / intervals / death_by: duración del tramo de trabajo. */
  workSec?: number
  /** intervals: descanso entre rondas. 0 = sin descanso. */
  restSec?: number
  /** death_by: reps de la primera ronda y cuánto sube por ronda. */
  startReps?: number
  repsStep?: number
  /** Etiqueta para la pantalla y para el widget de la pantalla de bloqueo. */
  label?: string
  source?: TimerSource
}

// ── Timeline ────────────────────────────────────────────────────────────────

export type SegmentKind =
  | 'prepare'  // la cuenta atrás previa
  | 'work'     // trabajo
  | 'rest'     // descanso
  | 'open'     // sin fin (cronómetro libre / for_time sin cap)

export type TimerSegment = {
  index: number
  kind: SegmentKind
  /** Ronda 1-based, o null si el modo no tiene rondas. */
  round: number | null
  /** Offset desde el arranque del timer, en ms. */
  startMs: number
  /** Duración en ms. `null` = abierto (no termina solo). */
  durationMs: number | null
  /** Texto corto para la pantalla: "Preparate", "Trabajo", "Descanso". */
  label: string
  /** death_by: cuántas reps toca esta ronda. */
  targetReps?: number
}

export type Timeline = {
  spec: TimerSpec
  segments: TimerSegment[]
  /** Duración total en ms, o null si el timer es abierto. */
  totalMs: number | null
  /** Cantidad de rondas, o null si el modo no las tiene. */
  totalRounds: number | null
  /**
   * El número grande cuenta para arriba (cronómetro / for time) o para abajo
   * (todo el resto). Durante `prepare` siempre cuenta para abajo.
   */
  countsUp: boolean
  /** El modo lleva contador de rondas manual (botón gigante). */
  countsRounds: boolean
}

// ── Posición resuelta ───────────────────────────────────────────────────────

export type TimerStatus = 'idle' | 'prepare' | 'running' | 'done'

export type TimerPosition = {
  status: TimerStatus
  segment: TimerSegment
  segmentIndex: number
  segmentElapsedMs: number
  /** ms que faltan para que termine el segmento. `null` si es abierto. */
  segmentRemainingMs: number | null
  totalElapsedMs: number
  /** ms que faltan para el final. `null` si el timer es abierto. */
  totalRemainingMs: number | null
  /** Lo que va en el número grande, en ms. */
  displayMs: number
  round: number | null
  totalRounds: number | null
  /** Está en los últimos 3 segundos del segmento (para el latido y los ticks). */
  isCountingIn: boolean
}

// ── Sonidos ─────────────────────────────────────────────────────────────────

export type CueSound =
  | 'tick'   // últimos 3 segundos
  | 'beep'   // cambio de segmento
  | 'final'  // terminó

export type Cue = {
  /** Offset desde el arranque, en ms. */
  atMs: number
  sound: CueSound
}

// ── Estado persistido ───────────────────────────────────────────────────────

/**
 * Lo que se guarda en localStorage. La clave es `startedAt` en epoch: con eso
 * el timer se reconstruye exacto después de bloquear la pantalla, cerrar la
 * app o volver 10 minutos más tarde. Nunca guardamos "segundos transcurridos".
 */
export type TimerSnapshot = {
  spec: TimerSpec
  /** epoch ms del arranque. null = configurado pero no arrancado. */
  startedAt: number | null
  /** epoch ms de la pausa vigente. null = no está pausado. */
  pausedAt: number | null
  /** ms acumulados en pausas anteriores. */
  pausedAccumMs: number
  /** Rondas que el atleta tapeó a mano. */
  rounds: number
  /** Vueltas del cronómetro libre, en ms desde el arranque. */
  laps: number[]
}
