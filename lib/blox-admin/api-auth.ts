/**
 * Validación de sesión del coach para route handlers del admin.
 *
 * El coach se autentica con Supabase Auth. El cliente debe enviar
 * `Authorization: Bearer <access_token>` para que el endpoint sepa quién es.
 *
 * Reemplaza al esquema legacy de cookie firmada (BLOX_SESSION_COOKIE).
 */

import type { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'

type AuthOk = { ok: true; userId: string; email: string | null }
type AuthErr = { ok: false }

/**
 * Lee el Bearer token del header Authorization y valida la sesión con Supabase.
 * Devuelve el userId si la sesión es válida, o { ok: false } en caso contrario.
 */
export async function requireCoachSession(request: NextRequest): Promise<AuthOk | AuthErr> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) return { ok: false }

  const authHeader = request.headers.get('Authorization')
  const token = authHeader?.replace(/^Bearer\s+/i, '')
  if (!token) return { ok: false }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const supabase: any = createClient(url, serviceRoleKey)
  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data?.user) return { ok: false }

  return { ok: true, userId: data.user.id, email: data.user.email ?? null }
}
