/**
 * POST  /api/blox-admin/partners/offers  → crea un beneficio (solo superadmin)
 * PATCH /api/blox-admin/partners/offers  → edita/pausa/activa un beneficio
 *
 * Si viene `partner_id`, lo asocia a ese partner. Si en cambio viene
 * `partner_name` (marca escrita a mano en el combobox), crea el partner inline
 * y le cuelga el beneficio. Service role + verificación de superadmin por token.
 */

import { NextRequest, NextResponse } from 'next/server'
import { initialsFrom, colorFrom, startOfDayAR, endOfDayAR } from '@/lib/partners'
import {
  getPartnersAdmin,
  verifySuperadmin,
  PARTNER_COLUMNS,
  OFFER_COLUMNS,
} from '@/lib/partners-server'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Normaliza las fechas de vigencia a hora argentina.
 *
 * El form manda "2026-09-30" desde un <input type="date">. Interpretarlo como
 * UTC (que es lo que hace `new Date`) le come casi un día: en Argentina
 * (UTC-3) esa medianoche es las 21:00 del 29. Un beneficio "hasta el 30" se
 * cortaba el 29 a la noche.
 *
 * Se normaliza acá y no en el cliente para que valga para cualquier caller.
 */
function normalizeDate(value: string | null | undefined, edge: 'start' | 'end'): string | null {
  if (!value) return null
  if (!DATE_ONLY.test(value)) return value  // ya vino ISO completo
  return edge === 'start' ? startOfDayAR(value) : endOfDayAR(value)
}

export async function POST(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      partner_id?: string
      partner_name?: string
      title?: string
      discount_percent?: number | null
      description?: string
      category?: string
      code?: string
      terms?: string
      status?: string
      starts_at?: string | null
      ends_at?: string | null
    }

    if (!body.title?.trim()) {
      return NextResponse.json({ error: 'El beneficio necesita un título.' }, { status: 400 })
    }
    if (!body.partner_id && !body.partner_name?.trim()) {
      return NextResponse.json({ error: 'Elegí o escribí una marca partner.' }, { status: 400 })
    }

    const supabase = getPartnersAdmin()
    let partner: Record<string, unknown> | null = null
    let partnerId = body.partner_id ?? null

    // Marca nueva escrita a mano → crear partner inline.
    if (!partnerId && body.partner_name?.trim()) {
      const name = body.partner_name.trim()
      const { data: created, error: pErr } = await supabase
        .from('partners')
        .insert({
          name,
          category: body.category?.trim() || null,
          initials: initialsFrom(name),
          color:    colorFrom(name),
        })
        .select(PARTNER_COLUMNS)
        .single()

      if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 })
      partner = created
      partnerId = created.id as string
    }

    const status = body.status ?? 'draft'
    const { data: offer, error: oErr } = await supabase
      .from('partner_offers')
      .insert({
        partner_id:       partnerId,
        title:            body.title.trim(),
        discount_percent: typeof body.discount_percent === 'number' ? body.discount_percent : null,
        description:      body.description?.trim() || null,
        category:         body.category?.trim() || null,
        code:             body.code?.trim() || null,
        terms:            body.terms?.trim() || null,
        audience:         'all_athletes',
        status,
        starts_at:        normalizeDate(body.starts_at, 'start'),
        ends_at:          normalizeDate(body.ends_at, 'end'),
      })
      .select(OFFER_COLUMNS)
      .single()

    if (oErr) return NextResponse.json({ error: oErr.message }, { status: 500 })

    return NextResponse.json({ offer, partner })
  } catch (err) {
    console.error('[blox-admin/partners/offers POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      id?: string
      status?: string
      title?: string
      discount_percent?: number | null
      description?: string | null
      category?: string | null
      code?: string | null
      terms?: string | null
      starts_at?: string | null
      ends_at?: string | null
    }

    if (!body.id) return NextResponse.json({ error: 'id requerido.' }, { status: 400 })

    // Solo lo que vino: un PATCH de `status` no puede borrar el código ni los
    // términos por mandar undefined.
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (body.status !== undefined) {
      const allowed = ['draft', 'active', 'paused', 'scheduled']
      if (!allowed.includes(body.status)) {
        return NextResponse.json({ error: `status debe ser uno de: ${allowed.join(', ')}.` }, { status: 400 })
      }
      patch.status = body.status
    }
    if (body.title !== undefined) {
      if (!body.title.trim()) {
        return NextResponse.json({ error: 'El título no puede quedar vacío.' }, { status: 400 })
      }
      patch.title = body.title.trim()
    }
    if (body.discount_percent !== undefined) {
      patch.discount_percent = typeof body.discount_percent === 'number' ? body.discount_percent : null
    }
    if (body.description !== undefined) patch.description = body.description?.trim() || null
    if (body.category    !== undefined) patch.category    = body.category?.trim()    || null
    if (body.code        !== undefined) patch.code        = body.code?.trim()        || null
    if (body.terms       !== undefined) patch.terms       = body.terms?.trim()       || null
    if (body.starts_at   !== undefined) patch.starts_at   = normalizeDate(body.starts_at, 'start')
    if (body.ends_at     !== undefined) patch.ends_at     = normalizeDate(body.ends_at, 'end')

    const supabase = getPartnersAdmin()
    const { data, error } = await supabase
      .from('partner_offers')
      .update(patch)
      .eq('id', body.id)
      .select(OFFER_COLUMNS)
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ offer: data })
  } catch (err) {
    console.error('[blox-admin/partners/offers PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
