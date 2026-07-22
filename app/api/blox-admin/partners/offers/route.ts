/**
 * POST /api/blox-admin/partners/offers  → crea un beneficio (solo superadmin)
 *
 * Si viene `partner_id`, lo asocia a ese partner. Si en cambio viene
 * `partner_name` (marca escrita a mano en el combobox), crea el partner inline
 * y le cuelga el beneficio. Service role + verificación de superadmin por token.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { initialsFrom, colorFrom } from '@/lib/partners'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function verifySuperadmin(req: NextRequest) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const supabase = getAdmin()
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null
  const { data: trainer } = await supabase
    .from('trainers').select('is_superadmin').eq('id', user.id).maybeSingle()
  if (!trainer?.is_superadmin) return null
  return user
}

const PARTNER_COLUMNS =
  'id, name, category, website, contact_name, support_email, initials, color, status, created_at'
const OFFER_COLUMNS =
  'id, partner_id, title, discount_percent, description, category, code, terms, audience, status, starts_at, ends_at, created_at'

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

    const supabase = getAdmin()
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
        starts_at:        body.starts_at || null,
        ends_at:          body.ends_at || null,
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
