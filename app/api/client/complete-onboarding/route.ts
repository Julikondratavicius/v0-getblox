/**
 * POST /api/client/complete-onboarding
 *
 * Onboarding del atleta tras crear su contraseña: completa los datos que el
 * admin no cargó (documento y teléfono). Se autentica por el client_token
 * (el mismo secreto permanente que ya usan /check y /setup-account).
 *
 * El teléfono se guarda en clients.whatsapp. El documento se guarda en el
 * jugador vinculado (players.document_type/number) — si no hay jugador, se omite.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { findDuplicateByDocument } from '@/lib/club/player-dedup'

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

/** Datos personales actuales del atleta (teléfono + documento) para el modal y el perfil. */
export async function GET(request: NextRequest) {
  const supabase = getAdmin()
  if (!supabase) return NextResponse.json({ error: 'Config error' }, { status: 500 })

  const token = new URL(request.url).searchParams.get('token')?.trim()
  if (!token) return NextResponse.json({ error: 'Link inválido' }, { status: 400 })

  const { data: client } = await supabase
    .from('clients')
    .select('id, whatsapp')
    .eq('client_token', token)
    .maybeSingle()

  if (!client) return NextResponse.json({ error: 'Link inválido' }, { status: 404 })

  // El documento vive en el jugador de club (si está vinculado).
  const { data: player } = await supabase
    .from('players')
    .select('document_type, document_number')
    .eq('client_id', client.id)
    .limit(1)
    .maybeSingle()

  const askDocument   = !!player
  const whatsapp      = client.whatsapp?.trim() || null
  const documentType  = player?.document_type?.trim() || null
  const documentNumber = player?.document_number?.trim() || null
  const missingPhone  = !whatsapp
  const missingDoc    = askDocument && !documentNumber

  return NextResponse.json({
    whatsapp,
    ask_document: askDocument,
    document_type: documentType,
    document_number: documentNumber,
    needs_onboarding: missingPhone || missingDoc,
  })
}

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Config error' }, { status: 500 })
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const body = await request.json() as {
    client_token?: string
    document_type?: string | null
    document_number?: string | null
    whatsapp?: string | null
  }

  const clientToken = body.client_token?.trim()
  const whatsapp = body.whatsapp?.trim() || null
  const documentType = body.document_type?.trim() || null
  const documentNumber = body.document_number?.trim() || null

  if (!clientToken) {
    return NextResponse.json({ error: 'Link inválido' }, { status: 400 })
  }
  if (!whatsapp) {
    return NextResponse.json({ error: 'El teléfono es obligatorio.' }, { status: 400 })
  }

  const { data: client } = await supabase
    .from('clients')
    .select('id')
    .eq('client_token', clientToken)
    .maybeSingle()

  if (!client) {
    return NextResponse.json({ error: 'Link inválido' }, { status: 404 })
  }

  // Actualizar teléfono en el perfil del atleta.
  const { error: clientErr } = await supabase
    .from('clients')
    .update({ whatsapp })
    .eq('id', client.id)

  if (clientErr) {
    console.error('[complete-onboarding] update client:', clientErr.message)
    return NextResponse.json({ error: 'No se pudieron guardar tus datos.' }, { status: 500 })
  }

  // Si está vinculado a un jugador, guardar documento y teléfono en el plantel.
  const { data: player } = await supabase
    .from('players')
    .select('id, club_id')
    .eq('client_id', client.id)
    .limit(1)
    .maybeSingle()

  if (player) {
    if (documentNumber) {
      // No pisar el documento de otro jugador del mismo club.
      const dup = await findDuplicateByDocument(supabase, player.club_id, documentType, documentNumber, player.id)
      if (dup) {
        return NextResponse.json(
          { error: 'Ese documento ya figura en otro integrante del plantel. Revisalo con tu club.' },
          { status: 409 },
        )
      }
    }

    const playerPatch: Record<string, unknown> = { whatsapp }
    if (documentNumber) {
      playerPatch.document_type = documentType || 'DNI'
      playerPatch.document_number = documentNumber
      playerPatch.identification_number = `${documentType || 'DNI'} ${documentNumber}`.trim()
    }

    const { error: playerErr } = await supabase.from('players').update(playerPatch).eq('id', player.id)
    if (playerErr) {
      console.error('[complete-onboarding] update player:', playerErr.message)
      return NextResponse.json({ error: 'No se pudieron guardar tus datos.' }, { status: 500 })
    }
  }

  return NextResponse.json({ ok: true })
}
