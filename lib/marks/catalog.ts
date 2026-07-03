/**
 * Catálogo de marcas del plantel.
 *
 * Reusa exactamente los mismos keys que el perfil de Fuerza Base
 * (clients.strength_data → app/c/[token]/perfil/fuerza-base). Así el 1RM que el
 * jugador ya cargó en su perfil y la marca que sube al leaderboard hablan el
 * mismo idioma, y mañana podemos sincronizarlos.
 *
 * Todas las marcas se miden en kg (1RM).
 */

export type MarkExercise = {
  key: string
  label: string
  category: string
  /** Si además del peso se cargan repeticiones (ej. dominadas con peso agregado). */
  withReps?: boolean
  /** Etiqueta del campo de peso en el formulario. Default "Peso (1RM)". */
  weightLabel?: string
}

export const MARK_EXERCISES: MarkExercise[] = [
  { key: 'back_squat',     label: 'Back Squat',        category: 'Sentadilla' },
  { key: 'front_squat',    label: 'Front Squat',       category: 'Sentadilla' },
  { key: 'bench_press',    label: 'Press de Banco',    category: 'Empuje' },
  { key: 'incline_press',  label: 'Press Inclinado',   category: 'Empuje' },
  { key: 'overhead_press', label: 'Press Militar',     category: 'Empuje' },
  { key: 'deadlift',       label: 'Peso Muerto',       category: 'Bisagra' },
  { key: 'rdl',            label: 'RDL',               category: 'Bisagra' },
  { key: 'hip_thrust',     label: 'Hip Thrust',        category: 'Bisagra' },
  { key: 'barbell_row',    label: 'Remo con Barra',    category: 'Tirón' },
  { key: 'pullup',         label: 'Dominadas (+peso)', category: 'Tirón', withReps: true, weightLabel: 'Peso agregado' },
  { key: 'power_clean',    label: 'Power Clean',       category: 'Olímpico' },
  { key: 'power_snatch',   label: 'Power Snatch',      category: 'Olímpico' },
]

const BY_KEY = new Map(MARK_EXERCISES.map((e) => [e.key, e]))

export function markLabel(key: string): string {
  return BY_KEY.get(key)?.label ?? key
}

export function markExercise(key: string): MarkExercise | undefined {
  return BY_KEY.get(key)
}
