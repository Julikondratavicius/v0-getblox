'use client'

import * as React from 'react'
import { CoachContext } from '@/components/blox-admin/coach-context'
import {
  PLAN_FEATURES,
  ALL_FEATURES,
  GLOBAL_DISABLED_FEATURES,
  featureFlags,
  type FeatureFlags,
  type Plan,
} from '@/lib/config/features.config'

/**
 * Retorna el set de features activo para el coach autenticado.
 *
 * Jerarquía (cada nivel sobreescribe al anterior):
 *   1. PLAN_FEATURES[plan]      — bundle del plan
 *   2. dbFeatures (JSONB)       — overrides individuales en trainers.features
 *   3. GLOBAL_DISABLED_FEATURES — force-off de features no listas para prod
 *   4. is_superadmin            — todo true (precede a todo lo de arriba)
 *
 * Fuera del contexto admin (ej: componentes de atleta) devuelve
 * el bundle fundador como fallback seguro.
 */
export function useFeatures(): FeatureFlags {
  const ctx = React.useContext(CoachContext)

  if (!ctx) {
    // Fuera del panel admin — fallback al default global
    return featureFlags
  }

  const { plan, is_superadmin, dbFeatures } = ctx

  // Superadmin: precede a todo. Ve y prueba todo, incluyendo features
  // que todavía no se lanzaron al resto.
  if (is_superadmin) return ALL_FEATURES

  const planBundle = PLAN_FEATURES[plan as Plan] ?? PLAN_FEATURES.fundador
  const merged: FeatureFlags = { ...planBundle, ...dbFeatures }

  // Force-off global de features no listas para producción.
  // Aplicar después de los overrides individuales para que ni el
  // override del coach pueda encender una feature bloqueada globalmente.
  for (const key of GLOBAL_DISABLED_FEATURES) {
    merged[key] = false
  }

  return merged
}
