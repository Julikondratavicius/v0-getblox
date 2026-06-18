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
    .select('email, user_id')
    .eq('client_token', token)
    .maybeSingle()

  if (!client) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 404 })
  }

  return NextResponse.json({
    has_account: client.user_id !== null,
    email: client.email ?? null,
  })
}
