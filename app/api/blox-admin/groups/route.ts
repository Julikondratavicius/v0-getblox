/**
 * GET  /api/blox-admin/groups  — lista grupos del coach (con member_count)
 * POST /api/blox-admin/groups  — crea un grupo nuevo
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getCoachId(supabase: any, req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null
  return user.id
}

// ── GET ────────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    // Grupos + conteo de miembros con un JOIN agregado
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('client_groups')
      .select(`
        id,
        name,
        color,
        description,
        created_at,
        client_group_members(count)
      `)
      .eq('trainer_id', trainerId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[groups GET]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Normalizar el count que Supabase devuelve como [{ count: "N" }]
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const groups = (data as any[]).map((g) => ({
      id:          g.id as string,
      name:        g.name as string,
      color:       g.color as string,
      description: g.description as string | null,
      created_at:  g.created_at as string,
      member_count: Number(g.client_group_members?.[0]?.count ?? 0),
    }))

    return NextResponse.json({ groups })
  } catch (err) {
    console.error('[groups GET] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── POST ───────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json() as { name?: string; color?: string; description?: string }
  const { name, color, description } = body

  if (!name?.trim()) {
    return NextResponse.json({ error: 'El nombre del grupo es obligatorio' }, { status: 400 })
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('client_groups')
      .insert({
        trainer_id:  trainerId,
        name:        name.trim(),
        color:       color ?? '#2a6b4a',
        description: description?.trim() || null,
      })
      .select('id, name, color, description, created_at')
      .single()

    if (error) {
      console.error('[groups POST]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ group: { ...data, member_count: 0 } }, { status: 201 })
  } catch (err) {
    console.error('[groups POST] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
