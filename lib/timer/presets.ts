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

// ── Presets ─────────────────────────────────────────────────────────────────

export type TimerPreset = {
  id: string
  label: string
  detail: string
  spec: TimerSpec
}

export const TIMER_PRESETS: TimerPreset[] = [
  {
    id: 'tabata',
    label: 'Tabata',
    detail: '20s / 10s × 8',
    spec: { mode: 'intervals', rounds: 8, workSec: 20, restSec: 10, prepareSec: PREPARE, label: 'Tabata' },
  },
  {
    id: 'emom-12',
    label: 'EMOM 12',
    detail: '12 rondas de 1:00',
    spec: { mode: 'emom', rounds: 12, workSec: 60, prepareSec: PREPARE, label: 'EMOM 12' },
  },
  {
    id: 'amrap-20',
    label: 'AMRAP 20',
    detail: '20 minutos',
    spec: { mode: 'amrap', totalSec: 20 * 60, prepareSec: PREPARE, label: 'AMRAP 20' },
  },
  {
    id: 'e2mom-10',
    label: 'E2MOM 10',
    detail: '10 rondas de 2:00',
    spec: { mode: 'emom', rounds: 10, workSec: 120, prepareSec: PREPARE, label: 'E2MOM 10' },
  },
  {
    id: 'series-30-30',
    label: '30/30',
    detail: '30s / 30s × 10',
    spec: { mode: 'intervals', rounds: 10, workSec: 30, restSec: 30, prepareSec: PREPARE, label: '30/30' },
  },
  {
    id: 'fgb',
    label: 'Fight Gone Bad',
    detail: '1:00 / 1:00 × 15',
    spec: { mode: 'intervals', rounds: 15, workSec: 60, restSec: 60, prepareSec: PREPARE, label: 'Fight Gone Bad' },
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
