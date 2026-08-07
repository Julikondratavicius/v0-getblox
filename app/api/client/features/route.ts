import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  resolveFeatures, type FeatureFlags, type Plan,
} from '@/lib/config/features.config'

/**
 * Features activas para un atleta, resueltas desde el coach que lo tiene.
 *
 * La app del atleta no tiene CoachContext, así que `useFeatures()` le devuelve
 * el bundle free y cualquier flag nuevo quedaría invisible. Esta ruta es el
 * puente: token del atleta → su trainer → plan + org + overrides.
 *
 * Sirve para todo flag que se prenda por cuenta (ver
 * feedback: features nuevas por cuenta, nunca por is_superadmin).
 */
export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get('token')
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
    .select('trainer_id')
    .eq('client_token', token)
    .maybeSingle()

  if (!client) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 404 })
  }

  const trainerId = (client as { trainer_id: string | null }).trainer_id
  if (!trainerId) return NextResponse.json({ features: {} })

  const { data: trainer } = await supabase
    .from('trainers')
    .select('plan, features, is_superadmin, org_id')
    .eq('id', trainerId)
    .maybeSingle()

  if (!trainer) return NextResponse.json({ features: {} })

  const row = trainer as {
    plan: string | null
    features: Partial<FeatureFlags> | null
    is_superadmin: boolean | null
    org_id: string | null
  }

  let orgFeatures: Partial<FeatureFlags> = {}
  if (row.org_id) {
    const { data: org } = await supabase
      .from('organizations')
      .select('features')
      .eq('id', row.org_id)
      .eq('is_active', true)
      .maybeSingle()
    orgFeatures = (org as { features?: Partial<FeatureFlags> } | null)?.features ?? {}
  }

  const features = resolveFeatures({
    plan:            (row.plan ?? 'free') as Plan,
    orgFeatures,
    trainerFeatures: row.features ?? {},
    isSuperadmin:    row.is_superadmin ?? false,
  })

  return NextResponse.json({ features })
}
