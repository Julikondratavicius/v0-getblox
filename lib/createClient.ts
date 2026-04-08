import { DEMO_TRAINER_ID } from '@/lib/blox-admin/demo-trainer'
import { getSupabaseBrowser } from '@/lib/supabaseClient'

export type CreateClientPayload = {
  name: string
  email: string
  training_days: string
  whatsapp: string
  notes: string
}

/** Mensaje legible para toasts (PostgREST / Supabase). */
export function supabaseErrorMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const o = err as { message?: string; details?: string; hint?: string }
    const parts = [o.message, o.details, o.hint].filter((x): x is string => typeof x === 'string' && x.length > 0)
    if (parts.length) return parts.join(' — ')
  }
  if (err instanceof Error) return err.message
  return 'Error al crear cliente'
}

/**
 * Insert en `public.clients` sin Auth (trainer_id demo).
 * Usa columnas de la migración base: `training_days_per_week` (int), no `training_days`,
 * para que funcione aunque no hayas corrido migraciones extra.
 */
export async function createClient(payload: CreateClientPayload) {
  const supabase = getSupabaseBrowser()
  if (!supabase) {
    throw new Error(
      'Supabase no configurado: NEXT_PUBLIC_SUPABASE_URL y clave pública en Vercel / .env.local.',
    )
  }

  const daysInt = parseInt(payload.training_days, 10)
  const trainingDaysPerWeek = Number.isFinite(daysInt) ? daysInt : null

  const { data, error } = await supabase
    .from('clients')
    .insert([
      {
        name: payload.name.trim(),
        email: payload.email.trim(),
        trainer_id: DEMO_TRAINER_ID,
        training_days_per_week: trainingDaysPerWeek,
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
