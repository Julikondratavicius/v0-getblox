import { supabase } from '@/lib/supabaseClient'

export type CreateClientPayload = {
  name: string
  email: string
  trainer_id: string
  training_days: string
  whatsapp: string
  notes: string
}

/**
 * Crea un registro en `public.clients` desde el navegador (misma instancia que Auth).
 */
export async function createClient(payload: CreateClientPayload) {
  const { data, error } = await supabase
    .from('clients')
    .insert([
      {
        name: payload.name.trim(),
        email: payload.email.trim(),
        trainer_id: payload.trainer_id,
        training_days: payload.training_days.trim() || null,
        whatsapp: payload.whatsapp.trim(),
        notes: payload.notes.trim(),
      },
    ])
    .select()
    .single()

  if (error) {
    console.error('Error creando cliente:', error)
    throw error
  }

  return data
}
