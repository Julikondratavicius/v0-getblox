import type { SupabaseClient } from '@supabase/supabase-js'
import { DEMO_TRAINER_ID } from '@/lib/blox-admin/demo-trainer'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'
import { getSupabaseAnon } from '@/lib/supabase-anon'

export type InsertClientInput = {
  name: string
  email: string
  /** Si no se envía, se usa el UUID demo (mismo que el panel sin Auth). */
  trainer_id?: string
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
  created_at: string
}

/**
 * Inserta un cliente en `public.clients`.
 * Usar desde Route Handlers / Server Actions; no importar en el browser si querés ocultar reglas.
 */
export async function insertClientRow(input: InsertClientInput): Promise<ClientRow[]> {
  const supabase = getSupabaseAnon()
  if (!supabase) {
    throw new Error(
      'Supabase no configurado: faltan NEXT_PUBLIC_SUPABASE_URL y clave anon/publishable.',
    )
  }

  const { data, error } = await insertClientAdaptive(supabase, {
    name: input.name.trim(),
    email: input.email.trim(),
    trainer_id: input.trainer_id ?? DEMO_TRAINER_ID,
    training_days:
      input.training_days?.trim() ||
      (input.training_days_per_week != null ? String(input.training_days_per_week) : null),
    training_days_per_week: input.training_days_per_week ?? null,
    whatsapp: input.whatsapp?.trim() ?? '',
    notes: input.notes?.trim() ?? '',
  })

  if (error) {
    console.error('Error creando cliente:', error)
    throw error
  }

  return (data ?? []) as ClientRow[]
}

/**
 * Lista los clientes de un entrenador desde Supabase.
 * Usar en browser con `getSupabaseBrowser()` o en server con cualquier client.
 */
export async function listClientsByTrainer(
  supabase: SupabaseClient,
  trainerId: string = DEMO_TRAINER_ID,
): Promise<ClientRow[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('trainer_id', trainerId)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[clientsRepo:listClientsByTrainer]', error)
    throw new Error(`listClientsByTrainer: ${error.message}`)
  }
  return (data ?? []) as ClientRow[]
}

