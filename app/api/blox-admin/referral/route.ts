import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { randomBytes } from 'crypto'

/** Genera un código de referido criptográficamente aleatorio (8 chars base36). */
function generateSecureReferralCode(): string {
  return randomBytes(5).toString('hex').slice(0, 8).toUpperCase()
}

/**
 * GET /api/blox-admin/referral
 * Devuelve el código de referido del coach autenticado y su conteo de referidos.
 *
 * SEGURIDAD: requiere sesión Supabase válida — nunca acceso anónimo.
 */
export async function GET(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseAnon || !serviceRoleKey) {
    return NextResponse.json({ error: 'servicio_no_disponible' }, { status: 503 })
  }

  // Autenticación: Bearer token (browser localStorage) o cookies (SSR)
  const anonClient = createClient(supabaseUrl, supabaseAnon, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  let user = null
  const bearerToken = req.headers.get('authorization')?.replace('Bearer ', '') ?? null

  if (bearerToken) {
    const { data } = await anonClient.auth.getUser(bearerToken)
    user = data.user
  } else {
    const cookieStore = await cookies()
    const supabaseUser = createServerClient(supabaseUrl, supabaseAnon, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    })
    const { data } = await supabaseUser.auth.getUser()
    user = data.user
  }

  if (!user) {
    return NextResponse.json({ error: 'no_autorizado' }, { status: 401 })
  }

  const trainerId = user.id
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  // Buscar o crear el código de referido del coach
  let { data: trainer } = await supabase
    .from('trainers')
    .select('referral_code')
    .eq('id', trainerId)
    .single()

  let code = trainer?.referral_code as string | null

  if (!code) {
    // Código criptográficamente aleatorio — no derivado del ID del trainer
    code = generateSecureReferralCode()
    await supabase
      .from('trainers')
      .update({ referral_code: code })
      .eq('id', trainerId)
  }

  const { count: referralCount } = await supabase
    .from('waitlist_signups')
    .select('*', { count: 'exact', head: true })
    .eq('referred_by', code ?? '')

  return NextResponse.json({
    code: code ?? '',
    referralCount: referralCount ?? 0,
  })
}
