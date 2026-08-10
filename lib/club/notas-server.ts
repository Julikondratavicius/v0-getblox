/**
 * Piezas server-side compartidas de las Notas.
 *
 * Viven acá y no en el route porque un route de Next solo puede exportar
 * handlers HTTP, y la pantalla de detalle necesita exactamente el mismo armado
 * de nota que el listado. Con dos copias, un campo nuevo aparece en una vista y
 * no en la otra.
 */

import type { NextRequest } from 'next/server'
import { getClubAdmin } from '@/lib/club/access'
import type { ClubNote } from '@/lib/club/notas-types'

/** Lo que trajo la primera migración. Siempre existe. */
export const NOTE_COLUMNS_BASE =
  'id, club_id, body, author_id, created_at, edited_at, client_key, parent_id, club_events(id, title)'

/** Base + lo que agregó la migración del tablero (color y fijado). */
export const NOTE_COLUMNS =
  'id, club_id, body, author_id, created_at, edited_at, client_key, parent_id, color, pinned, pin_until, club_events(id, title)'

/**
 * Traduce un error de schema a algo accionable.
 *
 * Las migraciones de este proyecto se corren a mano, así que "falta una
 * columna" no es un caso raro: es el estado normal justo después de un deploy.
 * Un 500 pelado en ese momento cuesta media hora de debug para algo que se
 * resuelve pegando un SQL.
 */
export function schemaHint(error: unknown): string | null {
  const e = error as { code?: string; message?: string } | null
  const code = e?.code ?? ''
  const msg  = e?.message ?? ''

  // 42P01 = tabla inexistente
  if (code === '42P01' || msg.includes('club_notes" does not exist')) {
    return 'Falta correr la migración 20260807120000_club_notes.sql en Supabase.'
  }
  // 42703 / PGRST204 = columna inexistente
  if (code === '42703' || code === 'PGRST204' || /column .* does not exist/i.test(msg)) {
    return 'Falta correr la migración 20260808120000_club_notes_board.sql en Supabase.'
  }
  return null
}

/** ¿El error es "esa columna no existe"? Sirve para reintentar sin ellas. */
export function isMissingColumn(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null
  return e?.code === '42703' || e?.code === 'PGRST204'
    || /column .* does not exist/i.test(e?.message ?? '')
}

export async function getNotasUser(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const supabase = getClubAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  return error || !user ? null : user
}

/** Autores, roles y jugadores nombrados de un conjunto de notas. */
export async function decorateNotes(
  supabase: ReturnType<typeof getClubAdmin>,
  rows: Record<string, unknown>[],
): Promise<ClubNote[]> {
  if (rows.length === 0) return []

  const noteIds   = rows.map((r) => r.id as string)
  const authorIds = [...new Set(rows.map((r) => r.author_id as string))]
  const clubId    = rows[0]?.club_id as string | undefined

  const [authorsRes, playersRes, staffRes] = await Promise.all([
    supabase.from('trainers').select('id, name, avatar_url').in('id', authorIds),
    supabase
      .from('club_note_players')
      .select('note_id, player_id, players!inner(full_name)')
      .in('note_id', noteIds),
    // En qué carácter escribió cada autor. La misma frase significa cosas
    // distintas si la dice el PF o el kinesiólogo.
    clubId
      ? supabase
          .from('squad_staff')
          .select('user_id, role, squads!inner(club_id)')
          .in('user_id', authorIds)
          .eq('squads.club_id', clubId)
      : Promise.resolve({ data: [], error: null }),
  ])

  const authors = new Map(
    ((authorsRes.data ?? []) as { id: string; name: string | null; avatar_url: string | null }[])
      .map((a) => [a.id, a]),
  )

  const roles = new Map<string, string>()
  for (const row of (staffRes.data ?? []) as { user_id: string; role: string }[]) {
    if (!roles.has(row.user_id)) roles.set(row.user_id, row.role)
  }

  const players = new Map<string, { id: string; name: string }[]>()
  for (const row of (playersRes.data ?? []) as {
    note_id: string; player_id: string; players: { full_name: string } | { full_name: string }[]
  }[]) {
    const player = Array.isArray(row.players) ? row.players[0] : row.players
    const list = players.get(row.note_id) ?? []
    list.push({ id: row.player_id, name: player?.full_name ?? 'Atleta' })
    players.set(row.note_id, list)
  }

  return rows.map((row) => ({
    id:        row.id as string,
    clubId:    row.club_id as string,
    body:      row.body as string,
    createdAt: row.created_at as string,
    editedAt:  (row.edited_at as string | null) ?? null,
    clientKey: row.client_key as string,
    parentId:  (row.parent_id as string | null) ?? null,
    color:     (row.color as string) ?? 'neutral',
    // El vencimiento se resuelve al leer: la nota se despega sola cuando pasa
    // el partido, sin depender de ningún job que la limpie.
    pinned: row.pinned === true
      && (!row.pin_until || new Date(row.pin_until as string).getTime() > Date.now()),
    pinUntil: (row.pin_until as string | null) ?? null,
    author: {
      id:     row.author_id as string,
      name:   authors.get(row.author_id as string)?.name ?? 'Alguien del staff',
      avatar: authors.get(row.author_id as string)?.avatar_url ?? null,
      role:   roles.get(row.author_id as string) ?? null,
    },
    event: row.club_events
      ? {
          id:    (row.club_events as { id: string }).id,
          title: (row.club_events as { title: string }).title,
        }
      : null,
    players: players.get(row.id as string) ?? [],
  }))
}
