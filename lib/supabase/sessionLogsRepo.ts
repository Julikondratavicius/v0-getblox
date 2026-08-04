import type { SupabaseClient } from '@supabase/supabase-js'
import { localDateKey } from '@/lib/timezone'

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type ExerciseCompleted = {
  exercise_name: string
  sets_done: number
  reps_done?: string
  weight_used?: string
}

export type SessionLogRow = {
  id: string
  client_id: string
  routine_id: string | null
  routine_day_id: string | null
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
  comments: string | null
  exercises_completed: ExerciseCompleted[]
  source?: 'routine' | 'calendar'
  event_type?: string | null
  event_title?: string | null
  feeling?: number | null
}

export type InsertSessionInput = {
  client_id: string
  routine_id?: string | null
  routine_day_id?: string | null
  rpe?: number | null
  duration_minutes?: number | null
  comments?: string | null
  exercises_completed?: ExerciseCompleted[]
}

// ─── INSERT ───────────────────────────────────────────────────────────────────

export async function logSession(
  supabase: SupabaseClient,
  input: InsertSessionInput,
): Promise<SessionLogRow> {
  const { data, error } = await supabase
    .from('session_logs')
    .insert({
      client_id: input.client_id,
      routine_id: input.routine_id ?? null,
      routine_day_id: input.routine_day_id ?? null,
      rpe: input.rpe ?? null,
      duration_minutes: input.duration_minutes ?? null,
      comments: input.comments?.trim() || null,
      exercises_completed: input.exercises_completed ?? [],
    })
    .select()
    .single()

  if (error || !data) {
    throw new Error(`[sessionLogsRepo:logSession] ${error?.message ?? 'error desconocido'}`)
  }
  return data as SessionLogRow
}

// ─── READ: sesiones de un cliente ────────────────────────────────────────────

export async function listSessionsByClient(
  supabase: SupabaseClient,
  clientId: string,
  limit = 20,
): Promise<SessionLogRow[]> {
  const { data, error } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', clientId)
    .order('logged_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`[sessionLogsRepo:listByClient] ${error.message}`)
  return (data ?? []) as SessionLogRow[]
}

// ─── READ: última sesión de cada cliente (para el coach) ─────────────────────

export type ClientLastSession = {
  client_id: string
  last_logged_at: string
  last_rpe: number | null
  total_sessions: number
  /** UA (tiempo × RPE, método sRPE) sumada de los últimos 7 días. */
  weekly_ua: number
}

export async function listLastSessionPerClient(
  supabase: SupabaseClient,
  clientIds: string[],
): Promise<ClientLastSession[]> {
  if (clientIds.length === 0) return []

  const { data, error } = await supabase
    .from('session_logs')
    .select('client_id, logged_at, rpe, duration_minutes')
    .in('client_id', clientIds)
    .order('logged_at', { ascending: false })

  if (error) throw new Error(`[sessionLogsRepo:listLastSession] ${error.message}`)

  const recentDateKeys = new Set(
    Array.from({ length: 7 }, (_, offset) => {
      const date = new Date()
      date.setDate(date.getDate() - offset)
      return localDateKey(date)
    }),
  )

  // Agrupar por client_id, tomar el más reciente + sumar UA de los últimos 7 días
  const map = new Map<string, ClientLastSession>()
  for (const row of data as {
    client_id: string
    logged_at: string
    rpe: number | null
    duration_minutes: number | null
  }[]) {
    const existing = map.get(row.client_id)
    const isRecent = recentDateKeys.has(localDateKey(row.logged_at))
    const ua = row.rpe != null && row.duration_minutes != null && row.duration_minutes > 0
      ? row.rpe * row.duration_minutes
      : 0

    if (!existing) {
      map.set(row.client_id, {
        client_id: row.client_id,
        last_logged_at: row.logged_at,
        last_rpe: row.rpe,
        total_sessions: 1,
        weekly_ua: isRecent ? ua : 0,
      })
    } else {
      existing.total_sessions += 1
      if (isRecent) existing.weekly_ua += ua
    }
  }
  return [...map.values()]
}

// ─── READ: pulso de esfuerzo agregado (RPE de todos los atletas) ─────────────
// Alimenta el gráfico "Pulso de tus atletas" del dashboard del coach — el mismo
// que usa el club para su plantel. Devuelve { rpe, logged_at } de todas las
// sesiones con RPE de los atletas indicados en la ventana de tiempo pedida.

export type RpeDataPoint = { rpe: number; logged_at: string }

// ─── READ: comentarios que dejaron los atletas al cerrar la sesión ───────────
// Alimenta el feed "Lo que dicen tus atletas" del dashboard. Solo trae las
// sesiones que efectivamente tienen texto: una sesión sin comentario no es
// noticia. El nombre y el avatar los pone quien llama, que ya tiene los
// clientes cargados — así evitamos un join innecesario.

export type SessionCommentRow = {
  id: string
  client_id: string
  logged_at: string
  rpe: number | null
  duration_minutes: number | null
  comments: string
}

export async function listRecentComments(
  supabase: SupabaseClient,
  clientIds: string[],
  sinceDays = 14,
  limit = 40,
): Promise<SessionCommentRow[]> {
  if (clientIds.length === 0) return []

  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('session_logs')
    .select('id, client_id, logged_at, rpe, duration_minutes, comments')
    .in('client_id', clientIds)
    .not('comments', 'is', null)
    .neq('comments', '')
    .gte('logged_at', since)
    .order('logged_at', { ascending: false })
    .limit(limit)

  if (error) throw new Error(`[sessionLogsRepo:listRecentComments] ${error.message}`)
  return (data ?? []) as SessionCommentRow[]
}

export async function listRpeSessions(
  supabase: SupabaseClient,
  clientIds: string[],
  sinceDays = 365,
): Promise<RpeDataPoint[]> {
  if (clientIds.length === 0) return []

  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString()

  const { data, error } = await supabase
    .from('session_logs')
    .select('rpe, logged_at')
    .in('client_id', clientIds)
    .not('rpe', 'is', null)
    .gte('logged_at', since)
    .order('logged_at', { ascending: true })

  if (error) throw new Error(`[sessionLogsRepo:listRpeSessions] ${error.message}`)
  return (data ?? []) as RpeDataPoint[]
}
