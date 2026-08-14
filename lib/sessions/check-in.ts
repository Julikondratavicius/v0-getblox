export type CheckInSignal =
  | 'sleep'
  | 'fatigue'
  | 'muscularState'
  | 'stress'
  | 'energy'
  | 'readiness'

export type CheckInValue = 1 | 2 | 3 | 4 | 5

export type CheckInAnswers = Record<CheckInSignal, CheckInValue>

export type CheckInOption = {
  value: CheckInValue
  label: string
  resultLabel: string
}

export type CheckInQuestion = {
  key: CheckInSignal
  shortLabel: string
  label: string
  question: string
  options: readonly CheckInOption[]
}

const values = (
  labels: readonly [string, string, string, string, string],
  resultLabels: readonly [string, string, string, string, string] = labels,
): readonly CheckInOption[] => labels.map((label, index) => ({
  value: (index + 1) as CheckInValue,
  label,
  resultLabel: resultLabels[index],
}))

export const CHECK_IN_QUESTIONS: readonly CheckInQuestion[] = [
  {
    key: 'sleep',
    shortLabel: 'Sueño',
    label: 'Calidad del sueño',
    question: '¿Cómo dormiste anoche?',
    options: values(
      ['Muy mal', 'Mal', 'Normal', 'Bien', 'Excelente'],
      ['Muy malo', 'Malo', 'Normal', 'Bueno', 'Excelente'],
    ),
  },
  {
    key: 'fatigue',
    shortLabel: 'Fatiga',
    label: 'Fatiga percibida',
    question: '¿Cómo sentís tu nivel de fatiga hoy?',
    options: values(
      ['Muy fatigado', 'Bastante fatigado', 'Moderado', 'Poco fatigado', 'Nada fatigado'],
      ['Muy alta', 'Alta', 'Moderada', 'Baja', 'Muy baja'],
    ),
  },
  {
    key: 'muscularState',
    shortLabel: 'Estado muscular',
    label: 'Estado muscular percibido',
    question: '¿Cómo sentís el cuerpo hoy?',
    options: values(['Muy cargado', 'Cargado', 'Normal', 'Bien', 'Suelto / recuperado']),
  },
  {
    key: 'stress',
    shortLabel: 'Estrés',
    label: 'Estrés percibido',
    question: '¿Cómo está tu nivel de estrés hoy?',
    options: values(['Muy alto', 'Alto', 'Moderado', 'Bajo', 'Muy bajo']),
  },
  {
    key: 'energy',
    shortLabel: 'Energía',
    label: 'Energía percibida',
    question: '¿Cuánta energía sentís que tenés hoy?',
    options: values(['Muy baja', 'Baja', 'Normal', 'Alta', 'Muy alta']),
  },
  {
    key: 'readiness',
    shortLabel: 'Preparación',
    label: 'Preparación percibida',
    question: '¿Qué tan preparado sentís el cuerpo hoy?',
    options: values(
      ['Nada preparado', 'Poco preparado', 'Moderadamente preparado', 'Preparado', 'Muy preparado'],
      ['Muy baja', 'Baja', 'Moderada', 'Alta', 'Muy alta'],
    ),
  },
]

export function hasCompleteCheckIn(
  answers: Partial<CheckInAnswers>,
): answers is CheckInAnswers {
  return CHECK_IN_QUESTIONS.every((question) => answers[question.key] !== undefined)
}

/** Fórmula determinística del brief: 1 → 0, 5 → 100. */
export function calculateCheckInScore(answers: CheckInAnswers): number {
  const total = CHECK_IN_QUESTIONS.reduce(
    (sum, question) => sum + answers[question.key],
    0,
  )
  const average = total / CHECK_IN_QUESTIONS.length
  return Math.round(((average - 1) / 4) * 100)
}

export function getScoreBand(score: number): string {
  if (score <= 39) return 'Estado percibido bajo'
  if (score <= 59) return 'Estado percibido moderado'
  if (score <= 79) return 'Buen estado percibido'
  return 'Muy buen estado percibido'
}

export function getResultLabel(question: CheckInQuestion, value: CheckInValue): string {
  return question.options.find((option) => option.value === value)?.resultLabel ?? ''
}
