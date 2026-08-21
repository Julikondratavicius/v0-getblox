/**
 * HQ — Configuración del dashboard de métricas.
 *
 * Este archivo es el ÚNICO lugar donde se decide qué cuenta es real y qué cuenta
 * es ruido. Si mañana aparece una cuenta de prueba nueva, se agrega acá y todo
 * el dashboard se recalcula solo.
 */

/** Ventana de análisis: cuántas semanas de historia se cargan y se grafican. */
export const WEEKS_OF_HISTORY = 12

/** Días sin ninguna acción para considerar una cuenta "en riesgo". */
export const AT_RISK_DAYS = 10

/** Días sin ninguna acción para considerar una cuenta "dormida". */
export const DORMANT_DAYS = 21

/**
 * Clasificación de cuentas.
 *
 *   real   → cliente de verdad. Es la métrica que se le muestra a un inversor.
 *   equipo → cuentas del founder operando un club real (Caranchos). Uso real,
 *            pero conviene poder sacarlo del número para ver el crecimiento puro.
 *   lab    → demo, seeds, pruebas, superadmin. Nunca cuenta salvo que se pida.
 */
export type AccountTier = 'real' | 'equipo' | 'lab'

/** Trainers de laboratorio por ID (el demo fijo histórico del proyecto). */
export const LAB_TRAINER_IDS: string[] = [
  '00000000-0000-0000-0000-000000000001', // DEMO_TRAINER_ID
]

/** Cualquier email que matchee alguno de estos fragmentos es laboratorio. */
export const LAB_EMAIL_PATTERNS: string[] = [
  '@blox.local',
  '@test.',
  'test@',
  '+test',
  'demo@',
  'prueba@',
  'getbloxapp@gmail.com', // superadmin de plataforma
]

/** Cuentas del equipo: personas de Blox usando el producto en un club real. */
export const TEAM_EMAILS: string[] = [
  'jjkondratavicius@gmail.com',
]

/** Clubes de laboratorio (por slug), si alguna vez se crea uno de prueba. */
export const LAB_CLUB_SLUGS: string[] = []

export function classifyEmail(email: string | null | undefined): AccountTier {
  const e = (email ?? '').trim().toLowerCase()
  if (!e) return 'real'
  if (LAB_EMAIL_PATTERNS.some((p) => e.includes(p))) return 'lab'
  if (TEAM_EMAILS.some((t) => e === t.toLowerCase())) return 'equipo'
  return 'real'
}

/** Qué tiers entran en el cálculo según los filtros activos de la UI. */
export function tiersFor(opts: { equipo: boolean; lab: boolean }): AccountTier[] {
  const tiers: AccountTier[] = ['real']
  if (opts.equipo) tiers.push('equipo')
  if (opts.lab) tiers.push('lab')
  return tiers
}
