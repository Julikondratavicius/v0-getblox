// ================================================================
// FEATURE FLAGS — Sistema de planes Blox
//
// Jerarquía (cada nivel sobreescribe al anterior):
//   1. PLAN_FEATURES[trainer.plan]   → bundle del plan
//   2. org.features (JSONB)          → overrides de la organización
//   3. trainer.features (JSONB)      → overrides individuales
//   4. GLOBAL_DISABLED_FEATURES      → force-off global (no listas para prod)
//   5. trainer.is_superadmin         → todo true (bypasea todo)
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
  // Notas del cuerpo técnico (panel de club). Salió de testing: prendida en
  // TODOS los planes, free incluido — igual que `cronometro`. Un
  // `{"notas": false}` en `trainers.features` sigue funcionando como
  // interruptor de emergencia por cuenta, sin necesidad de deploy.
  notas:           boolean
  notificaciones:  boolean   // alertas de vencimiento, etc.

  // ── Atención (motor de señales en el panel de club) ───────────
  // Rankea qué atleta hay que mirar primero cruzando estado del plantel,
  // Pulse, disponibilidad declarada y ficha federativa. En testing.
  //
  // Misma mecánica que `notas` y por el mismo motivo: NO va en
  // GLOBAL_DISABLED_FEATURES porque esa lista se aplica DESPUÉS del merge y
  // pisaría el override por cuenta. Queda `false` en BASE y solo la ve quien
  // tenga `{"atencion": true}` en `trainers.features`.
  atencion:        boolean

  // ── Negocio ───────────────────────────────────────────────────
  planesDePago:    boolean   // cobros y seguimiento de pagos
  miNegocio:       boolean   // dashboard de métricas
  referidos:       boolean   // sistema de referidos

  // ── WOD Feed ──────────────────────────────────────────────────
  wods:            boolean   // publicar WODs diarios + leaderboard

  // ── Marcas ────────────────────────────────────────────────────
  // Motor de marcas/tests: registrar resultados del atleta (1RM, Bronco,
  // CMJ, benchmarks…), ver PRs e historial. Catálogo multi-tenant.
  // Solo superadmin durante testing (ver GLOBAL_DISABLED_FEATURES).
  marcas:          boolean
  programas:       boolean   // programas/cohortes por objetivo o evento

  // ── Gym / Club ────────────────────────────────────────────────
  equipoCoaches:   boolean   // gestionar equipo de coaches (gym_owner)
  reportes:        boolean   // reportes y analytics del gym/club
  rutinasGrupales: boolean   // rutinas para grupos/clases (club)

  // ── Grupos de clientes ────────────────────────────────────────
  // Segmentar clientes en grupos y asignar rutinas en bulk.
  // Disponible solo para superadmin durante el período de testing.
  // Se abre a planes superiores una vez validado.
  gruposClientes:  boolean

  // ── Colaboradores de grupo ────────────────────────────────────
  // El PF invita colaboradores (head coach, kine) scopeados a un grupo.
  // Solo superadmin por ahora; más adelante se ata a studio+ (equipoCoaches).
  colaboradores:   boolean

  // ── Rutinas avanzadas (Pro+) ──────────────────────────────────
  // Templates de mesociclo, progresión semanal, periodización y
  // asignaciones programadas con fecha futura.
  plantillas:      boolean

  // ── Beneficios (BLOX Partners, lado atleta) ───────────────────
  // Descuentos de marcas partner en la app del atleta.
  //
  // Elegibilidad decidida: lo ve TODO atleta de Blox, sin importar el plan de
  // su coach — es adquisición ("sumate y tenés esto"), no un perk de plan, y
  // el alcance es lo que hace vendible el acuerdo con las marcas. Por eso,
  // cuando salga del piloto, va a `true` en BASE y no en un plan puntual.
  //
  // Hoy `false`: piloto en la cuenta del founder vía `trainers.features`.
  // NO va en GLOBAL_DISABLED_FEATURES — esa lista se aplica DESPUÉS del merge
  // y pisaría el override por cuenta, que es justo el mecanismo del piloto.
  beneficios:      boolean

  // ── Cronómetro ────────────────────────────────────────────────
  // Cronómetro de entrenamiento en la app del atleta (Tabata, EMOM,
  // AMRAP, For Time…).
  //
  // Prendido en TODOS los planes, free incluido: es adquisición, no
  // monetización — la única parte del producto que tiene valor sin
  // coach (docs/cronometros.md §2).
  //
  // NO está en GLOBAL_DISABLED_FEATURES a propósito: así un
  // `{"cronometro": false}` en `trainers.features` funciona como
  // interruptor de emergencia por cuenta, sin necesidad de deploy.
  cronometro:      boolean
}

// ── Defaults base (todo apagado salvo lo absolutamente básico) ──
const BASE: FeatureFlags = {
  misClientes:     false,
  editarCliente:   false,
  rutinas:         false,
  ejercicios:      false,
  sesiones:        false,
  mensajes:        false,
  notas:           true,    // para todos, free incluido — ver comentario arriba
  notificaciones:  false,
  atencion:        false,   // en testing, solo por cuenta
  planesDePago:    false,
  miNegocio:       false,
  referidos:       false,
  wods:            false,
  marcas:          false,
  programas:       false,
  equipoCoaches:   false,
  reportes:        false,
  rutinasGrupales: false,
  gruposClientes:  false,   // solo superadmin por ahora
  colaboradores:   false,   // solo superadmin por ahora
  plantillas:      false,
  beneficios:      false,   // piloto por cuenta — ver comentario arriba
  cronometro:      true,    // para todos, free incluido — es adquisición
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

  // PF independiente — el plan pago de entrada (Coach, $19 USD/mes)
  pro: {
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
    marcas:         true,
    programas:      true,
    plantillas:     true,
  },

  // Box chico — todo Coach + equipo de coaches y reportes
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
    marcas:         true,
    programas:      true,
    equipoCoaches:  true,
    reportes:       true,
    plantillas:     true,
  },

  // Club / Red — gestión de equipo + reportes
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
    marcas:         true,
    programas:      true,
    equipoCoaches:  true,
    reportes:       true,
    plantillas:     true,
  },

  // Club / Red — enfocado en clases grupales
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
    marcas:          true,
    programas:       true,
    plantillas:      true,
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
  'editarCliente',
  'mensajes',
  'wods',
  'referidos',
  'programas',
  'marcas',   // en testing — solo superadmin; sacar de acá para abrir por plan
]

// Backwards compat — algunos componentes importan esto directamente.
// Default seguro/mínimo cuando no hay contexto de coach (ej: app del atleta).
export const featureFlags: FeatureFlags = PLAN_FEATURES.free

// ── Tipo Organization ──────────────────────────────────────────────────────
export type Organization = {
  id:            string
  name:          string
  slug:          string
  plan:          Plan
  features:      Partial<FeatureFlags>
  isActive:      boolean
  contactEmail:  string | null
  notes:         string | null
  createdAt:     string
}

/**
 * Resuelve el set de features activo dado el contexto completo del coach.
 * Usable tanto en client como en server.
 *
 * Jerarquía:
 *   planBundle + orgFeatures + trainerFeatures → quitar globalDisabled
 *   → si superadmin, devolver ALL_FEATURES directamente
 */
export function resolveFeatures({
  plan,
  orgFeatures = {},
  trainerFeatures = {},
  isSuperadmin = false,
}: {
  plan:            Plan
  orgFeatures?:    Partial<FeatureFlags>
  trainerFeatures?: Partial<FeatureFlags>
  isSuperadmin?:   boolean
}): FeatureFlags {
  if (isSuperadmin) return ALL_FEATURES

  const planBundle = PLAN_FEATURES[plan] ?? PLAN_FEATURES.free
  const merged: FeatureFlags = { ...planBundle, ...orgFeatures, ...trainerFeatures }

  for (const key of GLOBAL_DISABLED_FEATURES) {
    merged[key] = false
  }

  return merged
}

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
  free:   { label: 'Free',       priceLabel: 'Gratis',       maxClients: 5,        next: 'pro' },
  pro:    { label: 'Coach',      priceLabel: '$19 USD/mes',  maxClients: 30,       next: 'studio' },
  studio: { label: 'Box',        priceLabel: '$49 USD/mes',  maxClients: 100,      next: 'gym' },
  gym:    { label: 'Club / Red', priceLabel: '$129 USD/mes', maxClients: Infinity, next: null },
  club:   { label: 'Club / Red', priceLabel: '$129 USD/mes', maxClients: Infinity, next: null },
}

/** Tope de alumnos del plan. Infinity si no tiene límite. */
export function maxClientsForPlan(plan: Plan): number {
  return PLAN_META[plan]?.maxClients ?? PLAN_META.free.maxClients
}

// Planes ordenados de menor a mayor (para lógica de upsell)
export const PLAN_ORDER: Plan[] = ['free', 'pro', 'studio', 'gym', 'club']

/**
 * El plan más barato que incluye una feature. Sirve para el badge de upsell
 * ("desbloqueá esto con Coach") y para saber a qué plan ofrecer subir.
 * Devuelve null si ningún plan la tiene.
 */
export function cheapestPlanWith(feature: keyof FeatureFlags): Plan | null {
  for (const p of PLAN_ORDER) {
    if (PLAN_FEATURES[p][feature]) return p
  }
  return null
}

/**
 * ¿La feature está bloqueada por plan pero igual es ofrecible (upsell)?
 * True cuando: el coach NO la tiene, NO está globalmente apagada, y existe
 * en algún plan superior. Las features globalmente apagadas (no lanzadas)
 * devuelven false → se ocultan por completo.
 */
export function isUpsellableFeature(
  feature: keyof FeatureFlags,
  hasFeature: boolean,
): boolean {
  if (hasFeature) return false
  if (GLOBAL_DISABLED_FEATURES.includes(feature)) return false
  return cheapestPlanWith(feature) !== null
}
