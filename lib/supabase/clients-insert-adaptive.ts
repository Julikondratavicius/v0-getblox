import type { SupabaseClient } from '@supabase/supabase-js'

/** Columnas del formulario que a veces faltan en DBs viejas; se pueden omitir en un reintento. */
const STRIPPABLE = new Set([
  'notes', 'whatsapp', 'training_days', 'training_days_per_week', 'user_id',
  // Migración 20260718120000; puede no estar aplicada todavía.
  'document_type', 'document_number',
])

function missingColumnName(err: { message?: string } | null): string | null {
  if (!err?.message) return null
  const m = err.message.match(/Could not find the '(\w+)' column/i)
  return m?.[1] ?? null
}

/**
 * Insert en `clients`; si PostgREST dice que falta una columna en el schema cache,
 * reintenta sin esa columna (solo las marcadas en STRIPPABLE).
 */
export async function insertClientAdaptive(
  supabase: SupabaseClient,
  row: Record<string, unknown>,
): Promise<{ data: unknown[] | null; error: { message: string; code?: string } | null }> {
  let current = { ...row }
  for (let i = 0; i < 8; i++) {
    const { data, error } = await supabase.from('clients').insert([current]).select()
    if (!error) return { data: data ?? [], error: null }
    const col = missingColumnName(error)
    if (col && STRIPPABLE.has(col) && col in current) {
      const next = { ...current }
      delete next[col]
      current = next
      continue
    }
    return { data: null, error }
  }
  return { data: null, error: { message: 'insert_client: demasiados reintentos por columnas faltantes' } }
}
