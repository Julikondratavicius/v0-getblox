/**
 * El contexto que BLOX pone solo. Es lo único que separa a las Notas de un
 * bloc de notas cualquiera, y tiene que ser invisible al escribir.
 *
 * Todo acá es local y determinístico: matching contra la lista que la pantalla
 * ya tiene cargada. Sin red, sin IA, sin latencia. Eso no es una limitación —
 * es el requisito: en el medio de la cancha no hay señal, y el contexto tiene
 * que aparecer igual.
 */

export type ContextEvent = {
  id: string
  title: string
  startsAt: string
  endsAt: string | null
}

export type ContextPlayer = {
  id: string
  fullName: string
  jerseyNumber: number | null
}

/** Desde 60 min antes del arranque hasta 120 min después del final. */
const BEFORE_MS = 60 * 60 * 1_000
const AFTER_MS  = 120 * 60 * 1_000

/**
 * ¿Hay un evento en curso ahora?
 *
 * La ventana es generosa a propósito: el coach anota en el vestuario antes de
 * empezar y en el auto después de terminar, y esas dos notas pertenecen al
 * mismo partido tanto como la que escribe en el entretiempo.
 */
export function detectEvent(events: ContextEvent[], now = new Date()): ContextEvent | null {
  const t = now.getTime()

  const candidates = events.filter((event) => {
    const start = new Date(event.startsAt).getTime()
    if (Number.isNaN(start)) return false

    const end = event.endsAt ? new Date(event.endsAt).getTime() : start + 90 * 60 * 1_000
    return t >= start - BEFORE_MS && t <= end + AFTER_MS
  })

  if (candidates.length === 0) return null

  // Si se superponen dos, gana el que arrancó más cerca de ahora.
  return candidates.sort((a, b) =>
    Math.abs(new Date(a.startsAt).getTime() - t) - Math.abs(new Date(b.startsAt).getTime() - t),
  )[0] ?? null
}

/** Sin acentos, sin mayúsculas: "Matías" y "matias" son la misma persona. */
function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export type PlayerMatch = {
  player: ContextPlayer
  /** Ambiguo = hay más de un jugador con ese mismo nombre escrito. */
  ambiguous: boolean
}

/**
 * Jugadores nombrados en el texto.
 *
 * Reglas, en orden de importancia:
 *
 * 1. **Nunca adivina.** Si dos jugadores se llaman "Matías" y el texto dice
 *    solo "Matías", se marca ambiguo y la pantalla pide desambiguar. Anclar la
 *    nota al Matías equivocado es peor que no anclarla.
 * 2. **Nombre completo primero.** "Matías Rodríguez" gana sobre "Matías".
 * 3. **Palabra entera.** "Ana" no matchea dentro de "Anabela".
 */
export function detectPlayers(text: string, roster: ContextPlayer[]): PlayerMatch[] {
  let haystack = ` ${normalize(text)} `
  if (haystack.trim().length === 0) return []

  const result: PlayerMatch[] = []
  const matched = new Set<string>()

  // 1. Nombre completo, y se CONSUME del texto.
  //
  //    Consumirlo es lo que evita el bug obvio: con "Matías Rodríguez" y
  //    "Matías Pereyra" en el plantel, escribir "hablé con Matías Rodríguez"
  //    etiquetaba a los dos — el apellido resolvía uno, pero la palabra
  //    "Matías" quedaba suelta y volvía a matchear al otro.
  //
  //    Los nombres largos primero, para que "Ana María Paz" gane sobre "Ana".
  const byLength = [...roster].sort((a, b) => b.fullName.length - a.fullName.length)

  for (const player of byLength) {
    const full = normalize(player.fullName)
    if (!full) continue

    const at = haystack.indexOf(` ${full} `)
    if (at === -1) continue

    haystack = haystack.slice(0, at) + ' '.repeat(full.length + 2) + haystack.slice(at + full.length + 2)
    result.push({ player, ambiguous: false })
    matched.add(player.id)
  }

  // 2. Lo que quedó sin consumir: nombres de pila sueltos.
  const byFirstName = new Map<string, ContextPlayer[]>()
  for (const player of roster) {
    if (matched.has(player.id)) continue
    const first = normalize(player.fullName).split(' ')[0] ?? ''
    if (first.length < 3) continue
    const list = byFirstName.get(first) ?? []
    list.push(player)
    byFirstName.set(first, list)
  }

  for (const [first, players] of byFirstName) {
    // Palabra entera: "Ana" no matchea dentro de "Anabela".
    const safe = first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (!new RegExp(`(^|[^a-z0-9])${safe}([^a-z0-9]|$)`).test(haystack)) continue

    const ambiguous = players.length > 1
    for (const player of players) result.push({ player, ambiguous })
  }

  return result
}
