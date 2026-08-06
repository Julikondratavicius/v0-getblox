/**
 * Athlete Timeline — todo el contexto de una persona.
 *
 * El problema que resuelve: con 10 registros una lista cronológica alcanza;
 * con 1.000 deja de servir. Acá vive la regla de compresión, que es lo único
 * que hace legible un historial largo:
 *
 *   hoy y ayer   → abiertos, uno por uno
 *   esta semana  → agrupada, expandible
 *   más atrás    → resumida por semana ("4 entrenamientos · RPE prom. 6,2")
 *
 * El dato original nunca se pierde: se comprime visualmente y se expande.
 *
 * Es lógica pura a propósito — la usan el route handler y la UI, y se puede
 * razonar sin Supabase de por medio.
 */

export const CLUB_TIMEZONE = 'America/Argentina/Buenos_Aires'

export type TimelineKind =
  | 'pulse'
  | 'disponibilidad'
  | 'convocatoria'
  | 'sesion'
  | 'veredicto'

export type TimelineTone = 'alerta' | 'atencion' | 'neutral' | 'positivo'

export type TimelineEntry = {
  id: string
  kind: TimelineKind
  title: string
  detail: string | null
  observedAt: string
  tone: TimelineTone
  /** Métricas para poder resumir un grupo sin volver al servidor. */
  rpe: number | null
  feeling: number | null
  durationMinutes: number | null
}

/**
 * Una decisión en la cadena Observación → Señal → Decisión → Acción →
 * Resultado. Hoy solo se persiste el veredicto del staff; el resto de los
 * eslabones se van a ir sumando cuando existan las acciones.
 */
export type DecisionEntry = {
  id: string
  at: string
  /** Qué observó Blox. */
  signal: string
  /** Qué hizo una persona con eso. Null = todavía no decidió nadie. */
  decision: string | null
  author: string | null
  tone: TimelineTone
}

export type AthleteSummary = {
  status: string
  statusLabel: string
  lastPulse: { rpe: number | null; feeling: number | null; at: string; eventTitle: string | null } | null
  /** Carga de los últimos 7 días: número simple, sin comparaciones contra baseline. */
  week: { sessions: number; avgRpe: number | null; units: number | null }
  nextEvent: { title: string; startsAt: string; type: string } | null
  openSignals: number
}

export type AthleteTimelinePayload = {
  athlete: {
    id: string
    name: string
    squadName: string | null
    status: string
  }
  summary: AthleteSummary
  decisions: DecisionEntry[]
  entries: TimelineEntry[]
  nextCursor: string | null
}

// ── Fechas en la zona del club ───────────────────────────────────────────────
// Nunca la del navegador: un coach mirando desde otro huso vería días corridos.

export function dayKey(iso: string, timeZone = CLUB_TIMEZONE): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  // 'en-CA' da YYYY-MM-DD, que ordena alfabéticamente igual que cronológicamente.
  return date.toLocaleDateString('en-CA', { timeZone })
}

function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y!, m! - 1, d!))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Lunes de la semana a la que pertenece `key`. */
export function weekStart(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y!, m! - 1, d!))
  const weekday = (date.getUTCDay() + 6) % 7   // 0 = lunes
  return addDays(key, -weekday)
}

// ── Agrupación ───────────────────────────────────────────────────────────────

export type TimelineGroup = {
  id: string
  label: string
  /** Abierto = se listan los ítems. Cerrado = se muestra el resumen. */
  defaultOpen: boolean
  summary: string
  entries: TimelineEntry[]
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function humanDate(key: string): string {
  const [, m, d] = key.split('-')
  return `${Number(d)} de ${MONTHS[Number(m) - 1]}`
}

/**
 * Resumen de un grupo. Es lo que se lee cuando está cerrado, así que tiene que
 * decir algo — nunca "5 eventos".
 */
export function summarize(entries: TimelineEntry[]): string {
  if (entries.length === 0) return 'Sin registros'

  const parts: string[] = []

  const sessions = entries.filter((e) => e.kind === 'sesion' || e.kind === 'pulse').length
  if (sessions > 0) parts.push(`${sessions} ${sessions === 1 ? 'registro' : 'registros'} de entrenamiento`)

  const rpes = entries.map((e) => e.rpe).filter((v): v is number => v != null)
  if (rpes.length > 0) {
    const avg = rpes.reduce((a, b) => a + b, 0) / rpes.length
    parts.push(`RPE prom. ${avg.toFixed(1).replace('.', ',')}`)
  }

  const flagged = entries.filter((e) => e.tone === 'alerta' || e.tone === 'atencion').length
  if (flagged > 0) parts.push(`${flagged} ${flagged === 1 ? 'señal' : 'señales'}`)

  const notes = entries.filter((e) => e.kind === 'pulse' && e.detail).length
  if (notes > 0 && flagged === 0) parts.push(`${notes} con comentario`)

  return parts.length > 0 ? parts.join(' · ') : `${entries.length} registros`
}

export function groupTimeline(
  entries: TimelineEntry[],
  now = new Date(),
  timeZone = CLUB_TIMEZONE,
): TimelineGroup[] {
  const today     = dayKey(now.toISOString(), timeZone)
  const yesterday = addDays(today, -1)
  const thisWeek  = weekStart(today)

  const buckets = new Map<string, TimelineEntry[]>()

  for (const entry of entries) {
    const key = dayKey(entry.observedAt, timeZone)
    if (!key) continue

    // Hoy y ayer viven solos. Todo lo demás cae en su semana.
    const bucket = key === today ? 'today'
      : key === yesterday ? 'yesterday'
      : `week:${weekStart(key)}`

    const list = buckets.get(bucket) ?? []
    list.push(entry)
    buckets.set(bucket, list)
  }

  const groups: TimelineGroup[] = []

  const push = (id: string, label: string, defaultOpen: boolean, list: TimelineEntry[] | undefined) => {
    if (!list || list.length === 0) return
    groups.push({ id, label, defaultOpen, summary: summarize(list), entries: list })
  }

  push('today', 'Hoy', true, buckets.get('today'))
  push('yesterday', 'Ayer', true, buckets.get('yesterday'))

  const weekKeys = [...buckets.keys()]
    .filter((key) => key.startsWith('week:'))
    .sort()
    .reverse()

  for (const key of weekKeys) {
    const start = key.slice('week:'.length)
    const label = start === thisWeek
      ? 'Esta semana'
      : `Semana del ${humanDate(start)}`
    // Esta semana arranca abierta; las anteriores, resumidas.
    push(key, label, start === thisWeek, buckets.get(key))
  }

  return groups
}
