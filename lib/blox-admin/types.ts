import type { BlockType, BlockConfig } from '@/lib/blox-admin/block-types'

export type WeightType = 'kg' | 'pct_rm' | 'rpe' | 'bw'

// ──────────────────────────────────────────────────────────────
// Progresión programada
// El ejercicio mantiene su prescripción base; la progresión es una capa
// opcional que describe cómo cambia la carga semana a semana.
// Ver lib/blox-admin/progression.ts para la lógica de resolución.
// ──────────────────────────────────────────────────────────────

/** Cómo se genera la progresión en el wizard. */
export type ProgressionMode = 'linear' | 'manual'

/** Qué parámetro progresa. Por ahora carga o repeticiones. */
export type ProgressionTarget = 'weight' | 'reps'

/** Override de una semana puntual. Lo que no se setea cae a la base. */
export type WeekOverride = {
  weight?: string        // carga de esa semana (kg o %, según weightType)
  reps?: string          // reps de esa semana
  weightType?: WeightType
  isDeload?: boolean      // semana de descarga (se muestra distinto)
}

export type ExerciseProgression = {
  mode: ProgressionMode
  target?: ProgressionTarget        // default: 'weight'
  step?: number                     // incremento por semana (modo linear)
  stepUnit?: 'kg' | 'pct'           // unidad del incremento (modo linear)
  /** Override resuelto por semana. index 0 = semana 1. Fuente de verdad para el atleta. */
  weeks: WeekOverride[]
}

export type LibraryExercise = {
  id: string
  name: string
  muscleGroup?: string
  notes?: string
  videoUrl?: string
  measurementType?: 'time' | 'distance' | 'reps_weight'
  /** Equipamiento necesario (Barra, Mancuernas…). Undefined = sin clasificar. */
  equipment?: string
  /** Disciplina/contexto (HYROX, CrossFit). Undefined = general de gimnasio. */
  discipline?: string
}

export type RoutineExercise = {
  id: string
  name: string
  sets: string       // "3"
  reps: string       // "10" | "8-12" | "AMRAP"
  /** Prescripción en texto libre (HYROX/CrossFit: "1000m", "AMRAP 10", "máx reps").
   *  Si está definida, reemplaza series/reps/carga. Se persiste en sets_reps_text. */
  freeText?: string
  durationSeconds?: string   // "60" — usado cuando measurementType === 'time'
  measurementType?: 'time' | 'distance' | 'reps_weight'
  weight: string     // "80" | "75" | "" (empty for BW)
  weightType: WeightType
  rest: string       // seconds as string, e.g. "90"
  notes: string
  libraryId?: string
  videoUrl?: string  // URL de video (YouTube, Instagram, etc.)
  progression?: ExerciseProgression  // null/undefined = carga fija todas las semanas
  supersetGroup?: number  // items con el mismo grupo = superset/complex/couplet
}

export type RoutineSection = {
  id: string
  name: string
  collapsed: boolean
  exercises: RoutineExercise[]
  /** Tipo de bloque. undefined = fuerza clásica (render legacy). */
  type?: BlockType
  /** Config específica del tipo (metcon format, intervalos, estación HYROX…). */
  config?: BlockConfig
}

export type RoutineDay = {
  id: string
  name: string
  collapsed: boolean
  sections: RoutineSection[]
}

export type BloxClient = {
  id: string
  name: string
  email: string
  trainingDaysPerWeek: number | null
  whatsapp: string
  notes: string
  avatarUrl?: string
  currentRoutineName?: string | null
  clientToken?: string | null
}

export type SavedRoutine = {
  id: string
  name: string
  durationWeeks: number
  createdAt: string
  days: RoutineDay[]
  assignedClientIds: string[]
  startDateIso: string | null
  shareToken?: string
}

export const MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Cuádriceps',
  'Isquiotibiales',
  'Glúteos',
  'Core',
  'Full body',
  'Cardio',
  'Otro',
] as const
