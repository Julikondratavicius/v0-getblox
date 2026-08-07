/**
 * Permiso único de las Notas.
 *
 * Todas las superficies preguntan acá y solo acá — nav, API, lectura. Sin esta
 * abstracción, abrir la feature a más gente después significa tocar ocho
 * archivos y olvidarse de dos (ver [[club-permissions-selfheal-trap]]).
 *
 * Son dos condiciones, y hacen falta las dos:
 *
 *   1. La feature prendida en ESA cuenta (`trainers.features.notas`).
 *   2. Acceso legítimo a ESE club.
 *
 * No se gatea por `is_superadmin`: el founder entra a su club con su cuenta de
 * coach, no con la de superadmin, así que gatear por ahí le esconde justo lo
 * que quiere probar. El mecanismo por cuenta ya existe y no hay que construir
 * nada — alcanza con `{"notas": true}` en `trainers.features`.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { canReadClub } from '@/lib/club/access'

/** ¿Esta cuenta tiene la feature prendida? */
export async function hasNotasFeature(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('trainers')
    .select('features')
    .eq('id', userId)
    .maybeSingle()

  const features = (data?.features ?? {}) as Record<string, unknown>
  return features.notas === true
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
