import type { SupabaseClient } from '@supabase/supabase-js'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'

export type InsertClientInput = {
  name: string
  email: string
  trainer_id: string
  training_days?: string | null
  training_days_per_week?: number | null
  whatsapp?: string
  notes?: string
}

export type ClientRow = {
  id: string
  name: string
  email: string
  trainer_id: string
  training_days: string | null
  training_days_per_week: number | null
  whatsapp: string
  notes: string
  avatar_url: string | null
  current_routine_name: string | null
  client_token: string | null
  created_at: string
  archived_at: string | null
}

/**
 * Lista los clientes de un entrenador desde Supabase.
 * Usar en browser con `createBrowserSupabase()` (respeta RLS).
 */
export async function listClientsByTrainer(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<ClientRow[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('trainer_id', trainerId)
    .is('archived_at', null)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[clientsRepo:listClientsByTrainer]', error)
    throw new Error(`listClientsByTrainer: ${error.message}`)
  }
  return (data ?? []) as ClientRow[]
}

/**
 * Inserta un cliente. Usar solo desde server actions o route handlers con supabase autenticado.
 * @deprecated Preferir insertClientAdaptive directo desde el componente con supabase de useCoach()
 */
export async function insertClientRow(
  supabase: SupabaseClient,
  input: InsertClientInput,
): Promise<ClientRow[]> {
  const row: Record<string, unknown> = {
    name: input.name.trim(),
    email: input.email.trim(),
    trainer_id: input.trainer_id,
  }
  if (input.training_days_per_week != null) {
    row.training_days_per_week = input.training_days_per_week
  } else if (input.training_days?.trim()) {
    const parsed = parseInt(input.training_days.trim(), 10)
    if (!isNaN(parsed)) row.training_days_per_week = parsed
  }
  if (input.whatsapp?.trim()) row.whatsapp = input.whatsapp.trim()
  if (input.notes?.trim()) row.notes = input.notes.trim()

  const { data, error } = await insertClientAdaptive(supabase, row)
  if (error) {
    console.error('Error creando cliente:', error)
    throw error
  }
  return (data ?? []) as ClientRow[]
}
