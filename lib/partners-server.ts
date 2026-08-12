/**
 * Piezas de servidor compartidas por las rutas de BLOX Partners.
 *
 * Vive separado porque lo consumen cuatro handlers (partners, offers, editar
 * marca y la ruta del atleta) y las columnas TIENEN que ser las mismas en
 * todas: si una devuelve `logo_url` y otra no, la app del atleta muestra el
 * logo en una pantalla y las iniciales en la otra.
 */

import type { NextRequest } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export function getPartnersAdmin(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

/** Superadmin por Bearer token. Mismo patrón que /api/blox-admin/clubs. */
export async function verifySuperadmin(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null

  const supabase = getPartnersAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null

  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
  if (!trainer?.is_superadmin) return null

  return user
}

export const PARTNER_COLUMNS =
  'id, name, category, website, contact_name, support_email, initials, color, logo_url, status, created_at'

export const OFFER_COLUMNS =
  'id, partner_id, title, discount_percent, description, category, code, terms, audience, status, starts_at, ends_at, created_at'
