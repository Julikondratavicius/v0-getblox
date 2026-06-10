/**
 * GET  /api/blox-admin/groups/[id]/members  — lista miembros del grupo
 * POST /api/blox-admin/groups/[id]/members  — agrega un cliente al grupo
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

/**
 * Verifica que el grupo pertenece al coach.
 * Retorna: 'owned' | 'not_found' | 'db_error'
 * Distingue error de DB (tabla no existe) de ownership faltante.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function verifyGroupOwnership(
  supabase: any,
  groupId: string,
  trainerId: string,
): Promise<'owned' | 'not_found' | 'db_error'> {
  const { data, error } = await supabase
    .from('client_groups')
    .select('id')
    .eq('id', groupId)
    .eq('trainer_id', trainerId)
    .maybeSingle()

  if (error) {
    console.error('[verifyGroupOwnership] DB error:', error.message, '| code:', error.code, '| trainerId:', trainerId, '| groupId:', groupId)
    return 'db_error'
  }
  return data ? 'owned' : 'not_found'
}

// ── GET ────────────────────────────────────────────────────────────────────────

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const ownership = await verifyGroupOwnership(supabase, id, trainerId)

  if (ownership === 'db_error') {
    return NextResponse.json(
      { error: 'Error de base de datos. Verificá que la migración client_groups fue aplicada en Supabase.' },
      { status: 500 },
    )
  }
  if (ownership === 'not_found') {
    return NextResponse.json({ error: 'Grupo no encontrado' }, { status: 404 })
  }

  try {
    // Traer miembros con datos del cliente (join manual por service_role)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from('client_group_members')
      .select(`
        added_at,
        clients (
          id,
          name,
          email,
          avatar_url,
          current_routine_name
        )
      `)
      .eq('group_id', id)
      .order('added_at', { ascending: true })

    if (error) {
      console.error('[group members GET]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const members = (data as any[]).map((row) => ({
      client_id:            row.clients.id,
      client_name:          row.clients.name,
      client_email:         row.clients.email ?? null,
      client_avatar_url:    row.clients.avatar_url ?? null,
      client_routine_name:  row.clients.current_routine_name ?? null,
      added_at:             row.added_at,
    }))

    return NextResponse.json({ members })
  } catch (err) {
    console.error('[group members GET] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

// ── POST ───────────────────────────────────────────────────────────────────────

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const ownership = await verifyGroupOwnership(supabase, id, trainerId)

  if (ownership === 'db_error') {
    return NextResponse.json(
      { error: 'Error de base de datos. Verificá que la migración client_groups fue aplicada en Supabase.' },
      { status: 500 },
    )
  }
  if (ownership === 'not_found') {
    return NextResponse.json({ error: 'Grupo no encontrado' }, { status: 404 })
  }

  const body = await req.json() as { client_id?: string }
  if (!body.client_id) {
    return NextResponse.json({ error: 'client_id es obligatorio' }, { status: 400 })
  }

  // Verificar que el cliente pertenece al mismo coach
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: clientCheck } = await (supabase as any)
    .from('clients')
    .select('id')
    .eq('id', body.client_id)
    .eq('trainer_id', trainerId)
    .maybeSingle()

  if (!clientCheck) {
    return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 })
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('client_group_members')
      .insert({ group_id: id, client_id: body.client_id })

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'El cliente ya está en este grupo' }, { status: 409 })
      }
      console.error('[group members POST]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err) {
    console.error('[group members POST] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
