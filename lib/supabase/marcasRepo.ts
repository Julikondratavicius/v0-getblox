import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Repo del Motor de Marcas. Usar en browser con `createBrowserSupabase()`
 * (respeta RLS: el coach ve/escribe marcas de SUS clientes; superadmin todo).
 *
 * Catálogo = athlete_movements (generalizado con direction + scope).
 * Resultados = test_results (keyed a client_id).
 */

export type MovementRow = {
  id: string
  slug: string
  name: string
  category: string
  measurement: string
  direction: 'lower_better' | 'higher_better' | null
  sport_tags: string[]
  sort_order: number
}

export type TestResultRow = {
  id: string
  client_id: string
  club_id: string | null
  movement_id: string
  value: number
  recorded_at: string
  entered_by: string | null
  entered_by_role: 'coach' | 'athlete' | 'import'
  verification: 'self_reported' | 'coach_verified' | 'official'
  note: string | null
  created_at: string
}

export type InsertResultInput = {
  client_id: string
  movement_id: string
  value: number
  recorded_at: string
  entered_by: string
  note?: string | null
}

/** Catálogo activo de tests/movimientos, ordenado. */
export async function listMovements(supabase: SupabaseClient): Promise<MovementRow[]> {
  const { data, error } = await supabase
    .from('athlete_movements')
    .select('id, slug, name, category, measurement, direction, sport_tags, sort_order')
    .eq('active', true)
    .order('sort_order', { ascending: true })

  if (error) {
    console.error('[marcasRepo:listMovements]', error)
    throw new Error(`listMovements: ${error.message}`)
  }
  return (data ?? []) as MovementRow[]
}

/** Todos los resultados de un movimiento para un set de atletas (grilla del plantel). */
export async function listResultsForMovement(
  supabase: SupabaseClient,
  clientIds: string[],
  movementId: string,
): Promise<TestResultRow[]> {
  if (clientIds.length === 0) return []
  const { data, error } = await supabase
    .from('test_results')
    .select('*')
    .eq('movement_id', movementId)
    .in('client_id', clientIds)
    .order('recorded_at', { ascending: false })

  if (error) {
    console.error('[marcasRepo:listResultsForMovement]', error)
    throw new Error(`listResultsForMovement: ${error.message}`)
  }
  return (data ?? []) as TestResultRow[]
}

/** Historial completo de un atleta (todos los tests). */
export async function listResultsByClient(
  supabase: SupabaseClient,
  clientId: string,
): Promise<TestResultRow[]> {
  const { data, error } = await supabase
    .from('test_results')
    .select('*')
    .eq('client_id', clientId)
    .order('recorded_at', { ascending: false })

  if (error) {
    console.error('[marcasRepo:listResultsByClient]', error)
    throw new Error(`listResultsByClient: ${error.message}`)
  }
  return (data ?? []) as TestResultRow[]
}

/** Carga una marca (coach). verification = coach_verified. */
export async function insertResult(
  supabase: SupabaseClient,
  input: InsertResultInput,
): Promise<TestResultRow> {
  const { data, error } = await supabase
    .from('test_results')
    .insert({
      client_id:       input.client_id,
      movement_id:     input.movement_id,
      value:           input.value,
      recorded_at:     input.recorded_at,
      entered_by:      input.entered_by,
      entered_by_role: 'coach',
      verification:    'coach_verified',
      note:            input.note ?? null,
    })
    .select('*')
    .single()

  if (error) {
    console.error('[marcasRepo:insertResult]', error)
    throw new Error(`insertResult: ${error.message}`)
  }
  return data as TestResultRow
}

/** Borra una marca (coach dueño / superadmin, por RLS). */
export async function deleteResult(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from('test_results').delete().eq('id', id)
  if (error) {
    console.error('[marcasRepo:deleteResult]', error)
    throw new Error(`deleteResult: ${error.message}`)
  }
}
