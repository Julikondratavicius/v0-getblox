import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let cached: SupabaseClient | null | undefined

/**
 * Cliente browser (variables NEXT_PUBLIC_*). Devuelve null si faltan env
 * (p. ej. Vercel sin configurar) — no lanzar al importar módulos del admin.
 */
export function getSupabaseBrowser(): SupabaseClient | null {
  if (cached !== undefined) return cached
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  cached = url && key ? createClient(url, key) : null
  return cached
}

export function isSupabaseBrowserConfigured(): boolean {
  return getSupabaseBrowser() !== null
}
