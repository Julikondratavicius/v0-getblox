/**
 * PATCH /api/club/availability?event_id=xxx&player_id=xxx
 *
 * El jugador declara su disponibilidad (Fase 1 del flujo).
 * Solo puede actualizar: availability_declared, availability_note.
 * No puede tocar call_up_status ni status (esos son del staff).
 *
 * Body: { availability_declared: 'disponible'|'no_disponible'|'duda', availability_note?: string }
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

export async function PATCH(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const token = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const { data: { user }, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const eventId  = req.nextUrl.searchParams.get('event_id')
    const playerId = req.nextUrl.searchParams.get('player_id')
    if (!eventId || !playerId) {
      return NextResponse.json({ error: 'event_id y player_id requeridos' }, { status: 400 })
    }

    // Verificar que el player pertenece al user autenticado
    const { data: player } = await supabase
      .from('players')
      .select('id, user_id, club_id')
      .eq('id', playerId)
      .maybeSingle()

    if (!player) return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 })

    // Superadmin o el propio jugador
    const { data: trainer } = await supabase
      .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()

    if (!trainer?.is_superadmin && player.user_id !== user.id) {
      return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })
    }

    const body = await req.json() as {
      availability_declared: 'disponible' | 'no_disponible' | 'duda'
      availability_note?: string
    }

    const valid = ['disponible', 'no_disponible', 'duda']
    if (!valid.includes(body.availability_declared)) {
      return NextResponse.json({ error: 'availability_declared inválido' }, { status: 400 })
    }

    // Upsert: si no existe la fila la creamos, si existe actualizamos solo los campos de fase 1
    const { data: callUp, error } = await supabase
      .from('event_call_ups')
      .upsert(
        {
          event_id:  eventId,
          player_id: playerId,
          availability_declared:    body.availability_declared,
          availability_declared_at: new Date().toISOString(),
          availability_note:        body.availability_note ?? null,
        },
        { onConflict: 'event_id,player_id', ignoreDuplicates: false },
      )
      .select()
      .single()

    if (error) {
      console.error('[club/availability PATCH]', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true, call_up: callUp })
  } catch (err) {
    console.error('[club/availability PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
