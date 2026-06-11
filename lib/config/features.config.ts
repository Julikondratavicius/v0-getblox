// ================================================================
// FEATURE FLAGS — Sistema de planes Blox
//
// Jerarquía (cada nivel sobreescribe al anterior):
//   1. PLAN_FEATURES[trainer.plan]   → bundle del plan
//   2. trainer.features (JSONB)      → overrides individuales
//   3. trainer.is_superadmin         → todo true
// ================================================================

export type Plan = 'free' | 'pro' | 'studio' | 'gym' | 'club'

export type FeatureFlags = {
  // ── Core ──────────────────────────────────────────────────────
  misClientes:     boolean   // gestión de clientes/atletas
  editarCliente:   boolean   // editar perfil del cliente
  rutinas:         boolean   // crear y asignar rutinas
  ejercicios:      boolean   // librería de ejercicios
  sesiones:        boolean   // log de sesiones RPE

  // ── Comunicación ──────────────────────────────────────────────
  mensajes:        boolean   // chat coach ↔ cliente
  notificaciones:  boolean   // alertas de vencimiento, etc.

  // ── Negocio ───────────────────────────────────────────────────
  planesDePago:    boolean   // cobros y seguimiento de pagos
  miNegocio:       boolean   // dashboard de métricas
  referidos:       boolean   // sistema de referidos

  // ── WOD Feed ──────────────────────────────────────────────────
  wods:            boolean   // publicar WODs diarios + leaderboard

  // ── Gym / Club ────────────────────────────────────────────────
  equipoCoaches:   boolean   // gestionar equipo de coaches (gym_owner)
  reportes:        boolean   // reportes y analytics del gym/club
  rutinasGrupales: boolean   // rutinas para grupos/clases (club)

  // ── Grupos de clientes ────────────────────────────────────────
  // Segmentar clientes en grupos y asignar rutinas en bulk.
  // Disponible solo para superadmin durante el período de testing.
  // Se abre a planes superiores una vez validado.
  gruposClientes:  boolean
}

// ── Defaults base (todo apagado salvo lo absolutamente básico) ──
const BASE: FeatureFlags = {
  misClientes:     false,
  editarCliente:   false,
  rutinas:         false,
  ejercicios:      false,
  sesiones:        false,
  mensajes:        false,
  notificaciones:  false,
  planesDePago:    false,
  miNegocio:       false,
  referidos:       false,
  wods:            false,
  equipoCoaches:   false,
  reportes:        false,
  rutinasGrupales: false,
  gruposClientes:  false,   // solo superadmin por ahora
}

// ── Feature bundles por plan ────────────────────────────────────
export const PLAN_FEATURES: Record<Plan, FeatureFlags> = {
  // Plan gratuito — solo lo esencial para arrancar
  free: {
    ...BASE,
    misClientes:   true,
    rutinas:       true,
    ejercicios:    true,
    sesiones:      true,
  },

  // PF independiente — el plan pago de entrada ($28 USD/mes)
  pro: {
    ...BASE,
    misClientes:   true,
    editarCliente: true,
    rutinas:       true,
    ejercicios:    true,
    sesiones:      true,
    mensajes:      true,
    notificaciones: true,
    planesDePago:  true,
    miNegocio:     true,
    referidos:     true,
    wods:          true,
  },

  // Estudio chico — todo pro + equipo de coaches y reportes
  studio: {
    ...BASE,
    misClientes:    true,
    editarCliente:  true,
    rutinas:        true,
    ejercicios:     true,
    sesiones:       true,
    mensajes:       true,
    notificaciones: true,
    planesDePago:   true,
    miNegocio:      true,
    referidos:      true,
    wods:           true,
    equipoCoaches:  true,
    reportes:       true,
  },

  // Dueño de gimnasio — gestión de equipo + reportes (precio custom)
  gym: {
    ...BASE,
    misClientes:    true,
    editarCliente:  true,
    rutinas:        true,
    ejercicios:     true,
    sesiones:       true,
    mensajes:       true,
    notificaciones: true,
    planesDePago:   true,
    miNegocio:      true,
    wods:           true,
    equipoCoaches:  true,
    reportes:       true,
  },

  // Club deportivo — enfocado en clases grupales (precio custom)
  club: {
    ...BASE,
    misClientes:     true,
    editarCliente:   true,
    rutinas:         true,
    ejercicios:      true,
    sesiones:        true,
    mensajes:        true,
    notificaciones:  true,
    miNegocio:       true,
    reportes:        true,
    rutinasGrupales: true,
    // wods: false          — el club no usa WODs individuales
    // planesDePago: false  — el club factura por su cuenta
    // referidos: false     — no aplica para clubs
  },
}

// Todas las features habilitadas (para is_superadmin)
export const ALL_FEATURES: FeatureFlags = Object.fromEntries(
  Object.keys(BASE).map((k) => [k, true]),
) as FeatureFlags

// ── Features temporalmente OFF a nivel global ───────────────────────────
// Estas features están definidas en los bundles de algunos planes pero
// se fuerzan a false en useFeatures() hasta que el founder las active.
// Útil cuando una feature está en código pero no lista para producción.
//
// El superadmin (is_superadmin = true) NO está afectado por esta lista —
// useFeatures() devuelve ALL_FEATURES antes de aplicar este filtro.
//
// Para habilitar una feature: removerla de este array. Eso es todo.
export const GLOBAL_DISABLED_FEATURES: ReadonlyArray<keyof FeatureFlags> = [
  'mensajes',
  'wods',
  'referidos',
]

// Backwards compat — algunos componentes importan esto directamente.
// Default seguro/mínimo cuando no hay contexto de coach (ej: app del atleta).
export const featureFlags: FeatureFlags = PLAN_FEATURES.free

// ── Metadata de planes (límites, precio, upsell) ────────────────────────────
// maxClients: tope de alumnos. Infinity = sin tope.
// next: a qué plan ofrecer subir cuando se toca el tope (null = es el tope).
export type PlanMeta = {
  label:      string
  priceLabel: string
  maxClients: number
  next:       Plan | null
}

export const PLAN_META: Record<Plan, PlanMeta> = {
  free:   { label: 'Free',   priceLabel: 'Gratis',         maxClients: 5,        next: 'pro' },
  pro:    { label: 'Pro',    priceLabel: '$28 USD/mes',    maxClients: 30,       next: 'studio' },
  studio: { label: 'Studio', priceLabel: 'Precio a medida', maxClients: 60,      next: 'gym' },
  gym:    { label: 'Gym',    priceLabel: 'Precio a medida', maxClients: Infinity, next: null },
  club:   { label: 'Club',   priceLabel: 'Precio a medida', maxClients: Infinity, next: null },
}

/** Tope de alumnos del plan. Infinity si no tiene límite. */
export function maxClientsForPlan(plan: Plan): number {
  return PLAN_META[plan]?.maxClients ?? PLAN_META.free.maxClients
}
