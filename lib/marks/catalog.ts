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
  emoji: string
  category: string
  /** Si además del peso se cargan repeticiones (ej. dominadas con peso agregado). */
  withReps?: boolean
  /** Etiqueta del campo de peso en el formulario. Default "Peso (1RM)". */
  weightLabel?: string
}

export const MARK_EXERCISES: MarkExercise[] = [
  { key: 'back_squat',     label: 'Back Squat',       emoji: '🏋️', category: 'Sentadilla' },
  { key: 'front_squat',    label: 'Front Squat',      emoji: '🏋️', category: 'Sentadilla' },
  { key: 'bench_press',    label: 'Press de Banco',   emoji: '💪', category: 'Empuje' },
  { key: 'incline_press',  label: 'Press Inclinado',  emoji: '💪', category: 'Empuje' },
  { key: 'overhead_press', label: 'Press Militar',    emoji: '🥊', category: 'Empuje' },
  { key: 'deadlift',       label: 'Peso Muerto',      emoji: '🔩', category: 'Bisagra' },
  { key: 'rdl',            label: 'RDL',              emoji: '🔩', category: 'Bisagra' },
  { key: 'hip_thrust',     label: 'Hip Thrust',       emoji: '🍑', category: 'Bisagra' },
  { key: 'barbell_row',    label: 'Remo con Barra',   emoji: '🚣', category: 'Tirón' },
  { key: 'pullup',         label: 'Dominadas (+peso)', emoji: '🧗', category: 'Tirón', withReps: true, weightLabel: 'Peso agregado' },
  { key: 'power_clean',    label: 'Power Clean',      emoji: '⚡', category: 'Olímpico' },
  { key: 'power_snatch',   label: 'Power Snatch',     emoji: '⚡', category: 'Olímpico' },
]

const BY_KEY = new Map(MARK_EXERCISES.map((e) => [e.key, e]))

export function markLabel(key: string): string {
  return BY_KEY.get(key)?.label ?? key
}

export function markEmoji(key: string): string {
  return BY_KEY.get(key)?.emoji ?? '🎯'
}

export function markExercise(key: string): MarkExercise | undefined {
  return BY_KEY.get(key)
}
