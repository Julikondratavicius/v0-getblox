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
  client_token: string | null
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

  // Construimos el payload solo con campos que seguro existen en la tabla.
  // Evitamos mandar "training_days" (texto) porque la tabla actual solo tiene
  // "training_days_per_week" (int). La función adaptive reintenta si falla.
  const row: Record<string, unknown> = {
    name: input.name.trim(),
    email: input.email.trim(),
    trainer_id: input.trainer_id ?? DEMO_TRAINER_ID,
  }
  // Solo agregar opcionales si tienen valor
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

