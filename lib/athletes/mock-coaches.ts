export type CoachPlan = {
  name: string
  price: number
  currency: string
  description: string
  features: string[]
  highlight?: boolean
}

export type Coach = {
  slug: string
  name: string
  handle: string
  verified: boolean
  specialty: string[]
  modality: 'presencial' | 'online' | 'hibrido'
  location: string
  bio: string
  methodology: string[]
  activeAthletes: number
  priceFrom: number
  currency: string
  contactWhatsapp?: string
  plans: CoachPlan[]
  initials: string
}

export const MOCK_COACHES: Coach[] = [
  {
    slug: 'rodrigo-perez',
    name: 'Rodrigo Pérez',
    handle: 'rodrigoperez',
    verified: true,
    specialty: ['CrossFit', 'Fitness Funcional'],
    modality: 'hibrido',
    location: 'Buenos Aires, Argentina',
    bio: 'Llevo 8 años entrenando atletas que buscan mejorar su rendimiento sin sacrificar su vida. Trabajo con personas que tienen entre 8 y 15 horas disponibles por semana y quieren resultados reales con programación inteligente. Cada plan es diferente porque cada atleta es diferente.',
    methodology: ['Periodización por bloques', 'Control de carga', 'RPE', 'Recuperación activa'],
    activeAthletes: 12,
    priceFrom: 28,
    currency: 'USD',
    plans: [
      {
        name: 'Básico',
        price: 15,
        currency: 'USD',
        description: 'Para quienes empiezan a estructurar su entrenamiento.',
        features: [
          'Rutina semanal personalizada',
          'Seguimiento mensual via Blox',
          'Canal de consultas por WhatsApp',
        ],
      },
      {
        name: 'Pro',
        price: 28,
        currency: 'USD',
        description: 'Para atletas que quieren avanzar rápido con acompañamiento cercano.',
        features: [
          'Todo del plan Básico',
          'Ajustes semanales + feedback de video',
          'Análisis de progresión mensual',
          'Acceso prioritario',
        ],
        highlight: true,
      },
      {
        name: 'Elite',
        price: 50,
        currency: 'USD',
        description: 'Acompañamiento full para atletas que compiten.',
        features: [
          'Todo del plan Performance',
          'Check-in diario',
          'Programación de pico de forma',
          'Análisis de competencia',
        ],
      },
    ],
    initials: 'RP',
  },
]

export function getCoachBySlug(slug: string): Coach | undefined {
  return MOCK_COACHES.find((c) => c.slug === slug)
}

export const MODALITY_LABELS: Record<Coach['modality'], string> = {
  presencial: 'Presencial',
  online: 'Online',
  hibrido: 'Online & Presencial',
}
