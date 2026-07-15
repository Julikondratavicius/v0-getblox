/**
 * POST /api/client/check-document
 *
 * Verifica si un DNI existe en BLOX antes de permitir crear cuenta. La regla de
 * negocio: un atleta solo puede registrarse si ya fue cargado por algún coach o
 * club (el DNI vive en players.document_number). Si el DNI no figura en ningún
 * lado, no se permite el ingreso (el front muestra un modal de soporte).
 *
 * Alcance: TODO BLOX (cualquier club). El documento hoy solo se guarda en
 * `players`, así que la búsqueda es sobre esa tabla.
 *
 * Devuelve:
 *   { found: boolean, has_account: boolean }
 *   - found:       el DNI figura en el sistema.
 *   - has_account: ese atleta ya tiene una cuenta vinculada (debe iniciar
 *                  sesión / recuperar contraseña, no crear otra).
 *
 * Nota de escala: por ahora recorre los players con documento en memoria (el
 * volumen es chico). Si crece, mover la normalización a una columna/índice de
 * expresión y filtrar en Postgres.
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

  const body = await req.json() as { document_type?: string | null; document_number?: string | null }
  const key = documentKey(body.document_type, body.document_number)
  if (!key) {
    return NextResponse.json({ error: 'Ingresá un número de documento válido.' }, { status: 400 })
  }

  const { data: players, error } = await supabase
    .from('players')
    .select('client_id, user_id, document_type, document_number')
    .not('document_number', 'is', null)

  if (error) {
    console.error('[check-document]', error.message)
    return NextResponse.json({ error: 'No se pudo verificar. Probá de nuevo.' }, { status: 500 })
  }

  const matches = (players ?? []).filter(
    (p) => documentKey(p.document_type as string, p.document_number as string) === key,
  )

  if (matches.length === 0) {
    return NextResponse.json({ found: false, has_account: false })
  }

  // ¿Alguno de los atletas con ese DNI ya tiene cuenta?
  let hasAccount = matches.some((p) => p.user_id)
  if (!hasAccount) {
    const clientIds = matches.map((p) => p.client_id).filter(Boolean) as string[]
    if (clientIds.length > 0) {
      const { data: clients } = await supabase
        .from('clients')
        .select('user_id')
        .in('id', clientIds)
      hasAccount = (clients ?? []).some((c) => c.user_id)
    }
  }

  return NextResponse.json({ found: true, has_account: hasAccount })
}
