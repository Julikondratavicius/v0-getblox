import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { DEMO_TRAINER_ID } from '@/lib/blox-admin/demo-trainer'

/** Genera un código de 8 caracteres a partir de un string (UUID del trainer). */
function generateReferralCode(trainerId: string): string {
  let h = 5381
  for (let i = 0; i < trainerId.length; i++) {
    h = ((h << 5) + h) ^ trainerId.charCodeAt(i)
    h = h >>> 0
  }
  // Convertir a base36 y tomar 8 chars
  return h.toString(36).padStart(8, '0').slice(0, 8).toUpperCase()
}

export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    // Modo offline: devolver datos de ejemplo
    const code = generateReferralCode(DEMO_TRAINER_ID)
    return NextResponse.json({ code, referralCount: 0, rewards: [] })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey)
  const trainerId = DEMO_TRAINER_ID

  // 1. Buscar/crear el referral_code del coach
  let { data: trainer } = await supabase
    .from('trainers')
    .select('referral_code')
    .eq('id', trainerId)
    .single()

  let code = trainer?.referral_code as string | null

  if (!code) {
    code = generateReferralCode(trainerId)
    // Intentar guardarlo (si la fila del trainer existe)
    await supabase
      .from('trainers')
      .update({ referral_code: code })
      .eq('id', trainerId)
  }

  // 2. Contar referidos (personas que se anotaron con este código)
  const { count: referralCount } = await supabase
    .from('waitlist_signups')
    .select('*', { count: 'exact', head: true })
    .eq('referred_by', code ?? '')

  return NextResponse.json({
    code: code ?? generateReferralCode(trainerId),
    referralCount: referralCount ?? 0,
  })
}
