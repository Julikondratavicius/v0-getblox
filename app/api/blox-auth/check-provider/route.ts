import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

/**
 * POST /api/blox-auth/check-provider
 *
 * Dado un email, devuelve los providers de autenticación asociados.
 *
 * SEGURIDAD: usa getUserByEmail (1 query) en lugar de listUsers (hasta 1000 rows).
 * listUsers cargaba la tabla entera de usuarios en cada llamada y permitía
 * enumeración masiva de cuentas. getUserByEmail es O(1) y no escala el ataque.
 */
export async function POST(request: Request) {
  try {
    const { email } = (await request.json()) as { email?: string }
    if (!email?.trim()) return NextResponse.json({ providers: [] })

    // Validación básica de formato antes de consultar la DB
    const normalized = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return NextResponse.json({ providers: [] })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return NextResponse.json({ providers: [] })

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    // getUserByEmail: una sola query, no expone otros usuarios
    const { data, error } = await supabase.auth.admin.getUserByEmail(normalized)
    if (error || !data?.user) return NextResponse.json({ providers: [] })

    const providers = data.user.identities?.map((i) => i.provider).filter(Boolean) ?? []
    return NextResponse.json({ providers })
  } catch {
    // Nunca exponer detalles del error al cliente
    return NextResponse.json({ providers: [] })
  }
}
