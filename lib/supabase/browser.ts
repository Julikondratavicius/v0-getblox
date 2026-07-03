import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { crossDomainStorage } from '@/lib/supabase/cross-domain-storage'

/**
 * Cliente Supabase singleton para uso en el browser (Client Components).
 * Se crea UNA SOLA VEZ por pestaña para evitar múltiples instancias de GoTrueClient
 * que pueden generar race conditions en el manejo de tokens.
 *
 * Usa un storage que espeja la sesión en una cookie .getblox.io para compartirla
 * entre subdominios (coach./club./athletes.), sin romper el comportamiento en el
 * mismo subdominio. Ver lib/supabase/cross-domain-storage.
 */
let _singleton: SupabaseClient | undefined

export function createBrowserSupabase(): SupabaseClient {
  if (_singleton) return _singleton
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  _singleton = createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      ...(typeof window !== 'undefined' ? { storage: crossDomainStorage } : {}),
    },
  })
  return _singleton
}
