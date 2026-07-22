import type { OfferStatus } from '@/lib/partners'

// Porcentajes de descuento ofrecidos por el selector "Beneficio principal".
// El set final se cierra con cada marca; hoy es una lista curada + "Otro %".
export const DISCOUNT_OPTIONS = [10, 15, 20, 25, 30, 40, 50] as const

// Rótulos legibles de los estados de un beneficio.
export const OFFER_STATUS_LABEL: Record<OfferStatus, string> = {
  draft:     'Borrador',
  active:    'Activo',
  paused:    'Pausado',
  scheduled: 'Programado',
}

// Payload que el form manda a POST /api/blox-admin/partners/offers.
export type OfferDraft = {
  partner_id: string | null
  partner_name: string | null
  title: string
  discount_percent: number | null
  description: string
  category: string
  code: string
  terms: string
  status: OfferStatus
  starts_at: string | null
  ends_at: string | null
}
