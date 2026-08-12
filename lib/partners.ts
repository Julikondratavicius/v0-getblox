// Tipos y helpers compartidos de BLOX Partners (superadmin + app del atleta).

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
  logo_url: string | null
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

// ── Estado efectivo ─────────────────────────────────────────────────────────
//
// `offer.status` guarda la INTENCIÓN del superadmin (lo prendí / lo apagué /
// lo programé), no el estado observable. El estado observable se deriva acá,
// en cada lectura, y lo usan las DOS superficies (admin y app del atleta).
//
// Por qué derivado y no un cron que flipee `scheduled → active` a la fecha:
// un cron que no corre es un beneficio que nunca arranca, y nadie se entera
// hasta que la marca pregunta. Derivarlo no tiene nada que pueda fallar en
// silencio, no cuesta infraestructura nueva, y hace imposible que el admin y
// el atleta muestren cosas distintas.

export type EffectiveOfferState =
  | 'active'      // visible para el atleta
  | 'scheduled'   // cargado, todavía no arrancó
  | 'expired'     // pasó su fecha de fin
  | 'paused'      // apagado a mano
  | 'hidden'      // borrador, o la marca está pausada

export function effectiveOfferState(
  offer: Pick<PartnerOffer, 'status' | 'starts_at' | 'ends_at'>,
  partner: Pick<Partner, 'status'> | null | undefined,
  now: Date = new Date(),
): EffectiveOfferState {
  // La marca manda sobre sus beneficios: pausar la marca los apaga todos.
  if (partner && partner.status !== 'active') return 'hidden'
  if (offer.status === 'draft') return 'hidden'
  if (offer.status === 'paused') return 'paused'

  const t = now.getTime()
  if (offer.starts_at && t < new Date(offer.starts_at).getTime()) return 'scheduled'
  if (offer.ends_at && t > new Date(offer.ends_at).getTime()) return 'expired'
  return 'active'
}

/** ¿El atleta lo tiene que ver en su lista? Única fuente de verdad. */
export function isOfferVisibleToAthlete(
  offer: Pick<PartnerOffer, 'status' | 'starts_at' | 'ends_at'>,
  partner: Pick<Partner, 'status'> | null | undefined,
  now: Date = new Date(),
): boolean {
  return effectiveOfferState(offer, partner, now) === 'active'
}

export const EFFECTIVE_STATE_LABEL: Record<EffectiveOfferState, string> = {
  active:    'Activo',
  scheduled: 'Programado',
  expired:   'Terminado',
  paused:    'Pausado',
  hidden:    'Oculto',
}

// ── Fechas ──────────────────────────────────────────────────────────────────
//
// Argentina es UTC-3 todo el año (no hay horario de verano desde 2009), así
// que el offset se puede fijar sin librería de zonas horarias.
//
// El bug que esto arregla: un <input type="date"> da "2026-09-30", y
// `new Date("2026-09-30")` es medianoche UTC = 2026-09-29 21:00 en Argentina.
// Un beneficio "hasta el 30" se cortaba el 29 a las 21:00 — un día menos del
// prometido. Y uno que "arranca hoy" ya estaba activo desde ayer a la noche.
const AR_OFFSET = '-03:00'

/** "2026-09-30" → inicio de ese día en hora argentina. */
export function startOfDayAR(date: string): string {
  return new Date(`${date}T00:00:00${AR_OFFSET}`).toISOString()
}

/** "2026-09-30" → FIN de ese día en hora argentina (incluye el día entero). */
export function endOfDayAR(date: string): string {
  return new Date(`${date}T23:59:59.999${AR_OFFSET}`).toISOString()
}
