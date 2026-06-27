import { NextResponse } from 'next/server'

/**
 * POST /api/blox-auth/check-provider
 *
 * Dado un email, devuelve los providers de autenticación asociados.
 *
 * SEGURIDAD: usa el endpoint admin de GoTrue con `filter` (filtra server-side por
 * email) en lugar de listUsers sin filtro, que cargaba la tabla entera de usuarios
 * en cada llamada y permitía enumeración masiva de cuentas. supabase-js no expone
 * el parámetro `filter`, así que pegamos directo al endpoint REST con el service role.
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

    // GoTrue filtra por email server-side; no descarga toda la tabla de usuarios.
    const res = await fetch(
      `${url}/auth/v1/admin/users?filter=${encodeURIComponent(normalized)}`,
      {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        cache: 'no-store',
      },
    )
    if (!res.ok) return NextResponse.json({ providers: [] })

    const data = (await res.json()) as {
      users?: Array<{ email?: string; identities?: Array<{ provider?: string }> }>
    }

    // El filtro de GoTrue es un ILIKE parcial: nos quedamos con el match exacto.
    const user = data.users?.find((u) => u.email?.toLowerCase() === normalized)
    if (!user) return NextResponse.json({ providers: [] })

    const providers =
      user.identities?.map((i) => i.provider).filter((p): p is string => Boolean(p)) ?? []
    return NextResponse.json({ providers })
  } catch {
    // Nunca exponer detalles del error al cliente
    return NextResponse.json({ providers: [] })
  }
}
