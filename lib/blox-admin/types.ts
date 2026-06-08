export type WeightType = 'kg' | 'pct_rm' | 'rpe' | 'bw'

export type LibraryExercise = {
  id: string
  name: string
  muscleGroup?: string
  notes?: string
  videoUrl?: string
  measurementType?: 'time' | 'distance' | 'reps_weight'
}

export type RoutineExercise = {
  id: string
  name: string
  sets: string       // "3"
  reps: string       // "10" | "8-12" | "AMRAP"
  durationSeconds?: string   // "60" — usado cuando measurementType === 'time'
  measurementType?: 'time' | 'distance' | 'reps_weight'
  weight: string     // "80" | "75" | "" (empty for BW)
  weightType: WeightType
  rest: string       // seconds as string, e.g. "90"
  notes: string
  libraryId?: string
  videoUrl?: string  // URL de video (YouTube, Instagram, etc.)
}

export type RoutineSection = {
  id: string
  name: string
  collapsed: boolean
  exercises: RoutineExercise[]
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
