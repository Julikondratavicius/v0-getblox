/**
 * Importar un plan pegado en texto libre → RoutineDay[]
 *
 * El modelo interpreta el texto y devuelve un ImportDraft (ver el schema en
 * app/api/blox-admin/import-plan/route.ts). Este módulo hace lo que NO conviene
 * delegarle al modelo:
 *
 *   1. Reconciliar cada nombre contra el catálogo real de `exercises`.
 *      El modelo no ve el catálogo (son +1000 filas, no entran en el prompt),
 *      así que devuelve el nombre tal cual lo escribió el coach y acá lo
 *      matcheamos. Esto es lo que decide la calidad percibida del import: si
 *      la mayoría matchea, revisar el borrador son segundos.
 *
 *   2. Convertir el borrador al modelo del armador (RoutineDay/Section/Exercise).
 *
 * Sin efectos secundarios, testeable.
 */

import type { BlockConfig, BlockType } from '@/lib/blox-admin/block-types'
import type {
  LibraryExercise,
  RoutineDay,
  RoutineExercise,
  RoutineSection,
  WeightType,
} from '@/lib/blox-admin/types'

// ─── Lo que devuelve el modelo ───────────────────────────────────────────────

export type DraftItem = {
  name: string
  /** Prescripción en texto libre cuando no entra en series×reps ("AMRAP 12", "1000m"). */
  freeText: string
  sets: string
  reps: string
  weight: string
  weightType: WeightType | ''
  rest: string
  notes: string
  /** Línea original del plan pegado. Sirve para que el coach ubique el ítem. */
  sourceLine: string
}

export type DraftBlock = {
  name: string
  type: BlockType | ''
  format: string
  timeCapSec: number
  rounds: number
  items: DraftItem[]
}

export type DraftDay = {
  name: string
  blocks: DraftBlock[]
}

export type ImportDraft = {
  days: DraftDay[]
  /** Cosas que el modelo no pudo resolver. Se muestran arriba del borrador. */
  warnings: string[]
}

// ─── Matching contra el catálogo ─────────────────────────────────────────────

/** Ítem del borrador ya reconciliado contra `exercises`. */
export type MatchedItem = DraftItem & {
  /** Ejercicio del catálogo, si matcheó con confianza suficiente. */
  match: LibraryExercise | null
  /** 0..1. Solo informativo — la decisión ya la tomó `match`. */
  score: number
}

export type MatchedBlock = Omit<DraftBlock, 'items'> & { items: MatchedItem[] }
export type MatchedDay = { name: string; blocks: MatchedBlock[] }

/** Palabras que no aportan nada al match y ensucian el overlap de tokens. */
const STOP_WORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'con', 'sin', 'en', 'por', 'para',
  'a', 'y', 'o', 'al', 'un', 'una', 'cada', 'lado', 'pierna', 'brazo',
])

/** minúsculas, sin tildes, sin puntuación. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Plural → singular, versión mínima.
 *
 * El coach escribe "wall balls" y el catálogo dice "Wall Ball"; sin esto no
 * matchea nunca. Se saca solo la "s" final (no "es") para no romper palabras
 * que terminan en "e": "burpees" → "burpee", no "burpe". "press" queda igual.
 */
function singular(token: string): string {
  if (token.length <= 3) return token
  if (token.endsWith('ss')) return token
  return token.endsWith('s') ? token.slice(0, -1) : token
}

function tokens(value: string): string[] {
  return normalize(value)
    .split(' ')
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t))
    .map(singular)
}

/**
 * Similitud entre lo que escribió el coach y un ejercicio del catálogo.
 *
 * Asimétrica a propósito: pesa cuánto del *catálogo* está cubierto por el texto
 * del coach. "sentadilla bulgara con mancuernas" contiene entero a "sentadilla
 * búlgara" y tiene que matchear; al revés (el coach escribe "sentadilla" y el
 * catálogo dice "sentadilla búlgara a una pierna") no debería.
 */
export function similarity(input: string, candidate: string): number {
  const a = normalize(input)
  const b = normalize(candidate)
  if (!a || !b) return 0
  if (a === b) return 1

  const inputTokens = new Set(tokens(input))
  const candidateTokens = tokens(candidate)
  if (candidateTokens.length === 0 || inputTokens.size === 0) return 0

  const covered = candidateTokens.filter((t) => inputTokens.has(t)).length
  const coverage = covered / candidateTokens.length

  // Penalizar cuando el texto del coach tiene mucho ruido extra: sin esto,
  // "press banco" matchearía igual de bien contra un catálogo de una palabra.
  const noise = Math.max(0, inputTokens.size - candidateTokens.length)
  const penalty = noise / (inputTokens.size + candidateTokens.length)

  return Math.max(0, coverage - penalty * 0.5)
}

/** Debajo de esto preferimos preguntarle al coach antes que adivinar mal. */
export const MATCH_THRESHOLD = 0.6

export function findMatch(
  name: string,
  catalog: LibraryExercise[],
): { match: LibraryExercise | null; score: number } {
  let best: LibraryExercise | null = null
  let bestScore = 0

  for (const exercise of catalog) {
    const score = similarity(name, exercise.name)
    if (score > bestScore) {
      bestScore = score
      best = exercise
      if (score === 1) break
    }
  }

  return bestScore >= MATCH_THRESHOLD
    ? { match: best, score: bestScore }
    : { match: null, score: bestScore }
}

/** Reconcilia el borrador entero contra el catálogo. */
export function matchDraft(draft: ImportDraft, catalog: LibraryExercise[]): MatchedDay[] {
  return draft.days.map((day) => ({
    name: day.name,
    blocks: day.blocks.map((block) => ({
      ...block,
      items: block.items.map((item) => ({ ...item, ...findMatch(item.name, catalog) })),
    })),
  }))
}

export function countMatches(days: MatchedDay[]): { matched: number; unmatched: number } {
  let matched = 0
  let unmatched = 0
  for (const day of days) {
    for (const block of day.blocks) {
      for (const item of block.items) {
        if (item.match) matched++
        else unmatched++
      }
    }
  }
  return { matched, unmatched }
}

// ─── Conversión al modelo del armador ────────────────────────────────────────

function newId(): string {
  return crypto.randomUUID()
}

const VALID_WEIGHT_TYPES: WeightType[] = ['kg', 'pct_rm', 'rpe', 'bw']

function toBlockConfig(block: DraftBlock): BlockConfig | undefined {
  const config: BlockConfig = {}
  if (block.format) config.format = block.format as BlockConfig['format']
  if (block.timeCapSec > 0) config.timeCapSec = block.timeCapSec
  if (block.rounds > 0) config.rounds = block.rounds
  return Object.keys(config).length > 0 ? config : undefined
}

/**
 * Borrador reconciliado → días del armador.
 *
 * `keepUnmatched` decide qué hacer con lo que no matcheó: true lo deja como
 * ejercicio suelto (sin libraryId, el coach lo resuelve en el armador), false
 * lo descarta. La UI lo expone como un check por ítem.
 */
export function draftToRoutineDays(
  days: MatchedDay[],
  options: { skipItemKeys?: Set<string> } = {},
): RoutineDay[] {
  const skip = options.skipItemKeys ?? new Set<string>()

  return days
    .map((day, dayIndex) => {
      const sections: RoutineSection[] = day.blocks
        .map((block, blockIndex) => {
          const exercises: RoutineExercise[] = block.items
            .filter((_, itemIndex) => !skip.has(itemKey(dayIndex, blockIndex, itemIndex)))
            .map((item) => {
              const weightType: WeightType =
                item.weightType && VALID_WEIGHT_TYPES.includes(item.weightType as WeightType)
                  ? (item.weightType as WeightType)
                  : 'kg'

              const exercise: RoutineExercise = {
                id: newId(),
                // Si matcheó, se usa el nombre canónico del catálogo: así el
                // ejercicio queda ligado al video, al grupo muscular y al
                // historial en vez de nacer como un string huérfano.
                name: item.match?.name ?? item.name,
                sets: item.sets,
                reps: item.reps,
                weight: item.weight,
                weightType,
                rest: item.rest.replace(/[^0-9]/g, ''),
                notes: item.notes,
              }

              if (item.freeText) exercise.freeText = item.freeText
              if (item.match) {
                exercise.libraryId = item.match.id
                if (item.match.videoUrl) exercise.videoUrl = item.match.videoUrl
                if (item.match.measurementType) exercise.measurementType = item.match.measurementType
              }

              return exercise
            })

          const section: RoutineSection = {
            id: newId(),
            name: block.name || 'Bloque principal',
            collapsed: false,
            exercises,
          }
          if (block.type) {
            section.type = block.type
            const config = toBlockConfig(block)
            if (config) section.config = config
          }
          return section
        })
        .filter((section) => section.exercises.length > 0)

      return {
        id: newId(),
        name: day.name || `Día ${dayIndex + 1}`,
        collapsed: false,
        sections,
      }
    })
    .filter((day) => day.sections.length > 0)
}

/** Clave estable de un ítem dentro del borrador (para el set de descartados). */
export function itemKey(dayIndex: number, blockIndex: number, itemIndex: number): string {
  return `${dayIndex}:${blockIndex}:${itemIndex}`
}
