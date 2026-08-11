import type { TrendTopic } from '@/lib/intelligence/trends'

export type IntelligencePriority = 'alta' | 'media' | 'seguimiento'

/**
 * Versión del set de reglas. Se sube cada vez que se agregan o cambian reglas,
 * porque eso mueve la `signature` de los casos y hay que poder interpretar los
 * veredictos viejos (ver `legacySignature` más abajo).
 *
 *   v1 → estado del plantel, Pulse y disponibilidad.
 *   v2 → + ficha federativa y baja prolongada.
 */
export const RULES_VERSION = 2

/** Reglas que existían en v1. Define qué parte de la firma es comparable
 *  contra los veredictos que ya están guardados. */
export const V1_RULE_IDS: readonly IntelligenceSignalType[] = [
  'player_status',
  'low_feeling',
  'high_rpe',
  'sustained_rpe',
  'athlete_note',
  'event_availability',
]

export type IntelligenceSignalType =
  | 'player_status'
  | 'low_feeling'
  | 'high_rpe'
  | 'sustained_rpe'
  | 'athlete_note'
  | 'event_availability'
  // ── v2 ──
  | 'federation_expiry'
  | 'prolonged_absence'

export type IntelligenceSource = 'plantel' | 'pulse' | 'disponibilidad' | 'ficha'

export type IntelligenceEvidence = {
  id: string
  label: string
  value: string
  detail: string | null
  observedAt: string
  source: IntelligenceSource
}

export type AthleteTimelineItem = {
  id: string
  type: IntelligenceSource
  title: string
  detail: string | null
  observedAt: string
  tone: 'alerta' | 'atencion' | 'neutral' | 'positivo'
}

export type IntelligenceSignal = {
  id: string
  type: IntelligenceSignalType
  priority: IntelligencePriority
  title: string
  explanation: string
  observedAt: string
  evidence: IntelligenceEvidence[]
  recommendation: string
  rule: {
    id: string
    version: number
  }
}

export type IntelligenceVerdict = 'util' | 'ruido'

export type AthleteDecisionCase = {
  id: string
  athlete: {
    id: string
    name: string
    squadName: string | null
    status: string
  }
  priority: IntelligencePriority
  headline: string
  summary: string
  recommendation: string
  signals: IntelligenceSignal[]
  timeline: AthleteTimelineItem[]
  /**
   * Huella de las reglas que elevaron el caso. Es la clave del veredicto:
   * lo que se aprende no es "este atleta", es "esta combinación de reglas".
   */
  signature: string
  /**
   * La misma huella pero contando solo las reglas de v1.
   *
   * Existe porque agregar reglas cambia la `signature` y dejaría huérfanos los
   * veredictos ya guardados en `intelligence_case_feedback`: un atleta que
   * antes firmaba `player_status` pasa a firmar `federation_expiry+player_status`
   * y su "útil" deja de matchear en silencio.
   *
   * Al hidratar se prueba primero la firma exacta y después esta. `null` cuando
   * el caso lo elevaron únicamente reglas nuevas — ahí no hay nada viejo que
   * rescatar.
   */
  legacySignature: string | null
  /** Veredicto ya emitido por quien está mirando, si lo hay. */
  verdict: IntelligenceVerdict | null
  /**
   * El veredicto se recuperó por `legacySignature`, no por la firma exacta:
   * la persona opinó sobre una versión anterior de este caso. La UI lo dice y
   * ofrece reconfirmar en vez de dar por válido un juicio sobre otra cosa.
   */
  verdictStale: boolean
}

export type IntelligenceSnapshot = {
  club: {
    id: string
    name: string
    slug: string
  }
  generatedAt: string
  windowDays: number
  metrics: {
    totalAthletes: number
    athletesWithRecentPulse: number
    pulseCoveragePercent: number
    athletesRequiringAttention: number
    highPriorityCases: number
    signalsDetected: number
  }
  cases: AthleteDecisionCase[]
  /**
   * Cómo viene el plantel, no solo cómo está hoy. Vacío cuando todavía no hay
   * respuestas suficientes: media docena de check-ins no es una tendencia.
   */
  trends: TrendTopic[]
  limitations: string[]
  truncated: boolean
}

export type IntelligenceClubOption = {
  id: string
  name: string
  slug: string
  sport: string[]
}
