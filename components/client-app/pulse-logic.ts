/**
 * Lógica del Pulse post-evento — agrupación en bloques y ventana de la card.
 *
 * Reglas (ver diagrama de diseño):
 *  • Solo eventos deportivos: 'entrenamiento' y 'partido'.
 *  • Bloque = cadena de eventos donde el hueco (inicio_siguiente − fin_anterior)
 *    es ≤ 2h. Eventos continuos = un solo bloque = una sola card.
 *  • open_at(bloque) = fin del último evento, o inicio+15min si no tiene fin.
 *  • expira(bloque)  = inicio del próximo bloque − 2h; si no hay, open_at + 18h.
 *  • Quiet hours: si open_at cae entre 22:00 y 07:00, se difiere a las 08:00
 *    de la mañana siguiente (nadie carga RPE de madrugada).
 *  • La card se muestra para el bloque más reciente cuyo [open_at, expira) ⊃ now
 *    y que no fue respondido ni omitido (keyed por el evento de cierre).
 */

import type { PlayerEvent } from '@/components/client-app/player-agenda-shared'

const SPORTING = new Set(['entrenamiento', 'partido'])
const TWO_HOURS = 2 * 60 * 60 * 1000
const GAP_MS    = TWO_HOURS
const FIFTEEN   = 15 * 60 * 1000
const EIGHTEEN_HOURS = 18 * 60 * 60 * 1000

export interface PulseBlock {
  /** Evento de cierre del bloque — clave del check-in. */
  lastEventId: string
  /** Tipo predominante del bloque (el del evento de cierre). */
  type: PlayerEvent['type']
  /** Título a mostrar (el del evento de cierre). */
  title: string
  /** Todos los eventos del bloque, ordenados. */
  events: PlayerEvent[]
  openAt: number
  expiresAt: number
}

function endOf(e: PlayerEvent): number {
  const start = new Date(e.starts_at).getTime()
  return e.ends_at ? new Date(e.ends_at).getTime() : start
}

/** Aplica quiet hours: open_at de noche (22–07) → 08:00 del día siguiente. */
function applyQuietHours(openAt: number): number {
  const d = new Date(openAt)
  const h = d.getHours()
  if (h >= 22) {
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 8, 0, 0, 0)
    return next.getTime()
  }
  if (h < 7) {
    const same = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 0, 0, 0)
    return same.getTime()
  }
  return openAt
}

/** Agrupa eventos deportivos en bloques por proximidad (gap ≤ 2h). */
export function buildBlocks(events: PlayerEvent[]): PulseBlock[] {
  const sporting = events
    .filter((e) => SPORTING.has(e.type))
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())

  if (sporting.length === 0) return []

  // Agrupar
  const groups: PlayerEvent[][] = []
  let current: PlayerEvent[] = [sporting[0]!]

  for (let i = 1; i < sporting.length; i++) {
    const prev = current[current.length - 1]!
    const ev   = sporting[i]!
    const gap  = new Date(ev.starts_at).getTime() - endOf(prev)
    if (gap <= GAP_MS) {
      current.push(ev)
    } else {
      groups.push(current)
      current = [ev]
    }
  }
  groups.push(current)

  // Construir bloques con ventana
  return groups.map((evs, idx) => {
    const closer = evs[evs.length - 1]!
    const rawOpen = closer.ends_at ? endOf(closer) : new Date(closer.starts_at).getTime() + FIFTEEN
    const openAt  = applyQuietHours(rawOpen)

    const nextGroup = groups[idx + 1]
    const expiresAt = nextGroup
      ? new Date(nextGroup[0]!.starts_at).getTime() - TWO_HOURS
      : openAt + EIGHTEEN_HOURS

    return {
      lastEventId: closer.id,
      type:        closer.type,
      title:       closer.title,
      events:      evs,
      openAt,
      expiresAt,
    }
  })
}

export interface CheckinState {
  lastEventId: string
  status: 'responded' | 'skipped'
}

/**
 * Devuelve el bloque cuyo check-in está pendiente AHORA, o null.
 * El más reciente con ventana abierta y sin responder/omitir.
 */
export function computePendingBlock(
  events: PlayerEvent[],
  checkins: CheckinState[],
  now: number = Date.now(),
): PulseBlock | null {
  const answered = new Set(checkins.map((c) => c.lastEventId))
  const blocks = buildBlocks(events)

  // De más reciente a más antiguo; el primero con ventana abierta y sin responder.
  const open = blocks
    .filter((b) => now >= b.openAt && now < b.expiresAt && !answered.has(b.lastEventId))
    .sort((a, b) => b.openAt - a.openAt)

  return open[0] ?? null
}
