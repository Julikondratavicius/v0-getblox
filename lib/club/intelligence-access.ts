/**
 * Permiso único del panel de atención.
 *
 * Todas las superficies preguntan acá y solo acá — API, dashboard y lo que
 * venga. Sin esta abstracción, abrir la feature a más gente después significa
 * tocar varios archivos y olvidarse de alguno (ver
 * [[club-permissions-selfheal-trap]]).
 *
 * Son dos condiciones, y hacen falta las dos:
 *
 *   1. La feature prendida en ESA cuenta (`trainers.features.atencion`).
 *   2. Acceso legítimo a ESE club.
 *
 * No se gatea por `is_superadmin`: el founder entra a su club con su cuenta de
 * coach, no con la de superadmin, así que gatear por ahí le esconde justo lo
 * que quiere probar. Alcanza con `{"atencion": true}` en `trainers.features`.
 *
 * Ojo con la diferencia contra el laboratorio: `/api/blox-admin/intelligence`
 * SÍ es superadmin-only y puede mirar cualquier club sin ser miembro. Este
 * endpoint es el del panel y exige las dos condiciones.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { canReadClub } from '@/lib/club/access'

/** ¿Esta cuenta tiene la feature prendida? */
export async function hasAtencionFeature(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('trainers')
    .select('features')
    .eq('id', userId)
    .maybeSingle()

  const features = (data?.features ?? {}) as Record<string, unknown>
  return features.atencion === true
}

/** El permiso completo: feature prendida Y acceso al club. */
export async function canUseAtencion(
  supabase: SupabaseClient,
  userId: string,
  clubId: string,
): Promise<boolean> {
  const [feature, access] = await Promise.all([
    hasAtencionFeature(supabase, userId),
    canReadClub(supabase, userId, clubId),
  ])

  return feature && access
}
