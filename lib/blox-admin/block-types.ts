// ════════════════════════════════════════════════════════════════════════════
// Tipos de bloque — gramática CrossFit / HYROX del motor de rutinas (Fase 1)
//
// Un "bloque" (routine_section) sabe QUÉ es. Eso permite que el builder muestre
// solo los campos que ese tipo necesita (divulgación progresiva) y que la app
// del atleta lo presente nativo. `type = null` = fuerza clásica (render legacy).
// ════════════════════════════════════════════════════════════════════════════

import {
  IconFlame, IconBarbell, IconBolt, IconRun, IconGauge,
  IconRun as IconHyrox, IconStretching, IconTarget, IconRulerMeasure,
  type IconProps,
} from '@tabler/icons-react'
import type { ComponentType } from 'react'

export type BlockType =
  | 'warmup'
  | 'strength'
  | 'metcon'
  | 'running'
  | 'erg'
  | 'hyrox_station'
  | 'hyrox_sim'
  | 'accessory'
  | 'cooldown'
  | 'test'

export type MetconFormat =
  | 'for_time'
  | 'amrap'
  | 'emom'
  | 'rft'
  | 'chipper'
  | 'tabata'
  | 'death_by'

export type BlockScoreType = 'time' | 'reps' | 'rounds_reps' | 'load'

export type HyroxDivision =
  | 'open_male'
  | 'open_female'
  | 'pro_male'
  | 'pro_female'
  | 'doubles'
  | 'relay'

/**
 * Un test dentro de la batería de un bloque 'test'. Se guarda denormalizado en
 * config.tests para que el builder, la app del atleta y la vista del coach lo
 * rendericen sin volver a pegarle al catálogo. `movementId` referencia
 * athlete_movements(id) — es a dónde va a parar el resultado en test_results.
 */
export type TestBatteryItem = {
  movementId: string
  slug: string
  name: string
  measurement: string  // weight_kg | time_seconds | reps | cm | level | distance_m
  direction: 'lower_better' | 'higher_better' | null
}

/** Config específica del bloque. Todos los campos opcionales (jsonb en DB). */
export type BlockConfig = {
  format?: MetconFormat
  timeCapSec?: number
  rounds?: number
  intervalWorkSec?: number
  intervalRestSec?: number
  scoreType?: BlockScoreType
  station?: number // 1..8 (hyrox_station)
  division?: HyroxDivision
  tests?: TestBatteryItem[] // bloque 'test': la batería a medir
  /** Bloque de fuerza/circuito: pausa entre vueltas (s). Con `rounds` = "×N · pausa Ms". */
  restSec?: number
}

type TablerIcon = ComponentType<IconProps>

export type BlockTypeMeta = {
  value: BlockType
  label: string
  short: string
  color: string
  Icon: TablerIcon
  /** Muestra el selector de formato de metcon. */
  hasFormat?: boolean
  /** Muestra el constructor de intervalos (work/rest/rondas). */
  hasIntervals?: boolean
  /** Bloque HYROX (autocompletado por estación/división). */
  isHyrox?: boolean
  /** Bloque de testeo: en vez de ejercicios, una batería de tests a medir. */
  isTest?: boolean
}

// El orden acá es el orden del selector. "Fuerza" primero → el PF simple pasa
// de largo en un tap y no ve nada de HYROX.
export const BLOCK_TYPES: BlockTypeMeta[] = [
  { value: 'strength',      label: 'Fuerza',           short: 'Fuerza',    color: '#16a34a', Icon: IconBarbell },
  { value: 'metcon',        label: 'Metcon',           short: 'Metcon',    color: '#ea580c', Icon: IconBolt, hasFormat: true },
  { value: 'running',       label: 'Carrera',          short: 'Carrera',   color: '#dc2626', Icon: IconRun, hasIntervals: true },
  { value: 'erg',           label: 'Máquina / Erg',    short: 'Erg',       color: '#0891b2', Icon: IconGauge, hasIntervals: true },
  { value: 'hyrox_station', label: 'Estación HYROX',   short: 'Estación',  color: '#7c3aed', Icon: IconHyrox, isHyrox: true },
  { value: 'hyrox_sim',     label: 'Simulación HYROX', short: 'Sim HYROX', color: '#7c3aed', Icon: IconHyrox, isHyrox: true, hasIntervals: true },
  { value: 'warmup',        label: 'Entrada en calor', short: 'Warm-up',   color: '#d97706', Icon: IconFlame },
  { value: 'accessory',     label: 'Accesorio',        short: 'Accesorio', color: '#0891b2', Icon: IconTarget },
  { value: 'cooldown',      label: 'Vuelta a la calma', short: 'Cooldown', color: '#64748b', Icon: IconStretching },
  { value: 'test',          label: 'Testeo',           short: 'Testeo',    color: '#caa300', Icon: IconRulerMeasure, isTest: true },
]

const STRENGTH_META = BLOCK_TYPES[0]!

/** Metadata del tipo (cae a Fuerza para type null/desconocido). */
export function blockTypeMeta(type: string | null | undefined): BlockTypeMeta {
  if (!type) return STRENGTH_META
  return BLOCK_TYPES.find((b) => b.value === type) ?? STRENGTH_META
}

// ── Formatos de metcon ──────────────────────────────────────────────────────
export type MetconFormatMeta = {
  value: MetconFormat
  label: string
  hint: string
  scoreType: BlockScoreType
  usesTimeCap?: boolean
  usesRounds?: boolean
  usesIntervals?: boolean
}

export const METCON_FORMATS: MetconFormatMeta[] = [
  { value: 'for_time', label: 'For Time',  hint: 'Completar lo prescrito lo más rápido posible', scoreType: 'time',        usesTimeCap: true },
  { value: 'amrap',    label: 'AMRAP',     hint: 'Máximas rondas/reps en un tiempo fijo',          scoreType: 'rounds_reps', usesTimeCap: true },
  { value: 'emom',     label: 'EMOM',      hint: 'Cada minuto (o intervalo) arranca un bloque',    scoreType: 'reps',        usesRounds: true, usesIntervals: true },
  { value: 'rft',      label: 'RFT',       hint: 'Rondas fijas por tiempo',                        scoreType: 'time',        usesRounds: true, usesTimeCap: true },
  { value: 'chipper',  label: 'Chipper',   hint: 'Lista larga, una sola vuelta',                   scoreType: 'time',        usesTimeCap: true },
  { value: 'tabata',   label: 'Tabata',    hint: '20s trabajo / 10s descanso × 8',                 scoreType: 'reps',        usesIntervals: true },
  { value: 'death_by', label: 'Death by',  hint: '+1 rep por minuto hasta fallar',                 scoreType: 'rounds_reps', usesIntervals: true },
]

export function metconFormatMeta(format: string | null | undefined): MetconFormatMeta | null {
  if (!format) return null
  return METCON_FORMATS.find((f) => f.value === format) ?? null
}

// ── Estaciones HYROX (orden oficial) ────────────────────────────────────────
export type HyroxStation = {
  order: number
  name: string
  hasHeight?: boolean
}

export const HYROX_STATIONS: HyroxStation[] = [
  { order: 1, name: 'SkiErg 1000m' },
  { order: 2, name: 'Sled Push 50m' },
  { order: 3, name: 'Sled Pull 50m' },
  { order: 4, name: 'Burpee Broad Jumps 80m' },
  { order: 5, name: 'Row 1000m' },
  { order: 6, name: 'Farmers Carry 200m' },
  { order: 7, name: 'Sandbag Lunges 100m' },
  { order: 8, name: 'Wall Balls', hasHeight: true },
]

export function hyroxStation(order: number | null | undefined): HyroxStation | null {
  if (!order) return null
  return HYROX_STATIONS.find((s) => s.order === order) ?? null
}

export type HyroxStandard = {
  load_kg: number | null
  load_per_hand: boolean
  target_height_cm: number | null
  distance_m: number | null
  reps: number | null
  season: string
}

type StandardInput = Omit<HyroxStandard, 'season'> & { season?: string }

function std(input: StandardInput): HyroxStandard {
  return {
    load_kg: input.load_kg,
    load_per_hand: input.load_per_hand,
    target_height_cm: input.target_height_cm,
    distance_m: input.distance_m,
    reps: input.reps,
    season: input.season ?? 'HYROX 24/25',
  }
}

const HYROX_STANDARD_FALLBACKS: Record<string, HyroxStandard> = {
  '1:open_male': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '1:open_female': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '1:pro_male': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '1:pro_female': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '2:open_male': std({ distance_m: 50, reps: null, load_kg: 152, load_per_hand: false, target_height_cm: null }),
  '2:open_female': std({ distance_m: 50, reps: null, load_kg: 102, load_per_hand: false, target_height_cm: null }),
  '2:pro_male': std({ distance_m: 50, reps: null, load_kg: 202, load_per_hand: false, target_height_cm: null }),
  '2:pro_female': std({ distance_m: 50, reps: null, load_kg: 152, load_per_hand: false, target_height_cm: null }),
  '3:open_male': std({ distance_m: 50, reps: null, load_kg: 103, load_per_hand: false, target_height_cm: null }),
  '3:open_female': std({ distance_m: 50, reps: null, load_kg: 78, load_per_hand: false, target_height_cm: null }),
  '3:pro_male': std({ distance_m: 50, reps: null, load_kg: 153, load_per_hand: false, target_height_cm: null }),
  '3:pro_female': std({ distance_m: 50, reps: null, load_kg: 103, load_per_hand: false, target_height_cm: null }),
  '4:open_male': std({ distance_m: 80, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '4:open_female': std({ distance_m: 80, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '4:pro_male': std({ distance_m: 80, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '4:pro_female': std({ distance_m: 80, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '5:open_male': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '5:open_female': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '5:pro_male': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '5:pro_female': std({ distance_m: 1000, reps: null, load_kg: null, load_per_hand: false, target_height_cm: null }),
  '6:open_male': std({ distance_m: 200, reps: null, load_kg: 24, load_per_hand: true, target_height_cm: null }),
  '6:open_female': std({ distance_m: 200, reps: null, load_kg: 16, load_per_hand: true, target_height_cm: null }),
  '6:pro_male': std({ distance_m: 200, reps: null, load_kg: 32, load_per_hand: true, target_height_cm: null }),
  '6:pro_female': std({ distance_m: 200, reps: null, load_kg: 24, load_per_hand: true, target_height_cm: null }),
  '7:open_male': std({ distance_m: 100, reps: null, load_kg: 20, load_per_hand: false, target_height_cm: null }),
  '7:open_female': std({ distance_m: 100, reps: null, load_kg: 10, load_per_hand: false, target_height_cm: null }),
  '7:pro_male': std({ distance_m: 100, reps: null, load_kg: 30, load_per_hand: false, target_height_cm: null }),
  '7:pro_female': std({ distance_m: 100, reps: null, load_kg: 20, load_per_hand: false, target_height_cm: null }),
  '8:open_male': std({ distance_m: null, reps: 100, load_kg: 6, load_per_hand: false, target_height_cm: 300 }),
  '8:open_female': std({ distance_m: null, reps: 100, load_kg: 4, load_per_hand: false, target_height_cm: 270 }),
  '8:pro_male': std({ distance_m: null, reps: 100, load_kg: 9, load_per_hand: false, target_height_cm: 300 }),
  '8:pro_female': std({ distance_m: null, reps: 100, load_kg: 6, load_per_hand: false, target_height_cm: 270 }),
}

export function hyroxStandardFallback(
  station: number | null | undefined,
  division: string | null | undefined,
): HyroxStandard | null {
  if (!station || !division) return null
  return HYROX_STANDARD_FALLBACKS[`${station}:${division}`] ?? null
}

// ── Divisiones HYROX ────────────────────────────────────────────────────────
export const HYROX_DIVISIONS: { value: HyroxDivision; label: string }[] = [
  { value: 'open_male',    label: 'Open · M' },
  { value: 'open_female',  label: 'Open · F' },
  { value: 'pro_male',     label: 'Pro · M' },
  { value: 'pro_female',   label: 'Pro · F' },
  { value: 'doubles',      label: 'Doubles' },
  { value: 'relay',        label: 'Relay' },
]

export function hyroxDivisionLabel(division: string | null | undefined): string | null {
  if (!division) return null
  return HYROX_DIVISIONS.find((d) => d.value === division)?.label ?? null
}

// ── Helpers de formato ──────────────────────────────────────────────────────

/** "12:00" desde segundos. */
export function fmtCap(sec: number | null | undefined): string | null {
  if (!sec || sec <= 0) return null
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/**
 * Sub-etiqueta del bloque para mostrarle al atleta y al coach.
 * Ej: "For Time · 12:00 cap" · "AMRAP 20:00" · "Sled Push · Open M".
 */
export function blockConfigSummary(type: string | null | undefined, config: BlockConfig | null | undefined): string | null {
  if (!config) return null
  const meta = blockTypeMeta(type)

  // Circuito de fuerza: "×5 · pausa 3:00" (series + pausa a nivel bloque).
  if (!meta.hasFormat && !meta.hasIntervals && !meta.isHyrox && !meta.isTest) {
    const parts: string[] = []
    if (config.rounds && config.rounds > 1) parts.push(`×${config.rounds}`)
    if (config.restSec) parts.push(`pausa ${fmtCap(config.restSec) ?? `${config.restSec}s`}`)
    return parts.join(' · ') || null
  }

  if (meta.value === 'metcon') {
    const f = metconFormatMeta(config.format)
    const cap = fmtCap(config.timeCapSec)
    const parts: string[] = []
    if (f) parts.push(f.label)
    if (config.rounds) parts.push(`${config.rounds} rondas`)
    if (cap) parts.push(`${cap} cap`)
    return parts.join(' · ') || null
  }

  if (meta.isTest) {
    const n = config.tests?.length ?? 0
    return n > 0 ? `${n} ${n === 1 ? 'test' : 'tests'}` : null
  }

  if (meta.isHyrox) {
    const st = hyroxStation(config.station)
    const div = hyroxDivisionLabel(config.division)
    return [st?.name, div].filter(Boolean).join(' · ') || null
  }

  if (meta.hasIntervals) {
    const parts: string[] = []
    if (config.rounds) parts.push(`${config.rounds}×`)
    if (config.intervalWorkSec) parts.push(`${config.intervalWorkSec}s`)
    if (config.intervalRestSec) parts.push(`${config.intervalRestSec}s descanso`)
    return parts.join(' · ') || null
  }

  return null
}
