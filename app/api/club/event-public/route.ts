/**
 * GET /api/club/event-public?event_id=xxx
 *
 * Info mínima y pública de un evento, para la pantalla de acceso del jugador
 * (/e/[eventId]) ANTES de identificarse. No expone datos sensibles ni la
 * convocatoria; solo lo necesario para mostrar de qué partido se trata.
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

export async function GET(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const eventId = req.nextUrl.searchParams.get('event_id')
    if (!eventId) return NextResponse.json({ error: 'event_id requerido' }, { status: 400 })

    const { data: event } = await supabase
      .from('club_events')
      .select('id, club_id, type, title, starts_at, ends_at, time_tbd, location, opponent, is_home, match_group_id')
      .eq('id', eventId)
      .maybeSingle()

    if (!event) return NextResponse.json({ error: 'Evento no encontrado' }, { status: 404 })

    const { data: club } = await supabase
      .from('clubs').select('name, slug').eq('id', event.club_id as string).maybeSingle()

    return NextResponse.json({
      event: {
        id:          event.id,
        type:        event.type,
        title:       event.title,
        starts_at:   event.starts_at,
        ends_at:     event.ends_at,
        time_tbd:    event.time_tbd ?? false,
        location:    event.location,
        opponent:    event.opponent,
        is_home:     event.is_home,
        // Permite que un link único de la jornada resuelva al partido de la
        // categoría de cada jugador.
        match_group_id: event.match_group_id ?? null,
        club_name:   club?.name ?? null,
        club_slug:   club?.slug ?? null,
      },
    })
  } catch (err) {
    console.error('[club/event-public GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
