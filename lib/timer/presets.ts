// ════════════════════════════════════════════════════════════════════════════
// Cronómetro — metadata de los modos y presets de un tap.
//
// Los presets son "Blox asiste": están a mano, nunca pre-elegidos. El atleta
// que quiere armar su propio intervalo entra igual de rápido.
// ════════════════════════════════════════════════════════════════════════════

import {
  IconStopwatch, IconHourglass, IconFlagCheck, IconRepeat,
  IconClockPlay, IconBolt, IconTrendingUp, IconZzz,
} from '@tabler/icons-react'
import type { AppIcon } from '@/components/client-app/app-icons'
import type { TimerMode, TimerSpec } from './types'

/** Campos que el modo pide en la pantalla de configuración. */
export type TimerField = 'total' | 'rounds' | 'work' | 'rest' | 'reps'

export type TimerModeMeta = {
  value: TimerMode
  label: string
  /** Una línea que explica el modo sin jerga. */
  hint: string
  Icon: AppIcon
  fields: TimerField[]
  defaults: TimerSpec
  /** No aparece en la grilla de modos (se usa solo desde adentro del producto). */
  hidden?: boolean
}

const PREPARE = 10

export const TIMER_MODES: TimerModeMeta[] = [
  {
    value: 'stopwatch',
    label: 'Cronómetro',
    hint: 'Corre libre hasta que lo pares. Con vueltas.',
    Icon: IconStopwatch,
    fields: [],
    defaults: { mode: 'stopwatch', prepareSec: 0 },
  },
  {
    value: 'countdown',
    label: 'Cuenta atrás',
    hint: 'De un tiempo fijo hasta cero.',
    Icon: IconHourglass,
    fields: ['total'],
    defaults: { mode: 'countdown', totalSec: 60, prepareSec: 3 },
  },
  {
    value: 'amrap',
    label: 'AMRAP',
    hint: 'Máximas rondas en un tiempo fijo.',
    Icon: IconRepeat,
    fields: ['total'],
    defaults: { mode: 'amrap', totalSec: 20 * 60, prepareSec: PREPARE },
  },
  {
    value: 'emom',
    label: 'EMOM',
    hint: 'Cada minuto arranca una ronda nueva.',
    Icon: IconClockPlay,
    fields: ['rounds', 'work'],
    defaults: { mode: 'emom', rounds: 12, workSec: 60, prepareSec: PREPARE },
  },
  {
    value: 'intervals',
    label: 'Intervalos',
    hint: 'Trabajo y descanso, las rondas que quieras.',
    Icon: IconBolt,
    fields: ['rounds', 'work', 'rest'],
    defaults: { mode: 'intervals', rounds: 8, workSec: 20, restSec: 10, prepareSec: PREPARE },
  },
  {
    value: 'for_time',
    label: 'For Time',
    hint: 'Lo más rápido posible, con tope opcional.',
    Icon: IconFlagCheck,
    fields: ['total'],
    defaults: { mode: 'for_time', totalSec: 0, prepareSec: PREPARE },
  },
  {
    value: 'death_by',
    label: 'Death by',
    hint: 'Una rep más por ronda, hasta que no llegues.',
    Icon: IconTrendingUp,
    fields: ['work', 'reps'],
    defaults: { mode: 'death_by', rounds: 60, workSec: 60, startReps: 1, repsStep: 1, prepareSec: PREPARE },
  },
  {
    value: 'rest',
    label: 'Descanso',
    hint: 'Regresiva corta entre series.',
    Icon: IconZzz,
    fields: ['total'],
    defaults: { mode: 'rest', totalSec: 90, prepareSec: 0 },
    hidden: true,   // se dispara desde el ejercicio, no desde la grilla
  },
]

export function timerModeMeta(mode: TimerMode): TimerModeMeta {
  return TIMER_MODES.find((m) => m.value === mode) ?? TIMER_MODES[0]!
}

/** Los modos que se muestran en la grilla del cronómetro suelto. */
export const VISIBLE_MODES = TIMER_MODES.filter((m) => !m.hidden)

// ── El menú ─────────────────────────────────────────────────────────────────

export type TimerMenuItem = {
  id: string
  label: string
  detail: string
  Icon: AppIcon
  spec: TimerSpec
}

/**
 * Una sola lista, en el orden en que se usan.
 *
 * Los formatos con nombre propio (Tabata) entran como entrada directa, no como
 * una sección aparte: para el atleta "Tabata" no es una variante de
 * "Intervalos", es la cosa que va a hacer. Que por debajo sean el mismo modo es
 * problema nuestro, no suyo.
 */
export const TIMER_MENU: TimerMenuItem[] = [
  {
    id: 'stopwatch',
    label: 'Cronómetro',
    detail: 'Corre libre hasta que lo pares',
    Icon: IconStopwatch,
    spec: { mode: 'stopwatch', prepareSec: 0 },
  },
  {
    id: 'tabata',
    label: 'Tabata',
    detail: '20s de trabajo, 10s de pausa, 8 rondas',
    Icon: IconBolt,
    spec: { mode: 'intervals', rounds: 8, workSec: 20, restSec: 10, prepareSec: PREPARE, label: 'Tabata' },
  },
  {
    id: 'emom',
    label: 'EMOM',
    detail: 'Cada minuto arranca una ronda nueva',
    Icon: IconClockPlay,
    spec: { mode: 'emom', rounds: 12, workSec: 60, prepareSec: PREPARE },
  },
  {
    id: 'amrap',
    label: 'AMRAP',
    detail: 'Máximas rondas en un tiempo fijo',
    Icon: IconRepeat,
    spec: { mode: 'amrap', totalSec: 20 * 60, prepareSec: PREPARE },
  },
  {
    id: 'intervals',
    label: 'Intervalos',
    detail: 'Trabajo y pausa, a tu medida',
    Icon: IconBolt,
    spec: { mode: 'intervals', rounds: 10, workSec: 30, restSec: 30, prepareSec: PREPARE },
  },
  {
    id: 'for_time',
    label: 'For Time',
    detail: 'Lo más rápido posible, con tope opcional',
    Icon: IconFlagCheck,
    spec: { mode: 'for_time', totalSec: 0, prepareSec: PREPARE },
  },
  {
    id: 'countdown',
    label: 'Cuenta atrás',
    detail: 'De un tiempo fijo hasta cero',
    Icon: IconHourglass,
    spec: { mode: 'countdown', totalSec: 60, prepareSec: 3 },
  },
  {
    id: 'death_by',
    label: 'Death by',
    detail: 'Una rep más por ronda, hasta que no llegues',
    Icon: IconTrendingUp,
    spec: { mode: 'death_by', rounds: 60, workSec: 60, startReps: 1, repsStep: 1, prepareSec: PREPARE },
  },
]

/** Opciones rápidas del descanso entre series. */
export const REST_PRESETS_SEC = [60, 90, 120, 180]

// ── Normalización ───────────────────────────────────────────────────────────

/**
 * Completa un spec parcial con los defaults de su modo.
 * Todo spec que entra al motor pasa por acá: así un `{ mode: 'emom' }` suelto
 * (de un preset viejo en localStorage, o de un bloque mal configurado del
 * coach) nunca produce un timer roto.
 */
export function normalizeSpec(spec: TimerSpec): TimerSpec {
  const meta = timerModeMeta(spec.mode)
  return { ...meta.defaults, ...spec, mode: spec.mode }
}
