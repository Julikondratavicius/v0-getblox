/**
 * PUT    /api/blox-admin/groups/[id]  — edita nombre/color/descripción
 * DELETE /api/blox-admin/groups/[id]  — elimina el grupo (y sus members en cascada)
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

// ── PUT ────────────────────────────────────────────────────────────────────────

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json() as { name?: string; color?: string; description?: string }
  const patch: Record<string, string | null> = {}
  if (body.name !== undefined)  patch.name        = body.name.trim()
  if (body.color !== undefined) patch.color       = body.color
  if ('description' in body)    patch.description = body.description?.trim() || null

  if (!patch.name) {
    return NextResponse.json({ error: 'El nombre del grupo es obligatorio' }, { status: 400 })
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('client_groups')
      .update(patch)
      .eq('id', id)
      .eq('trainer_id', trainerId)
      .select('id, name, color, description, created_at')
      .maybeSingle()

    if (error) {
      console.error('[groups PUT]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    if (!data) return NextResponse.json({ error: 'Grupo no encontrado' }, { status: 404 })

    return NextResponse.json({ group: data })
  } catch (err) {
    console.error('[groups PUT] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── DELETE ─────────────────────────────────────────────────────────────────────

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('client_groups')
      .delete()
      .eq('id', id)
      .eq('trainer_id', trainerId)

    if (error) {
      console.error('[groups DELETE]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[groups DELETE] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
