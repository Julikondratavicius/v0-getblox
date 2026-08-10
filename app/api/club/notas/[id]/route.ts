/**
 * GET /api/club/notas/[id]?cursor=<iso>
 *
 * Una nota con su hilo. Existe como pantalla propia y no como modal porque un
 * hilo puede tener cien respuestas: apilar modales para leerlas es injugable,
 * y además así la nota tiene URL — se puede compartir con el resto del staff.
 *
 * Las respuestas se traen de a páginas, de la más VIEJA a la más nueva: un hilo
 * se lee en orden, y la respuesta más reciente tiene que quedar abajo, al lado
 * del campo para escribir.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getClubAdmin } from '@/lib/club/access'
import { canUseNotas } from '@/lib/club/notas-access'
import { NOTE_COLUMNS, decorateNotes, getNotasUser, schemaHint } from '@/lib/club/notas-server'

export const runtime = 'nodejs'

const REPLY_PAGE = 30

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getNotasUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { id } = await params
    const cursor = req.nextUrl.searchParams.get('cursor')?.trim() || null

    const supabase = getClubAdmin()

    const { data: row, error } = await supabase
      .from('club_notes')
      .select(NOTE_COLUMNS)
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle()

    if (error) throw error
    if (!row) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

    const clubId = (row as { club_id: string }).club_id
    if (!(await canUseNotas(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    // Si abren una respuesta directo por URL, se muestra el hilo entero desde
    // la nota madre: una respuesta suelta, sin lo que la originó, no se
    // entiende.
    const rootId = (row as { parent_id: string | null }).parent_id ?? id

    const [rootRes, repliesRes, countRes] = await Promise.all([
      rootId === id
        ? Promise.resolve({ data: row, error: null })
        : supabase.from('club_notes').select(NOTE_COLUMNS).eq('id', rootId).maybeSingle(),
      (() => {
        let q = supabase
          .from('club_notes')
          .select(NOTE_COLUMNS)
          .eq('parent_id', rootId)
          .is('deleted_at', null)
          .order('created_at', { ascending: true })
          .limit(REPLY_PAGE + 1)
        if (cursor) q = q.gt('created_at', cursor)
        return q
      })(),
      supabase
        .from('club_notes')
        .select('id', { count: 'exact', head: true })
        .eq('parent_id', rootId)
        .is('deleted_at', null),
    ])

    if (!rootRes.data) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })

    const replyRows = (repliesRes.data ?? []) as Record<string, unknown>[]
    const hasMore   = replyRows.length > REPLY_PAGE
    const page      = replyRows.slice(0, REPLY_PAGE)

    const [[note], replies] = await Promise.all([
      decorateNotes(supabase, [rootRes.data as Record<string, unknown>]),
      decorateNotes(supabase, page),
    ])

    return NextResponse.json({
      note,
      replies,
      totalReplies: countRes.count ?? replies.length,
      nextCursor: hasMore ? (page[page.length - 1]?.created_at as string) ?? null : null,
    })
  } catch (error) {
    console.error('[club/notas/[id] GET]', error)
    const hint = schemaHint(error)
    return NextResponse.json({ error: hint ?? 'No pudimos cargar la nota.' }, { status: hint ? 503 : 500 })
  }
}
