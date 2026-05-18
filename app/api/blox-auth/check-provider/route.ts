import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * POST /api/blox-auth/check-provider
 *
 * Dado un email, devuelve los providers de autenticación asociados (google, email).
 * Usa service_role para consultar auth.users sin exponer datos sensibles.
 */
export async function POST(request: Request) {
  try {
    const { email } = (await request.json()) as { email?: string }
    if (!email?.trim()) return NextResponse.json({ providers: [] })

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return NextResponse.json({ providers: [] })

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
    if (error || !data?.users) return NextResponse.json({ providers: [] })

    const normalized = email.trim().toLowerCase()
    const user = data.users.find((u) => u.email?.toLowerCase() === normalized)
    if (!user) return NextResponse.json({ providers: [] })

    const providers = user.identities?.map((i) => i.provider).filter(Boolean) ?? []
    return NextResponse.json({ providers })
  } catch {
    return NextResponse.json({ providers: [] })
  }
}
