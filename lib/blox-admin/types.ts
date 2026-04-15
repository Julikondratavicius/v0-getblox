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
  setsReps: string
  rest: string
  notes: string
  libraryId?: string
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
