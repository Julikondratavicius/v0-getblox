import type { BloxClient, LibraryExercise, SavedRoutine } from '@/lib/blox-admin/types'

const KEYS = {
  clients: 'blox_admin_clients_v1',
  exercises: 'blox_admin_exercises_v1',
  routines: 'blox_admin_routines_v1',
} as const

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  localStorage.setItem(key, JSON.stringify(value))
}

const SEED_EXERCISES: LibraryExercise[] = [
  { id: 'seed-1', name: 'Press de banca plano', muscleGroup: 'Pecho' },
  { id: 'seed-2', name: 'Remo con barra', muscleGroup: 'Espalda' },
  { id: 'seed-3', name: 'Sentadilla trasera', muscleGroup: 'Cuádriceps' },
  { id: 'seed-4', name: 'Peso muerto rumano', muscleGroup: 'Isquiotibiales' },
  { id: 'seed-5', name: 'Press militar', muscleGroup: 'Hombros' },
]

const SEED_CLIENTS: BloxClient[] = [
  {
    id: 'c-demo-1',
    name: 'Ana López',
    email: 'ana@ejemplo.com',
    trainingDaysPerWeek: 4,
    whatsapp: '',
    notes: '',
    currentRoutineName: 'Fuerza — tren superior',
  },
  {
    id: 'c-demo-2',
    name: 'Pedro Ruiz',
    email: 'pedro@ejemplo.com',
    trainingDaysPerWeek: 3,
    whatsapp: '',
    notes: '',
    currentRoutineName: null,
  },
]

export function loadClients(): BloxClient[] {
  const list = readJson<BloxClient[]>(KEYS.clients, [])
  if (list.length === 0) {
    writeJson(KEYS.clients, SEED_CLIENTS)
    return [...SEED_CLIENTS]
  }
  return list
}

export function saveClients(list: BloxClient[]) {
  writeJson(KEYS.clients, list)
}

/** Solo lectura de localStorage, sin escribir seeds de demo. */
export function peekExercisesDisk(): LibraryExercise[] {
  return readJson<LibraryExercise[]>(KEYS.exercises, [])
}

export function loadExercises(): LibraryExercise[] {
  const list = readJson<LibraryExercise[]>(KEYS.exercises, [])
  if (list.length === 0) {
    writeJson(KEYS.exercises, SEED_EXERCISES)
    return [...SEED_EXERCISES]
  }
  return list
}

export function saveExercises(list: LibraryExercise[]) {
  writeJson(KEYS.exercises, list)
}

/** Solo ejercicios creados a mano (sin re-seedear). */
export function persistCustomExercise(item: LibraryExercise) {
  const raw = readJson<LibraryExercise[]>(KEYS.exercises, [])
  writeJson(KEYS.exercises, [item, ...raw.filter((e) => e.id !== item.id)])
}

/** Cuando hay catálogo en Supabase: guardar en local solo custom (sin seeds demo). */
export function setCustomExercisesOnly(list: LibraryExercise[]) {
  writeJson(KEYS.exercises, list)
}

export function addExercise(item: LibraryExercise) {
  const list = loadExercises()
  saveExercises([item, ...list.filter((e) => e.id !== item.id)])
}

export function loadRoutines(): SavedRoutine[] {
  return readJson<SavedRoutine[]>(KEYS.routines, [])
}

export function saveRoutines(list: SavedRoutine[]) {
  writeJson(KEYS.routines, list)
}
