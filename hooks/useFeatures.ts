'use client'

import * as React from 'react'
import { CoachContext } from '@/components/blox-admin/coach-context'
import { resolveFeatures, featureFlags, type FeatureFlags } from '@/lib/config/features.config'

/**
 * Retorna el set de features activo para el coach autenticado.
 *
 * Jerarquía (cada nivel sobreescribe al anterior):
 *   1. PLAN_FEATURES[plan]      — bundle del plan
 *   2. orgFeatures (JSONB)      — overrides de la organización
 *   3. dbFeatures (JSONB)       — overrides individuales en trainers.features
 *   4. GLOBAL_DISABLED_FEATURES — force-off de features no listas para prod
 *   5. is_superadmin            — todo true (precede a todo lo de arriba)
 *
 * Fuera del contexto admin (ej: componentes de atleta) devuelve
 * el bundle free como fallback seguro.
 */
export function useFeatures(): FeatureFlags {
  const ctx = React.useContext(CoachContext)

  if (!ctx) return featureFlags

  const { plan, is_superadmin, dbFeatures, orgFeatures } = ctx

  return resolveFeatures({
    plan,
    orgFeatures,
    trainerFeatures: dbFeatures,
    isSuperadmin:    is_superadmin,
  })
}
