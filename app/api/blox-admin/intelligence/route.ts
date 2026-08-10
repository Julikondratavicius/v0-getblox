/**
 * GET /api/blox-admin/intelligence?club_id=...
 *
 * Laboratorio de inteligencia para superadmin: permite mirar el snapshot de
 * CUALQUIER club sin ser miembro, que es lo que lo diferencia del endpoint del
 * panel (`/api/club/intelligence`, gateado por feature + membresía).
 *
 * Las queries y las reglas viven en `lib/intelligence/load-club-signals.ts` —
 * compartidas con el panel del club para que no puedan divergir.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ClubNotFoundError, loadClubSignals } from '@/lib/intelligence/load-club-signals'

export const runtime = 'nodejs'

function getAdmin(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function verifySuperadmin(req: NextRequest, supabase: SupabaseClient) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null

  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', user.id)
    .maybeSingle()

  return trainer?.is_superadmin === true ? user : null
}

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const user = await verifySuperadmin(req, supabase)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const clubId = req.nextUrl.searchParams.get('club_id')?.trim()
    if (!clubId) {
      return NextResponse.json({ error: 'Elegí un club para generar el Brief.' }, { status: 400 })
    }

    const snapshot = await loadClubSignals(supabase, clubId, { authorId: user.id })
    return NextResponse.json({ snapshot })
  } catch (error) {
    if (error instanceof ClubNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    console.error('[blox-admin/intelligence GET]', error)
    return NextResponse.json({ error: 'No pudimos generar el Brief del club.' }, { status: 500 })
  }
}
