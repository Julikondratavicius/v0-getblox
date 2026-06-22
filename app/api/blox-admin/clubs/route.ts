/**
 * GET  /api/blox-admin/clubs  → lista todos los clubs (solo superadmin)
 * POST /api/blox-admin/clubs  → crea un club nuevo (solo superadmin)
 *
 * Usa service role para bypasear RLS. La verificación de superadmin
 * se hace con el Bearer token del caller, no con el cliente del browser,
 * evitando que una sesión stale del panel de club bloquee la consulta.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function verifySuperadmin(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const supabase = getAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
  if (!trainer?.is_superadmin) return null
  return user
}

export async function GET(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const supabase = getAdmin()
    const { data, error } = await supabase
      .from('clubs')
      .select('id, name, slug, sport, created_at')
      .order('created_at', { ascending: false })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ clubs: data ?? [] })
  } catch (err) {
    console.error('[blox-admin/clubs GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as { name?: string; slug?: string; sport?: string[]; plan?: string }
    if (!body.name?.trim() || !body.slug?.trim()) {
      return NextResponse.json({ error: 'name y slug son requeridos' }, { status: 400 })
    }

    const supabase = getAdmin()
    const { data, error } = await supabase
      .from('clubs')
      .insert({
        name:  body.name.trim(),
        slug:  body.slug.trim().toLowerCase().replace(/\s+/g, ''),
        sport: body.sport ?? [],
        plan:  body.plan ?? 'club_gym',
      })
      .select('id, name, slug, sport, created_at')
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Ya existe un club con ese slug.' }, { status: 409 })
      }
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Garantizar el squad "Plantel Superior" — además del trigger en DB, por si
    // este club se creó antes de que el trigger existiera. Idempotente.
    const { data: existingSquad } = await supabase
      .from('squads')
      .select('id')
      .eq('club_id', data.id)
      .is('parent_squad_id', null)
      .maybeSingle()

    if (!existingSquad) {
      await supabase.from('squads').insert({
        club_id: data.id,
        name:    'Plantel',
        sport:   (body.sport?.[0] ?? 'General'),
      })
    }

    return NextResponse.json({ club: data })
  } catch (err) {
    console.error('[blox-admin/clubs POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
