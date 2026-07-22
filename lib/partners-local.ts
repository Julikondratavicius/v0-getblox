'use client'

// Fallback local (solo navegador) para que la demo funcione aunque la migración
// de partners/partner_offers todavía no se haya corrido en Supabase.
//
// Se usa SOLO cuando el POST al API falla (p. ej. tablas inexistentes). Los items
// locales se mergean con los de la DB en el hub y el detalle. Cuando el SQL está
// aplicado, el API persiste de verdad y este fallback no entra en juego.

import type { Partner, PartnerOffer } from '@/lib/partners'

const KEY = 'blox_partners_local_v1'

type LocalStore = { partners: Partner[]; offers: PartnerOffer[] }

const EMPTY: LocalStore = { partners: [], offers: [] }

export function readLocal(): LocalStore {
  if (typeof window === 'undefined') return EMPTY
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw) as LocalStore
    return { partners: parsed.partners ?? [], offers: parsed.offers ?? [] }
  } catch {
    return EMPTY
  }
}

function write(store: LocalStore) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    // storage lleno o deshabilitado: la demo sigue en memoria de la página.
  }
}

export function appendLocal(offer: PartnerOffer, partner: Partner | null): void {
  const store = readLocal()
  if (partner && !store.partners.some((p) => p.id === partner.id)) {
    store.partners = [partner, ...store.partners]
  }
  store.offers = [offer, ...store.offers]
  write(store)
}

export function localId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
