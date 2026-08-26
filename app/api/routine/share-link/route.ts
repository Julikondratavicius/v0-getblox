/**
 * Link compartible de una rutina (lado coach).
 *
 * POST  { routine_id }            → asegura un share_token y lo devuelve.
 * PATCH { routine_id, enabled }   → prende/apaga el link (revocar sin borrar).
 *
 * Auth: Bearer del coach (Supabase Auth). Las rutinas personales solo las
 * comparte su dueño (trainer_id) o un superadmin. Las rutinas de club también
 * las puede compartir el staff habilitado para gestionar la biblioteca.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { shareVersion } from '@/lib/client-app-origin'

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

function getAuthenticatedClient(token: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}

async function authorize(req: NextRequest, routineId: string) {
  const supabase = getAdmin()
  if (!supabase) return { error: NextResponse.json({ error: 'Config error' }, { status: 500 }) }

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }
  const { data: { user } } = await supabase.auth.getUser(token)
  if (!user) return { error: NextResponse.json({ error: 'No autorizado' }, { status: 401 }) }

  const { data: routine } = await supabase
    .from('routines')
    .select('id, trainer_id, club_id, share_token, share_enabled, status, updated_at')
    .eq('id', routineId)
    .maybeSingle()
  if (!routine) return { error: NextResponse.json({ error: 'Rutina no encontrada' }, { status: 404 }) }

  let canShare = routine.trainer_id === user.id
  if (!canShare) {
    const { data: t } = await supabase.from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
    canShare = !!(t as { is_superadmin?: boolean } | null)?.is_superadmin
  }

  if (!canShare && routine.club_id) {
    const authenticatedClient = getAuthenticatedClient(token)
    if (!authenticatedClient) {
      return { error: NextResponse.json({ error: 'Config error' }, { status: 500 }) }
    }

    const { data: canManage, error: accessError } = await authenticatedClient
      .rpc('can_manage_club_routines', { p_club_id: routine.club_id })

    if (accessError) {
      return { error: NextResponse.json({ error: 'No se pudo validar el acceso al club' }, { status: 500 }) }
    }
    canShare = canManage === true
  }

  if (!canShare) return { error: NextResponse.json({ error: 'No podés compartir esta rutina' }, { status: 403 }) }

  return {
    supabase,
    routine: routine as {
      id: string
      club_id: string | null
      share_token: string | null
      share_enabled: boolean | null
      status: string
      updated_at: string | null
    },
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null) as { routine_id?: string } | null
  const routineId = body?.routine_id
  if (!routineId) return NextResponse.json({ error: 'routine_id requerido' }, { status: 400 })

  const auth = await authorize(req, routineId)
  if ('error' in auth) return auth.error
  const { supabase, routine } = auth

  if (routine.share_token) {
    return NextResponse.json({
      share_token: routine.share_token,
      share_enabled: routine.share_enabled ?? true,
      version: shareVersion(routine.updated_at),
    })
  }

  const shareToken = crypto.randomUUID().replace(/-/g, '')
  const { data, error } = await supabase
    .from('routines')
    .update({ share_token: shareToken, share_enabled: true })
    .eq('id', routineId)
    .select('share_token, share_enabled, updated_at')
    .single()

  if (error || !data) return NextResponse.json({ error: 'No se pudo generar el link' }, { status: 500 })
  return NextResponse.json({
    share_token: data.share_token,
    share_enabled: data.share_enabled ?? true,
    version: shareVersion(data.updated_at as string | null),
  })
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null) as { routine_id?: string; enabled?: boolean } | null
  const routineId = body?.routine_id
  if (!routineId || typeof body?.enabled !== 'boolean') {
    return NextResponse.json({ error: 'routine_id y enabled requeridos' }, { status: 400 })
  }

  const auth = await authorize(req, routineId)
  if ('error' in auth) return auth.error
  const { supabase } = auth

  const { data, error } = await supabase
    .from('routines')
    .update({ share_enabled: body.enabled })
    .eq('id', routineId)
    .select('share_token, share_enabled, updated_at')
    .single()

  if (error || !data) return NextResponse.json({ error: 'No se pudo actualizar el link' }, { status: 500 })
  return NextResponse.json({
    share_token: data.share_token,
    share_enabled: data.share_enabled ?? true,
    version: shareVersion(data.updated_at as string | null),
  })
}
