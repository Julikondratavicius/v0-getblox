// Helpers de Supabase para WODs — solo server components / route handlers
import type { Wod } from '@/types/blox'
import { createServerSupabase } from './server'

export async function listWodsByCoach(coachId: string): Promise<Wod[]> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from('wods')
    .select('*')
    .eq('coach_id', coachId)
    .order('scheduled_date', { ascending: false })

  if (error) throw error
  return (data ?? []) as Wod[]
}

export async function getWodById(id: string): Promise<Wod | null> {
  const supabase = await createServerSupabase()
  const { data, error } = await supabase
    .from('wods')
    .select('*')
    .eq('id', id)
    .single()

  if (error) return null
  return data as Wod
}
