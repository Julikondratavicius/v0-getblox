import type { SupabaseClient, User } from '@supabase/supabase-js'
import { insertClientAdaptive } from '@/lib/supabase/clients-insert-adaptive'

type ClientRow = {
  id: string
  name: string
  email: string | null
  whatsapp: string | null
  training_days_per_week: number | null
  training_days?: string | null
  notes: string | null
  client_token?: string | null
  user_id?: string | null
}

export type PlayerClientLinkInput = {
  trainerId: string
  fullName: string
  email?: string | null
  whatsapp?: string | null
  trainingDaysPerWeek?: number | null
  notes?: string | null
}

export type PlayerClientLink = {
  clientId: string
  clientToken: string | null
  userId: string | null
  reused: boolean
}

function normalizeEmail(email?: string | null): string | null {
  const trimmed = email?.trim().toLowerCase()
  return trimmed || null
}

export async function findAuthUserIdByEmail(
  supabase: SupabaseClient,
  email?: string | null,
): Promise<string | null> {
  const normalized = normalizeEmail(email)
  if (!normalized) return null

  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (error) return null

  return data.users.find((u: User) => u.email?.trim().toLowerCase() === normalized)?.id ?? null
}

const CLIENT_COLS = 'id, name, email, whatsapp, training_days_per_week, training_days, notes, client_token, user_id'

async function findExistingClient(
  supabase: SupabaseClient,
  email: string | null,
  authUserId: string | null,
): Promise<ClientRow | null> {
  // 1. Por cuenta de auth (lo más fuerte). limit(1) por si hay duplicados previos.
  if (authUserId) {
    const { data } = await supabase
      .from('clients')
      .select(CLIENT_COLS)
      .eq('user_id', authUserId)
      .order('created_at', { ascending: true })
      .limit(1)

    const row = (data ?? [])[0]
    if (row) return row as ClientRow
  }

  if (!email) return null

  // 2. Por email CASE-INSENSITIVE. Con .eq() (case-sensitive) un cliente guardado
  //    como "Mateo@..." no matcheaba el lookup normalizado "mateo@..." y se creaba
  //    un duplicado vacío. ilike sin comodines = match exacto insensible a mayúsculas.
  const { data } = await supabase
    .from('clients')
    .select(CLIENT_COLS)
    .ilike('email', email)
    .order('created_at', { ascending: true })
    .limit(10)

  const rows = (data ?? []) as ClientRow[]
  return rows.find((row) => row.user_id === authUserId) ?? rows.find((row) => !!row.user_id) ?? rows[0] ?? null
}

export async function ensurePlayerClientLink(
  supabase: SupabaseClient,
  input: PlayerClientLinkInput,
): Promise<{ data: PlayerClientLink | null; error: { message: string } | null }> {
  const email = normalizeEmail(input.email)
  const authUserId = await findAuthUserIdByEmail(supabase, email)
  const existing = await findExistingClient(supabase, email, authUserId)

  if (existing) {
    const patch: Record<string, unknown> = {}

    if (!existing.whatsapp && input.whatsapp?.trim()) patch.whatsapp = input.whatsapp.trim()
    if (existing.training_days_per_week == null && input.trainingDaysPerWeek != null) {
      patch.training_days_per_week = input.trainingDaysPerWeek
      patch.training_days = String(input.trainingDaysPerWeek)
    }
    if (!existing.notes && input.notes?.trim()) patch.notes = input.notes.trim()
    if (Object.keys(patch).length > 0) {
      await supabase.from('clients').update(patch).eq('id', existing.id)
    }

    let linkedUserId = existing.user_id ?? null
    if (!linkedUserId && authUserId) {
      const { error } = await supabase
        .from('clients')
        .update({ user_id: authUserId })
        .eq('id', existing.id)
        .is('user_id', null)

      if (!error) linkedUserId = authUserId
    }

    return {
      data: {
        clientId: existing.id,
        clientToken: existing.client_token ?? null,
        userId: linkedUserId,
        reused: true,
      },
      error: null,
    }
  }

  // `clients` tiene email/whatsapp/notes como NOT NULL (whatsapp y notes con
  // default ''). Pasar null explícito viola el constraint, así que espejamos el
  // alta del coach: email cae a '' cuando el jugador no tiene mail, y whatsapp/
  // notes se omiten cuando están vacíos para que aplique el default de la DB.
  const insertRow: Record<string, unknown> = {
    name: input.fullName.trim(),
    email: email ?? '',
    trainer_id: input.trainerId,
  }

  if (input.trainingDaysPerWeek != null) {
    insertRow.training_days_per_week = input.trainingDaysPerWeek
    insertRow.training_days = String(input.trainingDaysPerWeek)
  }
  if (input.whatsapp?.trim()) insertRow.whatsapp = input.whatsapp.trim()
  if (input.notes?.trim()) insertRow.notes = input.notes.trim()
  if (authUserId) insertRow.user_id = authUserId

  const { data, error } = await insertClientAdaptive(supabase, insertRow)
  const created = Array.isArray(data) ? data[0] : null

  if (error || !created || typeof created !== 'object' || !('id' in created)) {
    return { data: null, error: { message: error?.message ?? 'No se pudo crear el perfil del alumno.' } }
  }

  const row = created as Partial<ClientRow> & { id: string }
  return {
    data: {
      clientId: row.id,
      clientToken: row.client_token ?? null,
      userId: row.user_id ?? authUserId,
      reused: false,
    },
    error: null,
  }
}
