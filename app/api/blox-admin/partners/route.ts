/**
 * GET  /api/blox-admin/partners  → lista partners + beneficios (solo superadmin)
 * POST /api/blox-admin/partners  → crea un partner nuevo (solo superadmin)
 *
 * Usa service role para bypasear RLS. La verificación de superadmin se hace con
 * el Bearer token del caller (patrón de /api/blox-admin/clubs).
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

export async function GET(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const supabase = getAdmin()

    const [{ data: partners, error: pErr }, { data: offers, error: oErr }] = await Promise.all([
      supabase.from('partners').select(PARTNER_COLUMNS).order('created_at', { ascending: false }),
      supabase.from('partner_offers').select(OFFER_COLUMNS).order('created_at', { ascending: false }),
    ])

    if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 })
    if (oErr) return NextResponse.json({ error: oErr.message }, { status: 500 })

    return NextResponse.json({ partners: partners ?? [], offers: offers ?? [] })
  } catch (err) {
    console.error('[blox-admin/partners GET]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      name?: string
      category?: string
      website?: string
      contact_name?: string
      support_email?: string
    }

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'El nombre de la marca es requerido.' }, { status: 400 })
    }

    const supabase = getAdmin()
    const { data, error } = await supabase
      .from('partners')
      .insert({
        name:          body.name.trim(),
        category:      body.category?.trim() || null,
        website:       body.website?.trim() || null,
        contact_name:  body.contact_name?.trim() || null,
        support_email: body.support_email?.trim() || null,
        initials:      initialsFrom(body.name),
        color:         colorFrom(body.name),
      })
      .select(PARTNER_COLUMNS)
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ partner: data })
  } catch (err) {
    console.error('[blox-admin/partners POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as { id?: string; status?: string }
    if (!body.id || (body.status !== 'active' && body.status !== 'paused')) {
      return NextResponse.json({ error: 'id y status (active|paused) requeridos.' }, { status: 400 })
    }

    const supabase = getAdmin()
    const { data, error } = await supabase
      .from('partners')
      .update({ status: body.status, updated_at: new Date().toISOString() })
      .eq('id', body.id)
      .select(PARTNER_COLUMNS)
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ partner: data })
  } catch (err) {
    console.error('[blox-admin/partners PATCH]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
