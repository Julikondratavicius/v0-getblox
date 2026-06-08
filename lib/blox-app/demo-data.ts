/** Datos demo solo para /blox/app — sin backend. */

export type BloxAppExercise = {
  id: string
  name: string
  sets: number
  reps: string
  restSec: number
  notes?: string
}

export type BloxAppSection = {
  name: string
  exercises: BloxAppExercise[]
}

export type BloxAppRoutineDay = {
  id: string
  tabLabel: string
  title: string
  sections: BloxAppSection[]
}

export const DEMO_CLIENT = {
  name: 'Martina García',
  email: 'martina@gmail.com',
  trainer: 'Rodrigo Pérez',
  plan: 'Mensual Presencial',
  memberSince: 'Marzo 2026',
} as const

export const DEMO_ROUTINE_META = {
  name: 'Full Body 3×semana',
  trainerName: 'Rodrigo Pérez',
  weekCurrent: 2,
  weekTotal: 4,
} as const

export const DEMO_ROUTINE_DAYS: BloxAppRoutineDay[] = [
  {
    id: '1',
    tabLabel: 'Día 1',
    title: 'Tren superior',
    sections: [
      {
        name: 'Calentamiento',
        exercises: [
          { id: 'd1-c1', name: 'Movilidad articular', sets: 3, reps: '10', restSec: 30 },
        ],
      },
      {
        name: 'Principal',
        exercises: [
          {
            id: 'd1-p1',
            name: 'Press de banca plano',
            sets: 4,
            reps: '12',
            restSec: 90,
            notes: 'Controlá la bajada, 3 seg excéntrico',
          },
          { id: 'd1-p2', name: 'Remo con barra', sets: 4, reps: '10', restSec: 90 },
          { id: 'd1-p3', name: 'Press militar', sets: 3, reps: '12', restSec: 60 },
          { id: 'd1-p4', name: 'Jalón al pecho', sets: 3, reps: '12', restSec: 60 },
        ],
      },
      {
        name: 'Cierre',
        exercises: [{ id: 'd1-z1', name: 'Elongación tren superior', sets: 1, reps: '10min', restSec: 0 }],
      },
    ],
  },
  {
    id: '2',
    tabLabel: 'Día 2',
    title: 'Tren inferior',
    sections: [
      {
        name: 'Calentamiento',
        exercises: [{ id: 'd2-c1', name: 'Activación de glúteos', sets: 3, reps: '15', restSec: 30 }],
      },
      {
        name: 'Principal',
        exercises: [
          {
            id: 'd2-p1',
            name: 'Sentadilla con barra',
            sets: 4,
            reps: '10',
            restSec: 120,
            notes: 'Profundidad paralela',
          },
          { id: 'd2-p2', name: 'Peso muerto rumano', sets: 4, reps: '12', restSec: 90 },
          { id: 'd2-p3', name: 'Prensa de piernas', sets: 3, reps: '15', restSec: 60 },
          { id: 'd2-p4', name: 'Curl femoral', sets: 3, reps: '12', restSec: 60 },
        ],
      },
      {
        name: 'Cierre',
        exercises: [{ id: 'd2-z1', name: 'Elongación tren inferior', sets: 1, reps: '10min', restSec: 0 }],
      },
    ],
  },
  {
    id: '3',
    tabLabel: 'Día 3',
    title: 'Full body',
    sections: [
      {
        name: 'Calentamiento',
        exercises: [{ id: 'd3-c1', name: 'Saltar soga', sets: 1, reps: '5min', restSec: 0 }],
      },
      {
        name: 'Principal',
        exercises: [
          { id: 'd3-p1', name: 'Sentadilla búlgara', sets: 3, reps: '12', restSec: 60 },
          { id: 'd3-p2', name: 'Press inclinado', sets: 3, reps: '12', restSec: 60 },
          {
            id: 'd3-p3',
            name: 'Dominadas',
            sets: 3,
            reps: '8',
            restSec: 90,
            notes: 'Asistidas si es necesario',
          },
          { id: 'd3-p4', name: 'Hip thrust', sets: 3, reps: '15', restSec: 60 },
        ],
      },
      {
        name: 'Cierre',
        exercises: [
          { id: 'd3-z1', name: 'Plancha', sets: 3, reps: '45s', restSec: 30 },
          { id: 'd3-z2', name: 'Elongación general', sets: 1, reps: '10min', restSec: 0 },
        ],
      },
    ],
  },
]

/** Lunes → domingo: completado, hoy (pendiente), futuro */
export type WeekDayState = 'done' | 'today' | 'upcoming'

export const DEMO_WEEK_CIRCLES: { short: string; state: WeekDayState }[] = [
  { short: 'L', state: 'done' },
  { short: 'M', state: 'upcoming' },
  { short: 'X', state: 'done' },
  { short: 'J', state: 'upcoming' },
  { short: 'V', state: 'today' },
  { short: 'S', state: 'upcoming' },
  { short: 'D', state: 'upcoming' },
]

export const DEMO_WEEK_SUMMARY = '3 de 5 días completados esta semana' as const
export const DEMO_STREAK_DAYS = 5

/** Día que se muestra como “rutina de hoy” en home (demo). */
export const DEMO_TODAY_DAY_ID = '1'

/**
 * Cambiá a true para ver el estado sin coach/sin rutina en el home.
 * En prod esto se determina desde el backend (sin rutina asignada).
 */
export const DEMO_COACHLESS_MODE = false

export function getDayById(id: string): BloxAppRoutineDay | undefined {
  return DEMO_ROUTINE_DAYS.find((d) => d.id === id)
}

export function flattenExercises(day: BloxAppRoutineDay): BloxAppExercise[] {
  return day.sections.flatMap((s) => s.exercises)
}

export function exerciseMetaLine(ex: BloxAppExercise): string {
  const rest = ex.restSec > 0 ? ` · ${ex.restSec}s descanso` : ''
  return `${ex.sets}×${ex.reps}${rest}`
}
