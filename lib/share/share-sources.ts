/**
 * Lectura de los datos mínimos que alimentan el preview de un link compartido.
 *
 * Server-only: lo usan `generateMetadata` y las rutas de imagen OG. Devuelve
 * `null` ante cualquier problema (token inválido, RPC caída, sin env) para que
 * la página caiga al preview genérico en vez de romper el share.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { EventShareInfo, RoutineShareInfo } from './link-preview'

function admin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

/** Datos públicos de una rutina compartida por link (RPC SECURITY DEFINER). */
export async function getRoutineShareInfo(token: string): Promise<RoutineShareInfo | null> {
  const supabase = admin()
  if (!supabase) return null

  try {
    const { data } = await supabase.rpc('get_routine_share_public', { p_token: token })
    const info = data as RoutineShareInfo | null
    return info?.name ? info : null
  } catch {
    return null
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Datos públicos de un evento de club — los mismos que ya expone
 * `/api/club/event-public` para la pantalla previa a identificarse.
 */
export async function getEventShareInfo(eventId: string): Promise<EventShareInfo | null> {
  if (!UUID.test(eventId)) return null

  const supabase = admin()
  if (!supabase) return null

  try {
    const { data: event } = await supabase
      .from('club_events')
      .select('club_id, type, title, starts_at, time_tbd, location, opponent, is_home')
      .eq('id', eventId)
      .maybeSingle()

    if (!event) return null

    let clubName: string | null = null
    if (event.club_id) {
      const { data: club } = await supabase
        .from('clubs')
        .select('name')
        .eq('id', event.club_id as string)
        .maybeSingle()
      clubName = (club?.name as string | undefined) ?? null
    }

    return {
      type: event.type as string | null,
      title: event.title as string | null,
      starts_at: event.starts_at as string | null,
      time_tbd: (event.time_tbd as boolean | null) ?? false,
      location: event.location as string | null,
      opponent: event.opponent as string | null,
      is_home: event.is_home as boolean | null,
      club_name: clubName,
    }
  } catch {
    return null
  }
}
