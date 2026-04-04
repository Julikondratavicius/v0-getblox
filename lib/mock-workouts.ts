export type MockExercise = {
  id: string
  name: string
  sets: number
  reps: string
  notes?: string
}

export type MockWorkout = {
  id: string
  title: string
  trainerName: string
  category: 'Fuerza' | 'Grasa' | 'Movilidad'
  exercises: MockExercise[]
}

export const MOCK_WORKOUTS: Record<string, MockWorkout> = {
  fuerza: {
    id: 'fuerza',
    title: 'Tirón — Tren superior',
    trainerName: 'María González',
    category: 'Fuerza',
    exercises: [
      { id: 'e1', name: 'Press banca', sets: 4, reps: '8–10', notes: 'Última serie al fallo controlado.' },
      { id: 'e2', name: 'Remo con barra', sets: 4, reps: '10–12' },
      { id: 'e3', name: 'Press militar', sets: 3, reps: '8–10' },
    ],
  },
  grasa: {
    id: 'grasa',
    title: 'Circuito metabolismo',
    trainerName: 'María González',
    category: 'Grasa',
    exercises: [
      { id: 'e1', name: 'Burpees', sets: 4, reps: '12' },
      { id: 'e2', name: 'Kettlebell swing', sets: 4, reps: '20"' },
      { id: 'e3', name: 'Mountain climbers', sets: 3, reps: '30"' },
    ],
  },
  movilidad: {
    id: 'movilidad',
    title: 'Movilidad cadera y torso',
    trainerName: 'María González',
    category: 'Movilidad',
    exercises: [
      { id: 'e1', name: '90/90 hip', sets: 2, reps: '45" c/lado' },
      { id: 'e2', name: 'Gato-vaca', sets: 2, reps: '10 reps' },
      { id: 'e3', name: 'World’s greatest stretch', sets: 2, reps: '5 c/lado' },
    ],
  },
}

export function getMockWorkout(id: string): MockWorkout | null {
  return MOCK_WORKOUTS[id] ?? null
}
