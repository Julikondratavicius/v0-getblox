/**
 * POST /api/client/beneficios/claim  { token, offer_id }
 *
 * Revela el código de un beneficio y deja registrado que este atleta lo pidió.
 *
 * "Claim" no es una compra: Blox no vende ni cobra nada. Lo único que sabemos
 * de nuestro lado es que el atleta pidió ver el código y cuándo. Ese número es
 * el que le reportamos a la marca y el que justifica renovar el acuerdo.
 *
 * Es idempotente por diseño: el índice único (offer_id, client_id) hace que
 * reintentar sin señal registre UN claim, no cinco. Volver a llamar devuelve
 * el mismo código con el `revealed_at` original — nunca falla por "ya existe".
 */

import { NextRequest, NextResponse } from 'next/server'
import { effectiveOfferState, type Partner, type PartnerOffer } from '@/lib/partners'
import { getPartnersAdmin, PARTNER_COLUMNS, OFFER_COLUMNS } from '@/lib/partners-server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json() as { token?: string; offer_id?: string }
    const token = body.token?.trim()
    const offerId = body.offer_id?.trim()

    if (!token || !offerId) {
      return NextResponse.json({ error: 'token y offer_id requeridos.' }, { status: 400 })
    }

    const supabase = getPartnersAdmin()

    const { data: client } = await supabase
      .from('clients')
      .select('id')
      .eq('client_token', token)
      .maybeSingle()

    if (!client) return NextResponse.json({ error: 'Token inválido' }, { status: 404 })
    const clientId = (client as { id: string }).id

    const { data: offerRaw } = await supabase
      .from('partner_offers')
      .select(OFFER_COLUMNS)
      .eq('id', offerId)
      .maybeSingle()

    if (!offerRaw) return NextResponse.json({ error: 'Beneficio no encontrado' }, { status: 404 })
    const offer = offerRaw as PartnerOffer

    const { data: partnerRaw } = await supabase
      .from('partners')
      .select(PARTNER_COLUMNS)
      .eq('id', offer.partner_id)
      .maybeSingle()

    // Se revalida ACÁ y no se confía en lo que tenía el cliente en pantalla:
    // el beneficio pudo vencer o pausarse mientras el atleta lo miraba.
    const state = effectiveOfferState(offer, partnerRaw as Partner | null)
    if (state !== 'active') {
      const message = state === 'expired'
        ? 'Este beneficio ya terminó.'
        : 'Este beneficio no está disponible en este momento.'
      return NextResponse.json({ error: message, state }, { status: 409 })
    }

    // Upsert sobre el índice único: si ya lo había obtenido, no duplica y
    // conserva el revealed_at original.
    const { error: claimErr } = await supabase
      .from('partner_claims')
      .upsert(
        { offer_id: offerId, client_id: clientId },
        { onConflict: 'offer_id,client_id', ignoreDuplicates: true },
      )

    if (claimErr) {
      console.error('[client/beneficios/claim] upsert', claimErr.message)
      return NextResponse.json({ error: 'No pudimos registrar el canje.' }, { status: 500 })
    }

    const { data: claim } = await supabase
      .from('partner_claims')
      .select('revealed_at')
      .eq('offer_id', offerId)
      .eq('client_id', clientId)
      .maybeSingle()

    return NextResponse.json({
      code: offer.code,
      claimed_at: (claim as { revealed_at: string } | null)?.revealed_at ?? new Date().toISOString(),
    })
  } catch (err) {
    console.error('[client/beneficios/claim POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
