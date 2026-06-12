/**
 * DELETE /api/blox-admin/groups/[id]/collaborators/[collabId]
 * Revoca (elimina) un colaborador del grupo. Superadmin-only.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; collabId: string }> },
) {
  const { id, collabId } = await params
  const supabase = getAdminClient()

  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  // Superadmin + dueño del grupo
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
  if (!trainer?.is_superadmin) return NextResponse.json({ error: 'No disponible' }, { status: 403 })

  const { data: group } = await supabase
    .from('client_groups').select('id').eq('id', id).eq('trainer_id', user.id).maybeSingle()
  if (!group) return NextResponse.json({ error: 'Grupo no encontrado' }, { status: 404 })

  const { error: delErr } = await supabase
    .from('group_collaborators').delete().eq('id', collabId).eq('group_id', id)
  if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
