/**
 * Permiso único de las Notas.
 *
 * Todas las superficies preguntan acá y solo acá — nav, API, lectura. Sin esta
 * abstracción, abrir la feature a más gente después significa tocar ocho
 * archivos y olvidarse de dos (ver [[club-permissions-selfheal-trap]]).
 *
 * Notas ya no es una feature en testing: está prendida en TODOS los planes
 * (`BASE.notas = true` en features.config.ts), así que esto ya no es un
 * gateo real — es solo el interruptor de emergencia por cuenta
 * (`{"notas": false}` en `trainers.features`) resuelto por el mismo camino
 * que cualquier otra feature. Son dos condiciones, y hacen falta las dos:
 *
 *   1. La feature no está apagada a mano en ESA cuenta.
 *   2. Acceso legítimo a ESE club.
 *
 * No se gatea por `is_superadmin`: el founder entra a su club con su cuenta de
 * coach, no con la de superadmin, así que gatear por ahí le esconde justo lo
 * que quiere probar.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { canReadClub } from '@/lib/club/access'
import { resolveFeatures, type FeatureFlags } from '@/lib/config/features.config'

/** ¿Esta cuenta tiene la feature prendida? (default: sí, para todos). */
export async function hasNotasFeature(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('trainers')
    .select('features, is_superadmin, org_id')
    .eq('id', userId)
    .maybeSingle()

  const row = data as {
    features: Partial<FeatureFlags> | null
    is_superadmin: boolean | null
    org_id: string | null
  } | null

  let orgFeatures: Partial<FeatureFlags> = {}
  if (row?.org_id) {
    const { data: org } = await supabase
      .from('organizations')
      .select('features')
      .eq('id', row.org_id)
      .eq('is_active', true)
      .maybeSingle()
    orgFeatures = (org as { features?: Partial<FeatureFlags> } | null)?.features ?? {}
  }

  // El plan del panel de club es siempre 'club' — el mismo hardcode que usa
  // el layout del lado del cliente (acá manda el plan del workspace, no el
  // plan personal del coach que entró).
  return resolveFeatures({
    plan: 'club',
    orgFeatures,
    trainerFeatures: row?.features ?? {},
    isSuperadmin: row?.is_superadmin ?? false,
  }).notas
}

/** El permiso completo: feature prendida Y acceso al club. */
export async function canUseNotas(
  supabase: SupabaseClient,
  userId: string,
  clubId: string,
): Promise<boolean> {
  const [feature, access] = await Promise.all([
    hasNotasFeature(supabase, userId),
    canReadClub(supabase, userId, clubId),
  ])

  return feature && access
}
