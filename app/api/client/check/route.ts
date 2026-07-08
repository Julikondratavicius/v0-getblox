import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.json({ error: 'Token requerido' }, { status: 400 })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    return NextResponse.json({ error: 'Config error' }, { status: 500 })
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: client } = await supabase
    .from('clients')
    .select('id, email, user_id, whatsapp')
    .eq('client_token', token)
    .maybeSingle()

  if (!client) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 404 })
  }

  // ¿El cliente está vinculado a un jugador de club? Solo en ese caso pedimos
  // documento en el onboarding (es donde se guarda). Además detectamos si falta.
  const { data: player } = await supabase
    .from('players')
    .select('document_number')
    .eq('client_id', client.id)
    .limit(1)
    .maybeSingle()

  const askDocument = !!player
  const missingWhatsapp = !client.whatsapp || !client.whatsapp.trim()
  const missingDocument = askDocument && (!player?.document_number || !player.document_number.trim())

  return NextResponse.json({
    has_account: client.user_id !== null,
    email: client.email ?? null,
    ask_document: askDocument,
    needs_onboarding: missingWhatsapp || missingDocument,
  })
}
