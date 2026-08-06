export type IntelligencePriority = 'alta' | 'media' | 'seguimiento'

export type IntelligenceSignalType =
  | 'player_status'
  | 'low_feeling'
  | 'high_rpe'
  | 'sustained_rpe'
  | 'athlete_note'
  | 'event_availability'

export type IntelligenceSource = 'plantel' | 'pulse' | 'disponibilidad'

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
    version: 1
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
  /** Veredicto ya emitido por quien está mirando, si lo hay. */
  verdict: IntelligenceVerdict | null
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
  limitations: string[]
  truncated: boolean
}

export type IntelligenceClubOption = {
  id: string
  name: string
  slug: string
  sport: string[]
}
