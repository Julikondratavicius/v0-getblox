import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

// ─── Tipos espejo de la DB ────────────────────────────────────────────────────

export type ClientRow = {
  id: string
  name: string
  email: string | null
  client_token: string
  training_days_per_week: string | null
}

export type RoutineRow = {
  id: string
  name: string
  duration_weeks: number
  status: string
}

export type RoutineDayRow = {
  id: string
  routine_id: string
  name: string
  order_index: number
}

export type RoutineSectionRow = {
  id: string
  day_id: string
  name: string
  order_index: number
}

export type RoutineExerciseRow = {
  id: string
  section_id: string
  name: string
  order_index: number
  sets: number | null
  reps: string | null
  sets_reps_text: string | null
  rest_seconds: number | null
  rest_text: string | null
  notes: string | null
}

export type SessionLogRow = {
  id: string
  client_id: string
  routine_id: string | null
  routine_day_id: string | null
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
  comments: string | null
  exercises_completed: ExerciseCompleted[]
}

export type ExerciseCompleted = {
  exercise_name: string
  sets_done: number
  reps_done?: string | null
  weight_used?: string | null
}

export type DayWithTree = RoutineDayRow & {
  sections: Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
}

export type RoutineWithDays = RoutineRow & { days: DayWithTree[] }

export type ClientAppData = {
  client: ClientRow
  routine: RoutineWithDays | null
  sessions: SessionLogRow[]
}
