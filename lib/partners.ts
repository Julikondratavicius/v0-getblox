// Tipos y helpers compartidos de BLOX Partners (superadmin).

export type PartnerStatus = 'active' | 'paused'
export type OfferStatus = 'draft' | 'active' | 'paused' | 'scheduled'

export type Partner = {
  id: string
  name: string
  category: string | null
  website: string | null
  contact_name: string | null
  support_email: string | null
  initials: string | null
  color: string | null
  status: PartnerStatus
  created_at: string
}

export type PartnerOffer = {
  id: string
  partner_id: string
  title: string
  discount_percent: number | null
  description: string | null
  category: string | null
  code: string | null
  terms: string | null
  audience: string
  status: OfferStatus
  starts_at: string | null
  ends_at: string | null
  created_at: string
}

// Helpers de presentación para el mark (avatar) de una marca partner.

const MARK_COLORS = ['#0d9488', '#ea580c', '#7c3aed', '#16a34a', '#2563eb', '#db2777', '#ca8a04']

export function initialsFrom(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase()
  return (words[0]![0]! + words[1]![0]!).toUpperCase()
}

export function colorFrom(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return MARK_COLORS[hash % MARK_COLORS.length]!
}
