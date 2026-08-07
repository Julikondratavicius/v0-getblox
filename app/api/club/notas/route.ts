/**
 * Notas del cuerpo técnico — hilo de un club.
 *
 *   GET    ?club_id=&cursor=&player_id=&q=   listar
 *   POST                                      crear (idempotente)
 *   PATCH                                     editar (solo autor)
 *   DELETE ?id=                               borrar (solo autor, soft)
 *
 * El atleta no toca esto nunca: no hay ninguna ruta de `/c/[token]` que lea
 * estas tablas, y no la va a haber.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getClubAdmin } from '@/lib/club/access'
import { canUseNotas } from '@/lib/club/notas-access'
import type { ClubNote } from '@/lib/club/notas-types'

export const runtime = 'nodejs'

const PAGE_SIZE = 30
const MAX_BODY  = 4000

async function getUser(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const supabase = getClubAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  return error || !user ? null : user
}

/** Autores + jugadores nombrados de un conjunto de notas, en dos consultas. */
async function decorate(
  supabase: ReturnType<typeof getClubAdmin>,
  rows: Record<string, unknown>[],
): Promise<ClubNote[]> {
  if (rows.length === 0) return []

  const noteIds   = rows.map((r) => r.id as string)
  const authorIds = [...new Set(rows.map((r) => r.author_id as string))]

  const [authorsRes, playersRes] = await Promise.all([
    supabase.from('trainers').select('id, name, avatar_url').in('id', authorIds),
    supabase
      .from('club_note_players')
      .select('note_id, player_id, players!inner(full_name)')
      .in('note_id', noteIds),
  ])

  const authors = new Map(
    ((authorsRes.data ?? []) as { id: string; name: string | null; avatar_url: string | null }[])
      .map((a) => [a.id, a]),
  )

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
    id:         row.id as string,
    body:       row.body as string,
    createdAt:  row.created_at as string,
    editedAt:   (row.edited_at as string | null) ?? null,
    clientKey:  row.client_key as string,
    parentId:   (row.parent_id as string | null) ?? null,
    author: {
      id:     row.author_id as string,
      name:   authors.get(row.author_id as string)?.name ?? 'Alguien del staff',
      avatar: authors.get(row.author_id as string)?.avatar_url ?? null,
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

export async function GET(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId   = req.nextUrl.searchParams.get('club_id')?.trim()
    const cursor   = req.nextUrl.searchParams.get('cursor')?.trim() || null
    const playerId = req.nextUrl.searchParams.get('player_id')?.trim() || null
    const query    = req.nextUrl.searchParams.get('q')?.trim() || null
    if (!clubId) return NextResponse.json({ error: 'Falta el club.' }, { status: 400 })

    const supabase = getClubAdmin()
    // 404 y no 403: al que no tiene acceso no le confirmamos que esto existe.
    if (!(await canUseNotas(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    let q = supabase
      .from('club_notes')
      .select('id, body, author_id, created_at, edited_at, client_key, parent_id, club_events(id, title)')
      .eq('club_id', clubId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE + 1)

    if (cursor) q = q.lt('created_at', cursor)
    // Insensible a mayúsculas y a acentos no: `ilike` alcanza para el volumen
    // de hoy y no obliga a instalar `unaccent`. Se revisa si molesta.
    if (query) q = q.ilike('body', `%${query}%`)

    if (playerId) {
      const { data: tagged } = await supabase
        .from('club_note_players')
        .select('note_id')
        .eq('player_id', playerId)

      const ids = (tagged ?? []).map((r) => (r as { note_id: string }).note_id)
      if (ids.length === 0) return NextResponse.json({ notes: [], nextCursor: null })
      q = q.in('id', ids)
    }

    const { data, error } = await q
    if (error) throw error

    const rows    = (data ?? []) as Record<string, unknown>[]
    const hasMore = rows.length > PAGE_SIZE
    const page    = rows.slice(0, PAGE_SIZE)

    return NextResponse.json({
      notes: await decorate(supabase, page),
      nextCursor: hasMore ? (page[page.length - 1]?.created_at as string) ?? null : null,
    })
  } catch (error) {
    console.error('[club/notas GET]', error)
    return NextResponse.json({ error: 'No pudimos cargar las notas.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const payload = await req.json().catch(() => ({}))
    const clubId    = String(payload.club_id ?? '').trim()
    const body      = String(payload.body ?? '').trim()
    const clientKey = String(payload.client_key ?? '').trim()
    const eventId   = payload.event_id ? String(payload.event_id) : null
    const parentId  = payload.parent_id ? String(payload.parent_id) : null
    const playerIds: string[] = Array.isArray(payload.player_ids) ? payload.player_ids : []

    if (!clubId || !clientKey) {
      return NextResponse.json({ error: 'Faltan datos de la nota.' }, { status: 400 })
    }
    if (!body) return NextResponse.json({ error: 'La nota está vacía.' }, { status: 400 })
    if (body.length > MAX_BODY) {
      return NextResponse.json({ error: 'La nota es demasiado larga.' }, { status: 400 })
    }

    const supabase = getClubAdmin()
    if (!(await canUseNotas(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    // Idempotencia: el celular manda el mismo client_key en cada reintento.
    // Sin esto, mandar cinco veces desde una zona sin señal crea cinco notas.
    const { data: existing } = await supabase
      .from('club_notes')
      .select('id')
      .eq('club_id', clubId)
      .eq('client_key', clientKey)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ id: (existing as { id: string }).id, duplicate: true })
    }

    // Un solo nivel de respuesta: si contestan una respuesta, la nota nueva
    // cuelga del padre original. La UI no lo ofrece, pero la API no puede
    // confiar en la UI.
    let resolvedParent = parentId
    if (parentId) {
      const { data: parent } = await supabase
        .from('club_notes')
        .select('id, parent_id, club_id')
        .eq('id', parentId)
        .maybeSingle()

      const row = parent as { id: string; parent_id: string | null; club_id: string } | null
      resolvedParent = row && row.club_id === clubId ? (row.parent_id ?? row.id) : null
    }

    const { data: created, error } = await supabase
      .from('club_notes')
      .insert({
        club_id:    clubId,
        author_id:  user.id,
        body,
        event_id:   eventId,
        parent_id:  resolvedParent,
        client_key: clientKey,
      })
      .select('id')
      .single()

    if (error) throw error
    const noteId = (created as { id: string }).id

    if (playerIds.length > 0) {
      // Solo jugadores de ESTE club: el cliente manda ids y no se le cree.
      const { data: valid } = await supabase
        .from('players')
        .select('id')
        .eq('club_id', clubId)
        .in('id', playerIds)

      const rows = ((valid ?? []) as { id: string }[]).map((p) => ({
        note_id: noteId, player_id: p.id,
      }))
      if (rows.length > 0) await supabase.from('club_note_players').insert(rows)
    }

    return NextResponse.json({ id: noteId })
  } catch (error) {
    console.error('[club/notas POST]', error)
    return NextResponse.json({ error: 'No pudimos guardar la nota.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const payload = await req.json().catch(() => ({}))
    const id   = String(payload.id ?? '').trim()
    const body = String(payload.body ?? '').trim()
    if (!id || !body) return NextResponse.json({ error: 'Faltan datos.' }, { status: 400 })
    if (body.length > MAX_BODY) {
      return NextResponse.json({ error: 'La nota es demasiado larga.' }, { status: 400 })
    }

    const supabase = getClubAdmin()

    // Solo el autor. Un head coach no reescribe la observación de su PF.
    const { data: note } = await supabase
      .from('club_notes')
      .select('author_id, club_id')
      .eq('id', id)
      .maybeSingle()

    const row = note as { author_id: string; club_id: string } | null
    if (!row || row.author_id !== user.id) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }
    if (!(await canUseNotas(supabase, user.id, row.club_id))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    const { error } = await supabase
      .from('club_notes')
      .update({ body, edited_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[club/notas PATCH]', error)
    return NextResponse.json({ error: 'No pudimos editar la nota.' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const id = req.nextUrl.searchParams.get('id')?.trim()
    if (!id) return NextResponse.json({ error: 'Falta la nota.' }, { status: 400 })

    const supabase = getClubAdmin()
    const { data: note } = await supabase
      .from('club_notes')
      .select('author_id, club_id')
      .eq('id', id)
      .maybeSingle()

    const row = note as { author_id: string; club_id: string } | null
    if (!row || row.author_id !== user.id) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }
    if (!(await canUseNotas(supabase, user.id, row.club_id))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    // Soft delete: una nota puede ser el registro de seguimiento de una lesión.
    const { error } = await supabase
      .from('club_notes')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', id)

    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[club/notas DELETE]', error)
    return NextResponse.json({ error: 'No pudimos borrar la nota.' }, { status: 500 })
  }
}
