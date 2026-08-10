/**
 * GET /api/club/intelligence?club_id=...
 *
 * Qué atletas requieren atención en este club, rankeados por el motor de
 * señales. Es el mismo snapshot que ve el laboratorio de superadmin, pero
 * gateado por feature + membresía en vez de por `is_superadmin`.
 *
 * Solo lee: no persiste señales ni modifica planificaciones, estados o
 * disponibilidad.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getClubAdmin, getClubAccess } from '@/lib/club/access'
import { canUseAtencion } from '@/lib/club/intelligence-access'
import { hasNotasFeature } from '@/lib/club/notas-access'
import { ClubNotFoundError, loadClubSignals } from '@/lib/intelligence/load-club-signals'

export const runtime = 'nodejs'

async function getUser(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const supabase = getClubAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  return error || !user ? null : user
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUser(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')?.trim()
    if (!clubId) return NextResponse.json({ error: 'Falta el club.' }, { status: 400 })

    const supabase = getClubAdmin()
    // 404 y no 403: al que no tiene acceso no le confirmamos que esto existe.
    if (!(await canUseAtencion(supabase, user.id, clubId))) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }

    // El contexto que decide QUÉ acciones se ofrecen. Viaja con el snapshot
    // para que el panel no tenga que hacer una segunda vuelta, pero la
    // autorización real se vuelve a resolver en el endpoint de decisión: esto
    // es para pintar, no para permitir.
    const [snapshot, { canEditRoster }, notasEnabled] = await Promise.all([
      loadClubSignals(supabase, clubId, { authorId: user.id }),
      getClubAccess(supabase, user.id, clubId),
      hasNotasFeature(supabase, user.id),
    ])

    return NextResponse.json({ snapshot, context: { canEditRoster, notasEnabled } })
  } catch (error) {
    if (error instanceof ClubNotFoundError) {
      return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
    }
    console.error('[club/intelligence GET]', error)
    return NextResponse.json({ error: 'No pudimos calcular qué requiere atención.' }, { status: 500 })
  }
}
