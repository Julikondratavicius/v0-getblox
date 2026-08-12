/**
 * GET /api/client/beneficios?token=xxx
 *
 * Los beneficios que este atleta tiene que ver, ya filtrados por estado
 * efectivo (ver `effectiveOfferState` en lib/partners.ts).
 *
 * Dos decisiones que importan:
 *
 * 1. **El código NO viaja acá.** Solo se manda el de los beneficios que el
 *    atleta ya obtuvo. Si mandáramos todos, el botón "Obtener beneficio"
 *    sería decorativo y el conteo de canjes que le reportamos a la marca no
 *    significaría nada. El código se revela en el POST de /claim.
 *
 * 2. **El filtro corre en el servidor, no en el cliente.** Un beneficio
 *    pausado o vencido no tiene que llegar al dispositivo ni escondido.
 *
 * Elegibilidad: todo atleta de Blox, sin importar el plan de su coach. El
 * único gate es el flag `beneficios`, que durante el piloto está prendido por
 * cuenta en `trainers.features`.
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  effectiveOfferState,
  type Partner,
  type PartnerOffer,
} from '@/lib/partners'
import { getPartnersAdmin, PARTNER_COLUMNS, OFFER_COLUMNS } from '@/lib/partners-server'
import { resolveFeatures, type FeatureFlags, type Plan } from '@/lib/config/features.config'

export const runtime = 'nodejs'

/** El atleta + si su coach tiene la feature prendida. */
async function resolveAthlete(supabase: ReturnType<typeof getPartnersAdmin>, token: string) {
  const { data: client } = await supabase
    .from('clients')
    .select('id, trainer_id')
    .eq('client_token', token)
    .maybeSingle()

  if (!client) return null

  const row = client as { id: string; trainer_id: string | null }
  if (!row.trainer_id) return { clientId: row.id, enabled: false }

  const { data: trainer } = await supabase
    .from('trainers')
    .select('plan, features, is_superadmin, org_id')
    .eq('id', row.trainer_id)
    .maybeSingle()

  const t = trainer as {
    plan: string | null
    features: Partial<FeatureFlags> | null
    is_superadmin: boolean | null
    org_id: string | null
  } | null

  let orgFeatures: Partial<FeatureFlags> = {}
  if (t?.org_id) {
    const { data: org } = await supabase
      .from('organizations')
      .select('features')
      .eq('id', t.org_id)
      .eq('is_active', true)
      .maybeSingle()
    orgFeatures = (org as { features?: Partial<FeatureFlags> } | null)?.features ?? {}
  }

  const features = resolveFeatures({
    plan:            (t?.plan ?? 'free') as Plan,
    orgFeatures,
    trainerFeatures: t?.features ?? {},
    isSuperadmin:    t?.is_superadmin ?? false,
  })

  return { clientId: row.id, enabled: features.beneficios }
}

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token')?.trim()
    if (!token) return NextResponse.json({ error: 'Token requerido' }, { status: 400 })

    const supabase = getPartnersAdmin()
    const athlete = await resolveAthlete(supabase, token)
    if (!athlete) return NextResponse.json({ error: 'Token inválido' }, { status: 404 })

    // Feature apagada → lista vacía, no un 403. La pantalla se gatea del lado
    // del cliente con el mismo flag; devolver un error acá solo llenaría la
    // consola de ruido para todos los que todavía no la tienen.
    if (!athlete.enabled) return NextResponse.json({ offers: [], partners: [] })

    const [{ data: offersRaw }, { data: partnersRaw }, { data: claimsRaw }] = await Promise.all([
      supabase.from('partner_offers').select(OFFER_COLUMNS).order('created_at', { ascending: false }),
      supabase.from('partners').select(PARTNER_COLUMNS),
      supabase.from('partner_claims').select('offer_id, revealed_at').eq('client_id', athlete.clientId),
    ])

    const partners = (partnersRaw ?? []) as Partner[]
    const byId = new Map(partners.map((p) => [p.id, p]))
    const claims = new Map(
      ((claimsRaw ?? []) as { offer_id: string; revealed_at: string }[])
        .map((c) => [c.offer_id, c.revealed_at]),
    )

    const now = new Date()
    const visible = ((offersRaw ?? []) as PartnerOffer[])
      .filter((o) => effectiveOfferState(o, byId.get(o.partner_id), now) === 'active')
      .map((o) => {
        const claimedAt = claims.get(o.id) ?? null
        return {
          ...o,
          // El código solo para el que ya lo obtuvo (y así queda legible
          // offline en su dispositivo).
          code: claimedAt ? o.code : null,
          claimed_at: claimedAt,
        }
      })

    // Solo las marcas que quedaron en juego.
    const used = new Set(visible.map((o) => o.partner_id))

    return NextResponse.json({
      offers:   visible,
      partners: partners.filter((p) => used.has(p.id)),
    })
  } catch (err) {
    console.error('[client/beneficios GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
