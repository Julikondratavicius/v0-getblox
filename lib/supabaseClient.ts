import { createBrowserSupabase } from '@/lib/supabase/browser'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Cliente browser (variables NEXT_PUBLIC_*). Delega al singleton de browser.ts
 * para garantizar una sola instancia de GoTrueClient por pestaña.
 * Devuelve null si faltan las env vars (p. ej. Vercel sin configurar).
 */
export function getSupabaseBrowser(): SupabaseClient | null {
  try {
    return createBrowserSupabase()
  } catch {
    return null
  }
}

export function isSupabaseBrowserConfigured(): boolean {
  return getSupabaseBrowser() !== null
}
