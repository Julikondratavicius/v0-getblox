/**
 * POST /api/client/claim-by-document
 *
 * Vincula la cuenta autenticada (atleta recién registrado) a su ficha de
 * atleta existente, identificada por DNI. Complementa a /check-document: primero
 * el front valida que el DNI exista y no tenga cuenta; después de crear el
 * usuario en Supabase Auth, llama acá para asociar user_id ↔ ficha.
 *
 * Seguridad: solo se vincula a fichas SIN cuenta (client.user_id IS NULL). Nunca
 * se pisa una cuenta ya reclamada — si el atleta ya tiene cuenta, debe iniciar
 * sesión / recuperar contraseña.
 *
 * Devuelve { ok, client_token } para que el front rutee a /c/{token}.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { documentKey } from '@/lib/identity/document'

function getAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export async function POST(req: NextRequest) {
  const supabase = getAdmin()
  if (!supabase) return NextResponse.json({ error: 'Config error' }, { status: 500 })

  // Identidad del que llama (sesión recién creada)
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  const { data: { user } } = await supabase.auth.getUser(token)
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const body = await req.json() as { document_type?: string | null; document_number?: string | null }
  const key = documentKey(body.document_type, body.document_number)
  if (!key) return NextResponse.json({ error: 'Documento inválido' }, { status: 400 })

  // Fichas de plantel con ese DNI (todo BLOX)
  const { data: players } = await supabase
    .from('players')
    .select('id, client_id, document_type, document_number')
    .not('document_number', 'is', null)

  const matches = (players ?? []).filter(
    (p) => documentKey(p.document_type as string, p.document_number as string) === key,
  )
  if (matches.length === 0) {
    return NextResponse.json({ error: 'No encontramos tu documento en el sistema.' }, { status: 404 })
  }

  const clientIds = matches.map((p) => p.client_id).filter(Boolean) as string[]
  if (clientIds.length === 0) {
    return NextResponse.json({ error: 'Tu ficha no está lista para activar. Contactá a quien te cargó.' }, { status: 409 })
  }

  // Buscar la primera ficha SIN cuenta para reclamar.
  const { data: clients } = await supabase
    .from('clients')
    .select('id, client_token, user_id')
    .in('id', clientIds)

  const claimable = (clients ?? []).find((c) => !c.user_id)
  if (!claimable) {
    return NextResponse.json(
      { error: 'Ese documento ya tiene una cuenta. Iniciá sesión o recuperá tu contraseña.', already_claimed: true },
      { status: 409 },
    )
  }

  // Vincular: la ficha y todos sus players al usuario autenticado.
  const email = user.email ?? null
  const { error: cErr } = await supabase
    .from('clients')
    .update({ user_id: user.id, ...(email ? { email } : {}) })
    .eq('id', claimable.id)
    .is('user_id', null) // guard: no pisar si otro reclamó entre medio

  if (cErr) {
    console.error('[claim-by-document] update client:', cErr.message)
    return NextResponse.json({ error: 'No se pudo activar tu cuenta.' }, { status: 500 })
  }

  await supabase.from('players').update({ user_id: user.id }).eq('client_id', claimable.id)

  return NextResponse.json({ ok: true, client_token: claimable.client_token })
}
