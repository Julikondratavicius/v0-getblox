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
import { NOTE_COLOR_KEYS } from '@/lib/club/notas-colors'
import {
  NOTE_COLUMNS, NOTE_COLUMNS_BASE, decorateNotes, getNotasUser,
  isMissingColumn, schemaHint,
} from '@/lib/club/notas-server'

export const runtime = 'nodejs'

const PAGE_SIZE = 30
const MAX_BODY  = 4000

export async function GET(req: NextRequest) {
  try {
    const user = await getNotasUser(req)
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

    let taggedIds: string[] | null = null
    if (playerId) {
      const { data: tagged } = await supabase
        .from('club_note_players')
        .select('note_id')
        .eq('player_id', playerId)

      taggedIds = (tagged ?? []).map((r) => (r as { note_id: string }).note_id)
      if (taggedIds.length === 0) {
        return NextResponse.json({ notes: [], pinned: [], nextCursor: null })
      }
    }

    const listQuery = (columns: string) => {
      let q = supabase
        .from('club_notes')
        .select(columns)
        .eq('club_id', clubId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE + 1)

      if (cursor) q = q.lt('created_at', cursor)
      // Insensible a mayúsculas; a acentos no: `ilike` alcanza para el volumen
      // de hoy y no obliga a instalar `unaccent`. Se revisa si molesta.
      if (query) q = q.ilike('body', `%${query}%`)
      if (taggedIds) q = q.in('id', taggedIds)
      return q
    }

    // Las fijadas van aparte y sin cursor: una nota fijada hace tres semanas
    // tiene que seguir arriba, y con la paginación normal caería fuera de la
    // página y desaparecería justo cuando más importa.
    //
    // Solo en la primera página: al pedir "ver anteriores" ya están arriba.
    const now = new Date().toISOString()
    const pinnedQuery = () => supabase
      .from('club_notes')
      .select(NOTE_COLUMNS)
      .eq('club_id', clubId)
      .eq('pinned', true)
      .is('deleted_at', null)
      .or(`pin_until.is.null,pin_until.gt.${now}`)
      .order('created_at', { ascending: false })
      .limit(20)

    let { data, error } = await listQuery(NOTE_COLUMNS)
    let pinnedRows: Record<string, unknown>[] = []
    let warning: string | null = null

    if (error && isMissingColumn(error)) {
      // La migración del tablero no está corrida. Antes esto era un 500 pelado
      // y las Notas quedaban inusables; ahora se degradan: se ven todas, sin
      // color ni fijado, y se dice qué falta correr.
      warning = schemaHint(error)
      ;({ data, error } = await listQuery(NOTE_COLUMNS_BASE))
    } else if (!cursor) {
      const pinnedRes = await pinnedQuery()
      pinnedRows = (pinnedRes.data ?? []) as Record<string, unknown>[]
    }

    if (error) throw error

    // Doble cast: al reintentar con otro set de columnas, el tipo que infiere
    // supabase-js deja de coincidir con el de la primera consulta.
    const rows    = (data ?? []) as unknown as Record<string, unknown>[]
    const hasMore = rows.length > PAGE_SIZE
    const page    = rows.slice(0, PAGE_SIZE)

    const [notes, pinned] = await Promise.all([
      decorateNotes(supabase, page),
      decorateNotes(supabase, pinnedRows),
    ])

    return NextResponse.json({
      notes,
      pinned,
      warning,
      nextCursor: hasMore ? (page[page.length - 1]?.created_at as string) ?? null : null,
    })
  } catch (error) {
    console.error('[club/notas GET]', error)
    // El mensaje tiene que decir qué hacer, no "algo salió mal".
    const hint = schemaHint(error)
    return NextResponse.json(
      { error: hint ?? 'No pudimos cargar las notas.' },
      { status: hint ? 503 : 500 },
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getNotasUser(req)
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
    const hint = schemaHint(error)
    return NextResponse.json({ error: hint ?? 'No pudimos guardar la nota.' }, { status: hint ? 503 : 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getNotasUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const payload = await req.json().catch(() => ({}))
    const id = String(payload.id ?? '').trim()
    if (!id) return NextResponse.json({ error: 'Faltan datos.' }, { status: 400 })

    const supabase = getClubAdmin()

    const { data: note } = await supabase
      .from('club_notes')
      .select('author_id, club_id')
      .eq('id', id)
      .maybeSingle()

    const row = note as { author_id: string; club_id: string } | null
    if (!row) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    if (!(await canUseNotas(supabase, user.id, row.club_id))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    const patch: Record<string, unknown> = {}

    // El TEXTO es del autor y de nadie más. Un head coach no reescribe la
    // observación de su preparador físico.
    if (payload.body !== undefined) {
      const body = String(payload.body).trim()
      if (!body) return NextResponse.json({ error: 'La nota está vacía.' }, { status: 400 })
      if (body.length > MAX_BODY) {
        return NextResponse.json({ error: 'La nota es demasiado larga.' }, { status: 400 })
      }
      if (row.author_id !== user.id) {
        return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
      }
      patch.body = body
      patch.edited_at = new Date().toISOString()
    }

    // El COLOR y el FIJADO son del tablero, y el tablero es de todos. Es el
    // orden compartido del cuerpo técnico: si solo el autor pudiera fijar,
    // nadie podría subir arriba lo que le importa al equipo hoy.
    if (payload.color !== undefined) {
      if (!NOTE_COLOR_KEYS.includes(payload.color)) {
        return NextResponse.json({ error: 'Color inválido.' }, { status: 400 })
      }
      patch.color = payload.color
    }

    if (payload.pinned !== undefined) {
      patch.pinned = payload.pinned === true
      // Despegar limpia el vencimiento: si no, volver a fijar heredaría en
      // silencio una fecha vieja y la nota se caería sola sin motivo.
      patch.pin_until = payload.pinned === true
        ? (payload.pin_until ? String(payload.pin_until) : null)
        : null
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: 'Nada para cambiar.' }, { status: 400 })
    }

    const { error } = await supabase.from('club_notes').update(patch).eq('id', id)
    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[club/notas PATCH]', error)
    const hint = schemaHint(error)
    return NextResponse.json({ error: hint ?? 'No pudimos editar la nota.' }, { status: hint ? 503 : 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getNotasUser(req)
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
