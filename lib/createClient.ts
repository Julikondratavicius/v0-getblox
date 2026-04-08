import { DEMO_TRAINER_ID } from '@/lib/blox-admin/demo-trainer'
import { getSupabaseBrowser } from '@/lib/supabaseClient'

export type CreateClientPayload = {
  name: string
  email: string
  training_days: string
  whatsapp: string
  notes: string
}

/**
 * Crea un registro en `public.clients` desde el navegador, sin Auth (trainer_id demo fijo).
 */
export async function createClient(payload: CreateClientPayload) {
  const supabase = getSupabaseBrowser()
  if (!supabase) {
    throw new Error(
      'Supabase no configurado: NEXT_PUBLIC_SUPABASE_URL y clave pública en Vercel / .env.local.',
    )
  }

  const { data, error } = await supabase
    .from('clients')
    .insert([
      {
        name: payload.name.trim(),
        email: payload.email.trim(),
        trainer_id: DEMO_TRAINER_ID,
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
