/**
 * GET   /api/blox-admin/partners  → lista partners + beneficios (solo superadmin)
 * POST  /api/blox-admin/partners  → crea un partner nuevo
 * PATCH /api/blox-admin/partners  → edita un partner (estado y/o datos de marca)
 *
 * Usa service role para bypasear RLS. La verificación de superadmin se hace con
 * el Bearer token del caller (patrón de /api/blox-admin/clubs).
 */

import { NextRequest, NextResponse } from 'next/server'
import { initialsFrom, colorFrom } from '@/lib/partners'
import {
  getPartnersAdmin,
  verifySuperadmin,
  PARTNER_COLUMNS,
  OFFER_COLUMNS,
} from '@/lib/partners-server'

export async function GET(req: NextRequest) {
  try {
    const user = await verifySuperadmin(req)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const supabase = getPartnersAdmin()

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
      logo_url?: string
    }

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'El nombre de la marca es requerido.' }, { status: 400 })
    }

    const supabase = getPartnersAdmin()
    const { data, error } = await supabase
      .from('partners')
      .insert({
        name:          body.name.trim(),
        category:      body.category?.trim() || null,
        website:       body.website?.trim() || null,
        contact_name:  body.contact_name?.trim() || null,
        support_email: body.support_email?.trim() || null,
        logo_url:      body.logo_url?.trim() || null,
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

    const body = await req.json() as {
      id?: string
      status?: string
      name?: string
      category?: string | null
      website?: string | null
      contact_name?: string | null
      support_email?: string | null
      logo_url?: string | null
    }

    if (!body.id) {
      return NextResponse.json({ error: 'id requerido.' }, { status: 400 })
    }

    // Se arma con lo que vino: un PATCH con solo `status` no puede borrar el
    // sitio ni el contacto. (Trampa conocida del proyecto: mandar el objeto
    // entero con undefined pisa campos con null.)
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (body.status !== undefined) {
      if (body.status !== 'active' && body.status !== 'paused') {
        return NextResponse.json({ error: 'status debe ser active o paused.' }, { status: 400 })
      }
      patch.status = body.status
    }
    if (body.name !== undefined) {
      if (!body.name.trim()) {
        return NextResponse.json({ error: 'El nombre no puede quedar vacío.' }, { status: 400 })
      }
      patch.name     = body.name.trim()
      patch.initials = initialsFrom(body.name)
    }
    if (body.category      !== undefined) patch.category      = body.category?.trim()      || null
    if (body.website       !== undefined) patch.website       = body.website?.trim()       || null
    if (body.contact_name  !== undefined) patch.contact_name  = body.contact_name?.trim()  || null
    if (body.support_email !== undefined) patch.support_email = body.support_email?.trim() || null
    if (body.logo_url      !== undefined) patch.logo_url      = body.logo_url?.trim()      || null

    const supabase = getPartnersAdmin()
    const { data, error } = await supabase
      .from('partners')
      .update(patch)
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
