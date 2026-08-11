import type {
  AthleteDecisionCase,
  AthleteTimelineItem,
  IntelligenceEvidence,
  IntelligencePriority,
  IntelligenceSignal,
  IntelligenceSignalType,
} from '@/lib/intelligence/types'
import { RULES_VERSION, V1_RULE_IDS } from '@/lib/intelligence/types'
import {
  BAJA_PROLONGADA_DIAS,
  FICHA_AVISO_DIAS,
  FICHA_CRITICA_DIAS,
  LOW_FEELING,
  RPE_ALTO,
  RPE_MUY_ALTO,
  esBaja,
} from '@/lib/intelligence/thresholds'

const DAY_MS = 24 * 60 * 60 * 1000

export type IntelligencePlayer = {
  id: string
  fullName: string
  playerStatus: string
  squadName: string | null
  updatedAt: string
  /** ISO de `players.federation_expiry`. `null` si no está fichado. */
  federationExpiry?: string | null
  /**
   * Desde cuándo rige el estado actual del plantel.
   *
   * Hoy la columna `players.player_status_since` NO existe todavía, así que
   * llega `null` y la regla de baja prolongada degrada a seguimiento. NO usar
   * `updatedAt` como reemplazo: se mueve al corregir un dorsal, y haría ver un
   * lesionado de hace un mes como recién marcado.
   */
  statusSince?: string | null
}

export type IntelligenceCheckin = {
  id: string
  playerId: string
  eventId: string
  eventTitle: string | null
  eventType: string
  rpe: number | null
  feeling: number | null
  note: string | null
  respondedAt: string
}

export type IntelligenceAvailability = {
  id: string
  playerId: string
  eventId: string
  eventTitle: string
  /** `partido` | `entrenamiento` | `gimnasio` | … Sin esto la señal decía
   *  "el próximo evento" y obligaba a ir a buscar de qué evento hablaba. */
  eventType: string
  eventStartsAt: string
  declared: string
  note: string | null
  declaredAt: string
}

type SignalDraft = IntelligenceSignal & { score: number }

const PRIORITY_WEIGHT: Record<IntelligencePriority, number> = {
  alta: 300,
  media: 200,
  seguimiento: 100,
}

const STATUS_LABELS: Record<string, string> = {
  disponible: 'Disponible',
  disponible_restriccion: 'Disponible con restricción',
  lesionado: 'Lesionado',
  recuperacion: 'En recuperación',
  suspendido: 'Suspendido',
  ausente: 'Ausente',
}

function isoTime(value: string): number {
  const time = new Date(value).getTime()
  return Number.isFinite(time) ? time : 0
}

/** Corta en el último espacio antes del límite, para no partir una palabra. */
function recortar(texto: string, max: number): string {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  if (limpio.length <= max) return limpio
  const corte = limpio.lastIndexOf(' ', max)
  return `${limpio.slice(0, corte > max * 0.6 ? corte : max)}…`
}

function signal(
  playerId: string,
  type: IntelligenceSignalType,
  priority: IntelligencePriority,
  title: string,
  explanation: string,
  observedAt: string,
  evidence: IntelligenceEvidence[],
  recommendation: string,
  score: number,
): SignalDraft {
  return {
    id: `${playerId}:${type}:${evidence[0]?.id ?? observedAt}`,
    type,
    priority,
    title,
    explanation,
    observedAt,
    evidence,
    recommendation,
    rule: { id: type, version: RULES_VERSION },
    score: PRIORITY_WEIGHT[priority] + score,
  }
}

function buildStatusSignal(player: IntelligencePlayer): SignalDraft | null {
  const config: Record<string, {
    priority: IntelligencePriority
    title: string
    explanation: string
    recommendation: string
    score: number
  }> = {
    lesionado: {
      priority: 'alta',
      title: 'Figura como lesionado',
      explanation: 'El estado operativo actual indica que no está disponible para entrenar o competir.',
      recommendation: 'Revisá que la disponibilidad y la planificación reflejen su situación actual.',
      score: 95,
    },
    recuperacion: {
      priority: 'media',
      title: 'Está en recuperación',
      explanation: 'El atleta figura en una etapa de recuperación y puede necesitar seguimiento antes de progresar.',
      recommendation: 'Confirmá su próximo paso con el responsable del retorno y revisá la exposición prevista.',
      score: 80,
    },
    disponible_restriccion: {
      priority: 'media',
      title: 'Entrena con restricción',
      explanation: 'El estado del plantel informa una restricción activa.',
      recommendation: 'Verificá que el staff conozca la restricción antes de la próxima actividad.',
      score: 72,
    },
    suspendido: {
      priority: 'media',
      title: 'No está disponible por suspensión',
      explanation: 'El estado actual puede afectar convocatorias y planificación competitiva.',
      recommendation: 'Revisá las próximas convocatorias para evitar inconsistencias.',
      score: 64,
    },
    ausente: {
      priority: 'seguimiento',
      title: 'Figura como ausente',
      explanation: 'El estado actual indica una ausencia operativa del plantel.',
      recommendation: 'Confirmá si el estado sigue vigente y actualizalo cuando corresponda.',
      score: 50,
    },
  }

  const match = config[player.playerStatus]
  if (!match) return null

  return signal(
    player.id,
    'player_status',
    match.priority,
    match.title,
    match.explanation,
    player.updatedAt,
    [{
      id: `status:${player.id}`,
      label: 'Estado del plantel',
      value: STATUS_LABELS[player.playerStatus] ?? player.playerStatus,
      detail: null,
      observedAt: player.updatedAt,
      source: 'plantel',
    }],
    match.recommendation,
    match.score,
  )
}

/**
 * Ficha federativa por vencer.
 *
 * Antes vivía suelta en el dashboard del club, fuera del ranking: un atleta con
 * la ficha vencida y bienestar bajo aparecía dos veces en dos bloques distintos
 * sin que nada dijera cuál mirar primero. Como regla, entra al mismo orden.
 *
 * Pesa alto pero por debajo de una lesión: la ficha invalida la convocatoria,
 * no la salud del atleta.
 */
function buildFederationSignal(player: IntelligencePlayer, now: number): SignalDraft | null {
  const expiry = player.federationExpiry
  if (!expiry) return null

  const expiryTime = isoTime(expiry)
  if (!expiryTime) return null

  const days = Math.floor((expiryTime - now) / DAY_MS)
  if (days > FICHA_AVISO_DIAS) return null

  const vencida = days < 0
  const critica = days <= FICHA_CRITICA_DIAS

  const title = vencida
    ? 'Tiene la ficha federativa vencida'
    : days === 0
      ? 'La ficha federativa le vence hoy'
      : `La ficha federativa le vence en ${days} ${days === 1 ? 'día' : 'días'}`

  return signal(
    player.id,
    'federation_expiry',
    critica ? 'alta' : 'media',
    title,
    vencida
      ? 'Con la ficha vencida no puede ser incluido en una convocatoria oficial.'
      : 'Si no se renueva a tiempo queda afuera de las próximas convocatorias.',
    expiry,
    [{
      id: `federation:${player.id}`,
      label: 'Vencimiento de ficha',
      value: vencida ? `Vencida hace ${Math.abs(days)} días` : `En ${days} ${days === 1 ? 'día' : 'días'}`,
      detail: null,
      observedAt: expiry,
      source: 'ficha',
    }],
    vencida
      ? 'Gestioná la renovación antes de armar la próxima convocatoria.'
      : 'Avisale al atleta y coordiná la renovación con la secretaría del club.',
    vencida ? 90 : critica ? 76 : 60,
  )
}

/**
 * Baja que se estiró más de lo esperable.
 *
 * Degrada en SILENCIO cuando falta `players.player_status_since`: la columna
 * todavía no existe, y emitir una señal "no sé desde cuándo" por cada atleta
 * de baja agregaría una línea de ruido a todos los casos que ya elevó
 * `player_status`, sin decir nada accionable. La limitación se comunica una
 * sola vez en `limitations` del snapshot, no una vez por atleta.
 *
 * Tampoco sirve caer a `updated_at`: se mueve al corregir un dorsal, así que
 * mostraría un lesionado de hace un mes como recién marcado.
 *
 * Cuando la columna exista, la regla arranca sola sin tocar nada más.
 */
function buildProlongedAbsenceSignal(player: IntelligencePlayer, now: number): SignalDraft | null {
  if (!esBaja(player.playerStatus)) return null

  const since = player.statusSince ? isoTime(player.statusSince) : 0
  if (!since) return null

  const label = STATUS_LABELS[player.playerStatus] ?? player.playerStatus
  const days = Math.floor((now - since) / DAY_MS)
  if (days < BAJA_PROLONGADA_DIAS) return null

  return signal(
    player.id,
    'prolonged_absence',
    'media',
    `Lleva ${days} días como ${label.toLocaleLowerCase('es')}`,
    'La baja se extendió más de lo que suele durar sin una revisión intermedia.',
    player.statusSince!,
    [{
      id: `absence:${player.id}`,
      label: 'Días en el estado actual',
      value: `${days} días`,
      detail: label,
      observedAt: player.statusSince!,
      source: 'plantel',
    }],
    'Revisá con el responsable si el estado sigue vigente o si corresponde actualizarlo.',
    68,
  )
}

function buildPulseSignals(playerId: string, checkins: IntelligenceCheckin[]): SignalDraft[] {
  const latest = checkins[0]
  if (!latest) return []

  const result: SignalDraft[] = []
  const eventLabel = latest.eventTitle ?? 'el último Pulse'

  if (latest.feeling != null && latest.feeling <= LOW_FEELING) {
    const priority: IntelligencePriority = latest.feeling === 1 ? 'alta' : 'media'
    result.push(signal(
      playerId,
      'low_feeling',
      priority,
      `Reportó una sensación de ${latest.feeling}/5`,
      `La respuesta en ${eventLabel} quedó en la zona baja de la escala de sensación.`,
      latest.respondedAt,
      [{
        id: `feeling:${latest.id}`,
        label: 'Sensación',
        value: `${latest.feeling}/5`,
        detail: latest.eventTitle,
        observedAt: latest.respondedAt,
        source: 'pulse',
      }],
      'Revisá cómo llega antes de definir la próxima carga. Esta señal no es un diagnóstico.',
      latest.feeling === 1 ? 92 : 78,
    ))
  }

  if (latest.rpe != null && latest.rpe >= RPE_MUY_ALTO) {
    const priority: IntelligencePriority = latest.rpe === 10 ? 'alta' : 'media'
    result.push(signal(
      playerId,
      'high_rpe',
      priority,
      `Registró RPE ${latest.rpe}/10`,
      `El esfuerzo percibido en ${eventLabel} fue muy alto.`,
      latest.respondedAt,
      [{
        id: `rpe:${latest.id}`,
        label: 'Esfuerzo percibido',
        value: `${latest.rpe}/10`,
        detail: latest.eventTitle,
        observedAt: latest.respondedAt,
        source: 'pulse',
      }],
      'Revisá recuperación y contexto antes de sostener o aumentar la exigencia.',
      latest.rpe === 10 ? 88 : 74,
    ))
  } else {
    const recentThree = checkins.slice(0, 3)
    const highCount = recentThree.filter((item) => (item.rpe ?? 0) >= RPE_ALTO).length
    if (recentThree.length >= 2 && highCount >= 2) {
      result.push(signal(
        playerId,
        'sustained_rpe',
        'media',
        `${highCount} de sus últimos ${recentThree.length} Pulse tuvieron RPE alto`,
        'La exigencia percibida se repitió en varias respuestas recientes.',
        latest.respondedAt,
        recentThree
          .filter((item) => (item.rpe ?? 0) >= RPE_ALTO)
          .map((item) => ({
            id: `rpe:${item.id}`,
            label: 'Esfuerzo percibido',
            value: `${item.rpe}/10`,
            detail: item.eventTitle,
            observedAt: item.respondedAt,
            source: 'pulse' as const,
          })),
        'Mirá la secuencia completa y validá si conviene ajustar la próxima exposición.',
        66,
      ))
    }
  }

  if (latest.note?.trim()) {
    const texto = latest.note.trim()
    result.push(signal(
      playerId,
      'athlete_note',
      'media',
      // El titular ES el comentario. Antes decía "Dejó un comentario para
      // revisar", que obliga a abrir el caso para enterarte de lo único que
      // importa. Si el atleta se tomó el trabajo de escribirlo, se lee.
      `«${recortar(texto, 90)}»`,
      'Blox no interpreta clínicamente el texto: lo destaca para que una persona evalúe el contexto.',
      latest.respondedAt,
      [{
        id: `note:${latest.id}`,
        label: 'Comentario del atleta',
        value: texto,
        detail: latest.eventTitle,
        observedAt: latest.respondedAt,
        source: 'pulse',
      }],
      'Leé el comentario y definí si requiere contacto o seguimiento del staff.',
      82,
    ))
  }

  return result
}

/**
 * Cómo se lee cada respuesta de disponibilidad.
 *
 * La migración 20260627120000 expandió `availability_declared`: además de los
 * dos valores legacy (`no_disponible`, `duda`) el atleta hoy puede declarar un
 * motivo concreto. Mirar solo los legacy dejaba mudo el caso más importante —
 * el que avisa que se lesionó antes del partido.
 *
 * `disponible` no está acá a propósito: no es una señal, es la respuesta
 * esperada.
 */
const EVENT_TYPE_LABEL: Record<string, string> = {
  partido:       'el partido',
  entrenamiento: 'el entrenamiento',
  gimnasio:      'la sesión de gimnasio',
  fisio:         'la sesión de kinesiología',
  viaje:         'el viaje',
  institucional: 'el evento institucional',
}

/**
 * Cuándo, en palabras. "el sábado" se decide mucho más rápido que una fecha:
 * el staff piensa en días de la semana, no en números.
 */
function cuando(startsAt: string, now: number): string {
  const time = isoTime(startsAt)
  if (!time) return ''

  const d0 = new Date(now); d0.setHours(0, 0, 0, 0)
  const d1 = new Date(time); d1.setHours(0, 0, 0, 0)
  const dias = Math.round((d1.getTime() - d0.getTime()) / DAY_MS)

  if (dias === 0) return 'de hoy'
  if (dias === 1) return 'de mañana'
  if (dias > 1 && dias < 7) {
    return `del ${new Date(time).toLocaleDateString('es-AR', { weekday: 'long' })}`
  }
  return `del ${new Date(time).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}`
}

/**
 * Cómo se nombra el evento dentro del titular.
 *
 * Antes las señales decían "el próximo evento", que obliga a salir de la
 * pantalla a averiguar de qué evento se trata — justo lo contrario de poder
 * decidir de un vistazo. Ahora dicen qué es, contra quién y cuándo.
 */
function describirEvento(row: IntelligenceAvailability, now: number): string {
  const tipo = EVENT_TYPE_LABEL[row.eventType] ?? 'el evento'
  const titulo = row.eventTitle?.trim()
  const fecha = cuando(row.eventStartsAt, now)

  // El título solo suma si dice algo que el tipo no dice ya ("Entrenamiento"
  // arriba de "el entrenamiento" es ruido).
  const agregaTitulo = titulo
    && titulo.toLocaleLowerCase('es') !== row.eventType.toLocaleLowerCase('es')
    && !tipo.toLocaleLowerCase('es').includes(titulo.toLocaleLowerCase('es'))

  return [tipo, agregaTitulo ? titulo : null, fecha].filter(Boolean).join(' ')
}

const AVAILABILITY_SIGNALS: Record<string, {
  priority: IntelligencePriority
  label: string
  /** El titular necesita el evento adentro, así que se arma con él. */
  title: (evento: string) => string
  recommendation: string
  score: number
}> = {
  lesionado: {
    priority: 'alta',
    label: 'Lesionado',
    title: (e) => `Avisó que llega lesionado a ${e}`,
    recommendation: 'Confirmá el estado con el cuerpo médico y revisá la convocatoria.',
    score: 94,
  },
  no_disponible: {
    priority: 'alta',
    label: 'No voy',
    title: (e) => `No va a estar en ${e}`,
    recommendation: 'Revisá la convocatoria y confirmá si hace falta reorganizar el plantel.',
    score: 86,
  },
  recuperacion: {
    priority: 'media',
    label: 'En recuperación',
    title: (e) => `Llega a ${e} recuperándose`,
    recommendation: 'Validá qué exposición tolera antes de incluirlo.',
    score: 84,
  },
  disponible_restriccion: {
    priority: 'media',
    label: 'Disponible con restricción',
    title: (e) => `Va a ${e}, pero con una restricción`,
    recommendation: 'Chequeá qué puede hacer y qué no antes de definir su rol.',
    score: 80,
  },
  duda: {
    priority: 'media',
    label: 'Duda',
    title: (e) => `Está en duda para ${e}`,
    recommendation: 'Confirmá su situación antes de cerrar la convocatoria o planificación.',
    score: 76,
  },
  suspendido: {
    priority: 'media',
    label: 'Suspendido',
    title: (e) => `No puede jugar ${e} por suspensión`,
    recommendation: 'Revisá la convocatoria para evitar inconsistencias.',
    score: 70,
  },
  ausente: {
    priority: 'seguimiento',
    label: 'Ausente',
    title: (e) => `Avisó que no va a estar en ${e}`,
    recommendation: 'Confirmá si la ausencia sigue vigente cuando se arme la convocatoria.',
    score: 58,
  },
}

function buildAvailabilitySignal(
  playerId: string,
  rows: IntelligenceAvailability[],
  now: number,
): SignalDraft | null {
  // `rows` viene ordenado por fecha del evento, así que el primero que matchea
  // es el evento más próximo — que es el que obliga a decidir.
  const relevant = rows.find((row) => row.declared in AVAILABILITY_SIGNALS)
  if (!relevant) return null

  const config = AVAILABILITY_SIGNALS[relevant.declared]!
  const evento = describirEvento(relevant, now)

  return signal(
    playerId,
    'event_availability',
    config.priority,
    config.title(evento),
    // Si dejó un motivo, ESE es el contexto que importa. Repetir el nombre del
    // evento acá no agrega nada: ya está en el titular.
    relevant.note?.trim()
      ? `Motivo que dejó: «${relevant.note.trim()}»`
      : 'No dejó un motivo.',
    relevant.declaredAt,
    [{
      id: `availability:${relevant.id}`,
      label: 'Disponibilidad',
      value: config.label,
      detail: relevant.note,
      observedAt: relevant.declaredAt,
      source: 'disponibilidad',
    }],
    config.recommendation,
    config.score,
  )
}

function buildTimeline(
  player: IntelligencePlayer,
  checkins: IntelligenceCheckin[],
  availability: IntelligenceAvailability[],
): AthleteTimelineItem[] {
  const items: AthleteTimelineItem[] = []

  if (player.playerStatus !== 'disponible') {
    items.push({
      id: `timeline:status:${player.id}`,
      type: 'plantel',
      title: `Estado: ${STATUS_LABELS[player.playerStatus] ?? player.playerStatus}`,
      detail: 'Estado operativo actual del plantel.',
      observedAt: player.updatedAt,
      tone: player.playerStatus === 'lesionado' ? 'alerta' : 'atencion',
    })
  }

  for (const row of checkins.slice(0, 6)) {
    const metrics = [
      row.rpe != null ? `RPE ${row.rpe}/10` : null,
      row.feeling != null ? `sensación ${row.feeling}/5` : null,
    ].filter(Boolean).join(' · ')
    items.push({
      id: `timeline:pulse:${row.id}`,
      type: 'pulse',
      title: row.eventTitle ?? 'Respuesta Pulse',
      detail: [metrics, row.note?.trim() || null].filter(Boolean).join(' — ') || null,
      observedAt: row.respondedAt,
      tone: (row.feeling ?? 5) <= LOW_FEELING || (row.rpe ?? 0) >= RPE_MUY_ALTO ? 'atencion' : 'neutral',
    })
  }

  for (const row of availability.slice(0, 3)) {
    // Mismo mapa que las señales: sin esto, un "lesionado" se leía como "Voy".
    const declared = AVAILABILITY_SIGNALS[row.declared]
    const tone: AthleteTimelineItem['tone'] = !declared
      ? 'positivo'
      : declared.priority === 'alta'
        ? 'alerta'
        : 'atencion'

    items.push({
      id: `timeline:availability:${row.id}`,
      type: 'disponibilidad',
      title: `${row.eventTitle}: ${declared?.label ?? 'Voy'}`,
      detail: row.note,
      observedAt: row.declaredAt,
      tone,
    })
  }

  return items.sort((a, b) => isoTime(b.observedAt) - isoTime(a.observedAt))
}

function priorityRank(priority: IntelligencePriority): number {
  return PRIORITY_WEIGHT[priority]
}

export function buildDecisionCases({
  players,
  checkins,
  availability,
  now = Date.now(),
}: {
  players: IntelligencePlayer[]
  checkins: IntelligenceCheckin[]
  availability: IntelligenceAvailability[]
  /** Inyectable para poder fijar el reloj en los chequeos. */
  now?: number
}): AthleteDecisionCase[] {
  const checkinsByPlayer = new Map<string, IntelligenceCheckin[]>()
  const availabilityByPlayer = new Map<string, IntelligenceAvailability[]>()

  for (const row of checkins) {
    const current = checkinsByPlayer.get(row.playerId) ?? []
    current.push(row)
    checkinsByPlayer.set(row.playerId, current)
  }
  for (const rows of checkinsByPlayer.values()) {
    rows.sort((a, b) => isoTime(b.respondedAt) - isoTime(a.respondedAt))
  }

  for (const row of availability) {
    const current = availabilityByPlayer.get(row.playerId) ?? []
    current.push(row)
    availabilityByPlayer.set(row.playerId, current)
  }
  for (const rows of availabilityByPlayer.values()) {
    rows.sort((a, b) => isoTime(a.eventStartsAt) - isoTime(b.eventStartsAt))
  }

  const ranked: Array<AthleteDecisionCase & { sortScore: number; lastObservedAt: number }> = []

  for (const player of players) {
    const playerCheckins = checkinsByPlayer.get(player.id) ?? []
    const playerAvailability = availabilityByPlayer.get(player.id) ?? []
    const signals: SignalDraft[] = []

    const statusSignal = buildStatusSignal(player)
    if (statusSignal) signals.push(statusSignal)
    signals.push(...buildPulseSignals(player.id, playerCheckins))
    const availabilitySignal = buildAvailabilitySignal(player.id, playerAvailability, now)
    if (availabilitySignal) signals.push(availabilitySignal)
    const federationSignal = buildFederationSignal(player, now)
    if (federationSignal) signals.push(federationSignal)
    const absenceSignal = buildProlongedAbsenceSignal(player, now)
    if (absenceSignal) signals.push(absenceSignal)

    if (signals.length === 0) continue
    signals.sort((a, b) => b.score - a.score || isoTime(b.observedAt) - isoTime(a.observedAt))

    const top = signals[0]!
    const visibleSignals: IntelligenceSignal[] = signals.map(({ score: _score, ...item }) => item)
    const second = visibleSignals[1]
    const ruleIds = [...new Set(visibleSignals.map((item) => item.rule.id))].sort()
    // Solo las reglas que ya existían en v1. Si el caso lo elevaron únicamente
    // reglas nuevas, no hay veredicto viejo que pueda corresponderle.
    const legacyIds = ruleIds.filter((id) => (V1_RULE_IDS as readonly string[]).includes(id))
    ranked.push({
      id: `case:${player.id}`,
      // Ordenado para que la huella sea estable entre requests: el mismo caso
      // tiene que dar la misma firma aunque cambie el orden de las señales.
      signature: ruleIds.join('+'),
      legacySignature: legacyIds.length > 0 && legacyIds.length < ruleIds.length
        ? legacyIds.join('+')
        : null,
      verdict: null,
      verdictStale: false,
      athlete: {
        id: player.id,
        name: player.fullName,
        squadName: player.squadName,
        status: player.playerStatus,
      },
      priority: top.priority,
      headline: top.title,
      // El resumen dice QUÉ MÁS pasó, no cuántas señales hubo. "3 señales" es
      // un dato sobre el motor; "además llega lesionado al partido del sábado"
      // es un dato sobre el atleta, que es lo que hace decidir.
      summary: second
        ? `Además: ${second.title.charAt(0).toLocaleLowerCase('es')}${second.title.slice(1)}`
        : top.explanation,
      recommendation: top.recommendation,
      signals: visibleSignals,
      timeline: buildTimeline(player, playerCheckins, playerAvailability),
      sortScore: top.score + signals.length,
      lastObservedAt: Math.max(...signals.map((item) => isoTime(item.observedAt))),
    })
  }

  return ranked
    .sort((a, b) => b.sortScore - a.sortScore || b.lastObservedAt - a.lastObservedAt || a.athlete.name.localeCompare(b.athlete.name, 'es'))
    .map(({ sortScore: _sortScore, lastObservedAt: _lastObservedAt, ...item }) => item)
}

export function comparePriority(a: IntelligencePriority, b: IntelligencePriority): number {
  return priorityRank(b) - priorityRank(a)
}
