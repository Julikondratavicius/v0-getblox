import 'server-only'
import type { pushAdmin } from './webpush'

/**
 * Helpers server-side (service role) para el push de marcas del plantel.
 * Resuelven identidad y compañeros por consulta directa a las tablas —el
 * service role bypasea RLS— espejando la lógica de _resolve_player_by_token.
 */

type Admin = ReturnType<typeof pushAdmin>

export type ResolvedPlayer = {
  clientId:  string
  userId:    string | null
  name:      string | null
  token:     string | null
  trainerId: string | null
  playerId:  string
  clubId:    string
}

/** token → jugador de club (o null si el token no mapea a un player). */
export async function resolvePlayerByToken(supabase: Admin, token: string): Promise<ResolvedPlayer | null> {
  const { data: clientRow } = await supabase
    .from('clients')
    .select('id, user_id, name, client_token, trainer_id')
    .eq('client_token', token)
    .maybeSingle()
  const client = clientRow as {
    id: string; user_id: string | null; name: string | null; client_token: string | null; trainer_id: string | null
  } | null
  if (!client) return null

  // player por client_id, o por user_id si ya está vinculado.
  let query = supabase.from('players').select('id, club_id').limit(1)
  query = client.user_id
    ? query.or(`client_id.eq.${client.id},user_id.eq.${client.user_id}`)
    : query.eq('client_id', client.id)
  const { data: playerRow } = await query.maybeSingle()
  const player = playerRow as { id: string; club_id: string } | null
  if (!player) return null

  return {
    clientId:  client.id,
    userId:    client.user_id,
    name:      client.name,
    token:     client.client_token,
    trainerId: client.trainer_id,
    playerId:  player.id,
    clubId:    player.club_id,
  }
}

export type Teammate = { userId: string; token: string | null }

/**
 * Compañeros del club (excluyendo a `excludePlayerId`) que tienen cuenta
 * vinculada — o sea, que pueden recibir push. Devuelve user_id + su token
 * para armar el deep link a SU propia pantalla de marcas.
 */
export async function getClubTeammates(
  supabase: Admin,
  clubId: string,
  excludePlayerId: string,
): Promise<Teammate[]> {
  const { data: players } = await supabase
    .from('players')
    .select('id, client_id, user_id')
    .eq('club_id', clubId)
    .neq('id', excludePlayerId)
  const rows = (players ?? []) as { id: string; client_id: string | null; user_id: string | null }[]
  if (rows.length === 0) return []

  const clientIds = Array.from(new Set(rows.map((r) => r.client_id).filter(Boolean))) as string[]
  const tokenByClient = new Map<string, { userId: string | null; token: string | null }>()
  if (clientIds.length > 0) {
    const { data: clients } = await supabase
      .from('clients')
      .select('id, user_id, client_token')
      .in('id', clientIds)
    for (const c of (clients ?? []) as { id: string; user_id: string | null; client_token: string | null }[]) {
      tokenByClient.set(c.id, { userId: c.user_id, token: c.client_token })
    }
  }

  const seen = new Set<string>()
  const out: Teammate[] = []
  for (const r of rows) {
    const linked = r.client_id ? tokenByClient.get(r.client_id) : undefined
    const userId = r.user_id ?? linked?.userId ?? null
    if (!userId || seen.has(userId)) continue
    seen.add(userId)
    out.push({ userId, token: linked?.token ?? null })
  }
  return out
}
