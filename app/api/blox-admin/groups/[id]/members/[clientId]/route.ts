/**
 * DELETE /api/blox-admin/groups/[id]/members/[clientId]  — quita un cliente del grupo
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; clientId: string }> },
) {
  const { id, clientId } = await params
  const supabase = getAdminClient()
  const trainerId = await getCoachId(supabase, req)
  if (!trainerId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  // Verificar ownership del grupo (evita remover miembros de grupos ajenos)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: groupCheck } = await (supabase as any)
    .from('client_groups')
    .select('id')
    .eq('id', id)
    .eq('trainer_id', trainerId)
    .maybeSingle()

  if (!groupCheck) return NextResponse.json({ error: 'Grupo no encontrado' }, { status: 404 })

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('client_group_members')
      .delete()
      .eq('group_id', id)
      .eq('client_id', clientId)

    if (error) {
      console.error('[group member DELETE]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[group member DELETE] exception', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
