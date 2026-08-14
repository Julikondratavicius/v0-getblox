/**
 * %RM → kilos reales del atleta.
 *
 * Cuando el coach prescribe "70% RM", el atleta ve un porcentaje pelado y tiene
 * que hacer la cuenta de memoria — asumiendo que se acuerde de su propio 1RM.
 * Acá resolvemos los kilos con el 1RM que él mismo cargó en Fuerza Base
 * (`clients.strength_data`, mismas keys que `lib/marks/catalog.ts`).
 *
 * REGLA DE ORO: si no estamos seguros de qué movimiento es, no inventamos.
 * Vale mil veces más mostrar "70% RM" solo que mandar a alguien a levantar el
 * 70% del ejercicio equivocado. Por eso el match es por lista blanca de
 * sinónimos y CUALQUIER palabra extra que no reconocemos anula el match:
 * "sentadilla" resuelve, "sentadilla búlgara" no.
 */

import { markLabel, markExercise } from '@/lib/marks/catalog'

/** `clients.strength_data`: { back_squat: 120, deadlift: 200, … } en kg. */
export type StrengthData = Record<string, number> | null | undefined

/** Palabras que no cambian el movimiento: se ignoran al comparar. */
const NEUTRAL = new Set([
  'con', 'de', 'del', 'la', 'el', 'los', 'las', 'a', 'al', 'en', 'y', 'the',
  '1rm', 'rm', 'max', 'maximo',
])

/**
 * Sinónimos por marca. Escritos como los escribiría un coach; se normalizan al
 * cargar el módulo con la misma función que el nombre del ejercicio.
 *
 * Ojo con los genéricos: "remo" solo NO entra (en CrossFit es el remoergómetro,
 * no el remo con barra), y "clean"/"snatch" pelados tampoco (el squat clean
 * tiene otro máximo que el power clean).
 */
const SYNONYMS: Record<string, string[]> = {
  back_squat: [
    'back squat', 'sentadilla', 'sentadilla con barra', 'sentadilla trasera',
    'sentadilla libre', 'sentadilla profunda', 'sentadilla completa',
  ],
  front_squat: ['front squat', 'sentadilla frontal'],
  bench_press: [
    'bench press', 'press de banca', 'press banca', 'press de banco',
    'press plano', 'press de pecho con barra',
  ],
  incline_press: ['incline press', 'press inclinado', 'press inclinado con barra'],
  overhead_press: [
    'overhead press', 'press militar', 'press de hombros con barra',
    'press estricto', 'strict press', 'ohp',
  ],
  deadlift: ['deadlift', 'peso muerto', 'peso muerto convencional'],
  rdl: ['rdl', 'peso muerto rumano', 'romanian deadlift'],
  hip_thrust: ['hip thrust', 'empuje de cadera'],
  barbell_row: ['barbell row', 'remo con barra', 'remo pendlay', 'pendlay row'],
  pullup: [
    'pull up', 'pullup', 'pull ups', 'dominada', 'dominadas',
    'dominada lastrada', 'dominadas lastradas', 'dominadas con peso',
  ],
  power_clean: ['power clean', 'cargada de potencia'],
  power_snatch: ['power snatch', 'arranque de potencia'],
}

/**
 * Saca los diacríticos que NFD dejó sueltos (la tilde de "común").
 *
 * A propósito NO usamos un rango en una regex: los combinantes son invisibles
 * en el editor y ya se rompieron una vez al recodificar un archivo de este
 * repo. Comparar code points no se rompe nunca.
 */
function stripCombining(s: string): string {
  let out = ''
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= 0x0300 && code <= 0x036f) continue
    out += ch
  }
  return out
}

/** minúsculas, sin acentos, sin puntuación y sin palabras neutras. */
function normalize(raw: string): string {
  return stripCombining(raw.toLowerCase().normalize('NFD'))
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !NEUTRAL.has(w))
    .join(' ')
}

/** Índice normalizado → key de marca, armado una sola vez. */
const INDEX = new Map<string, string>()
for (const [key, names] of Object.entries(SYNONYMS)) {
  for (const n of names) {
    const norm = normalize(n)
    if (norm && !INDEX.has(norm)) INDEX.set(norm, key)
  }
}

/**
 * ¿Qué marca de Fuerza Base es este ejercicio? `null` si no lo reconocemos
 * con certeza — que es la respuesta correcta la mayoría de las veces.
 */
export function matchMarkKey(exerciseName: string | null | undefined): string | null {
  if (!exerciseName) return null
  return INDEX.get(normalize(exerciseName)) ?? null
}

/** El salto mínimo real en una barra: un par de discos de 1,25 kg. */
const PLATE_STEP_KG = 2.5

/** Redondea a algo que se pueda cargar de verdad en la barra. */
export function roundToPlates(kg: number): number {
  if (kg <= 0) return 0
  const rounded = Math.round(kg / PLATE_STEP_KG) * PLATE_STEP_KG
  // Cargas muy livianas (dominadas lastradas) merecen medio kilo.
  if (rounded === 0) return Math.round(kg * 2) / 2
  return Math.round(rounded * 10) / 10
}

export type ResolvedRm = {
  /** Kilos a levantar, ya redondeados a discos. */
  kg: number
  /** Porcentaje prescripto por el coach. */
  pct: number
  /** Marca usada como base. */
  markKey: string
  markLabel: string
  /** 1RM cargado por el atleta, en kg. */
  oneRm: number
}

/**
 * Resuelve "X% RM" a kilos para ESTE atleta.
 *
 * Devuelve `null` si no reconocemos el movimiento o si el atleta todavía no
 * cargó ese 1RM: en los dos casos la app sigue mostrando el porcentaje solo.
 */
export function resolveRmLoad(
  exerciseName: string | null | undefined,
  pct: number,
  strength: StrengthData,
): ResolvedRm | null {
  if (!Number.isFinite(pct) || pct <= 0) return null
  const markKey = matchMarkKey(exerciseName)
  if (!markKey) return null

  const oneRm = strength?.[markKey]
  if (typeof oneRm !== 'number' || !Number.isFinite(oneRm) || oneRm <= 0) return null

  const kg = roundToPlates((oneRm * pct) / 100)
  if (kg <= 0) return null

  return { kg, pct, markKey, markLabel: markLabel(markKey), oneRm }
}

/**
 * Reconocemos el movimiento pero el atleta no cargó la marca todavía.
 * Sirve para invitarlo a cargarla en vez de dejarlo con el porcentaje pelado.
 */
export function missingMarkFor(
  exerciseName: string | null | undefined,
  strength: StrengthData,
): { key: string; label: string } | null {
  const key = matchMarkKey(exerciseName)
  if (!key || !markExercise(key)) return null
  const v = strength?.[key]
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return null
  return { key, label: markLabel(key) }
}
