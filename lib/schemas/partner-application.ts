import { z } from 'zod'

export const PARTNER_CATEGORIES = [
  { value: 'nutrition', label: 'Nutrición' },
  { value: 'hydration', label: 'Hidratación' },
  { value: 'recovery', label: 'Recovery' },
  { value: 'wellness', label: 'Bienestar' },
  { value: 'health', label: 'Salud y prevención' },
  { value: 'equipment', label: 'Equipamiento' },
  { value: 'apparel', label: 'Indumentaria' },
  { value: 'sports_technology', label: 'Tecnología deportiva' },
  { value: 'other', label: 'Otra' },
] as const

export const PARTNER_CONTRIBUTIONS = [
  { value: 'exclusive_benefit', label: 'Beneficio exclusivo' },
  { value: 'sampling', label: 'Sampling para atletas' },
  { value: 'athlete_pack', label: 'Pack para atletas o planteles' },
  { value: 'activation', label: 'Activación presencial' },
  { value: 'education', label: 'Contenido o educación' },
  { value: 'rewards', label: 'Premios o sorteos' },
  { value: 'club_deal', label: 'Compra grupal para clubes' },
  { value: 'conversation', label: 'Todavía no lo sé, quiero conversarlo' },
] as const

const categoryValues = PARTNER_CATEGORIES.map((item) => item.value) as [
  (typeof PARTNER_CATEGORIES)[number]['value'],
  ...(typeof PARTNER_CATEGORIES)[number]['value'][],
]

const contributionValues = PARTNER_CONTRIBUTIONS.map((item) => item.value) as [
  (typeof PARTNER_CONTRIBUTIONS)[number]['value'],
  ...(typeof PARTNER_CONTRIBUTIONS)[number]['value'][],
]

export const partnerApplicationSchema = z.object({
  brandName: z
    .string()
    .trim()
    .min(2, 'Ingresá el nombre de la marca.')
    .max(100, 'El nombre es demasiado largo.'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Ingresá un email válido.')
    .max(254, 'El email es demasiado largo.'),
  website: z
    .string()
    .trim()
    .max(180, 'El sitio o usuario es demasiado largo.')
    .optional()
    .default(''),
  category: z.enum(categoryValues, {
    required_error: 'Elegí una categoría.',
    invalid_type_error: 'Elegí una categoría.',
  }),
  description: z
    .string()
    .trim()
    .min(10, 'Contanos un poco más sobre la marca.')
    .max(140, 'Usá hasta 140 caracteres.'),
  contributionType: z.enum(contributionValues, {
    required_error: 'Elegí una forma de sumarte.',
    invalid_type_error: 'Elegí una forma de sumarte.',
  }),
})

export const partnerApplicationRequestSchema = partnerApplicationSchema.extend({
  company: z.string().max(0).optional().default(''),
  startedAt: z.number().int().positive().optional(),
  utmSource: z.string().trim().max(120).optional().default(''),
  utmMedium: z.string().trim().max(120).optional().default(''),
  utmCampaign: z.string().trim().max(120).optional().default(''),
})

export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>
export type PartnerApplicationRequest = z.infer<typeof partnerApplicationRequestSchema>

export function getPartnerCategoryLabel(value: PartnerApplicationInput['category']): string {
  return PARTNER_CATEGORIES.find((item) => item.value === value)?.label ?? value
}

export function getPartnerContributionLabel(
  value: PartnerApplicationInput['contributionType'],
): string {
  return PARTNER_CONTRIBUTIONS.find((item) => item.value === value)?.label ?? value
}
