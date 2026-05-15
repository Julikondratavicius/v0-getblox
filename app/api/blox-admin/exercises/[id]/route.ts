import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getSupabaseAnon } from '@/lib/supabase-anon'
import { BLOX_SESSION_COOKIE, verifySessionToken } from '@/lib/blox-session'

export const runtime = 'nodejs'

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  // Verificar sesión de admin antes de borrar
  const cookieStore = await cookies()
  const token = cookieStore.get(BLOX_SESSION_COOKIE)?.value
  const secret = process.env.BLOX_AUTH_SECRET ?? ''
  const role = await verifySessionToken(token, secret)
  if (role !== 'admin') {
    return NextResponse.json({ ok: false, error: 'No autorizado' }, { status: 401 })
  }

  const { id } = await context.params
  if (!id) {
    return NextResponse.json({ ok: false, error: 'missing_id' }, { status: 400 })
  }

  const supabase = getSupabaseAnon()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: 'supabase_not_configured' }, { status: 503 })
  }

  const { error } = await supabase.from('exercises').delete().eq('id', id)

  if (error) {
    console.error('[blox-admin/exercises DELETE]', error.message)
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
