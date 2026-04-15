import { createClient } from '@supabase/supabase-js'

/**
 * Cliente Supabase para uso en el browser (Client Components).
 * Usa la anon key. RLS deshabilitado en el proyecto demo.
 * La sesión de auth se persiste automáticamente en localStorage.
 */
export function createBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
}
