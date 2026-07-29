/**
 * Acceso de lectura al workspace de un club, para route handlers.
 *
 * Vive acá y no dentro de un route para que los endpoints del club compartan
 * UNA sola definición de "¿este usuario puede ver este club?". El acceso lo da
 * ser superadmin, tener membresía en el workspace, o ser staff de algún squad
 * del club (ver [[club-permissions-selfheal-trap]]: cuando estas reglas se
 * duplican y divergen, aparecen bugs de permisos difíciles de rastrear).
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/** Cliente con service_role — solo para uso server-side. */
export function getClubAdmin(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

/** ¿El usuario puede LEER los datos de este club? */
export async function canReadClub(
  supabase: SupabaseClient,
  userId: string,
  clubId: string,
): Promise<boolean> {
  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', userId)
    .maybeSingle()

  if (trainer?.is_superadmin) return true

  const [{ data: membership }, { data: staff }] = await Promise.all([
    supabase
      .from('workspace_memberships')
      .select('role')
      .eq('user_id', userId)
      .eq('workspace_type', 'club')
      .eq('workspace_id', clubId)
      .maybeSingle(),
    supabase
      .from('squad_staff')
      .select('user_id, squads!inner(club_id)')
      .eq('user_id', userId)
      .eq('squads.club_id', clubId)
      .limit(1)
      .maybeSingle(),
  ])

  return !!membership || !!staff
}

/**
 * SELECT paginado que esquiva el tope de 1000 filas por request de PostgREST.
 * Sin esto, un club con muchas sesiones perdería silenciosamente las filas
 * que exceden la primera página.
 */
export async function selectAllPaged<T>(
  build: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 0; ; page++) {
    const from = page * pageSize
    const { data, error } = await build(from, from + pageSize - 1)
    if (error) throw new Error(error.message)
    const batch = (data ?? []) as T[]
    rows.push(...batch)
    if (batch.length < pageSize) return rows
  }
}
