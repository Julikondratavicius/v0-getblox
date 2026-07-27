/**
 * Datos públicos del link de rutina (hero pre-login).
 *
 * GET ?token=...  → { name, duration_weeks, day_count, exercise_count,
 *                     coach_name, club_name } o 404 si el link no existe /
 *                     está revocado / archivado.
 *
 * NO expone los ejercicios: solo el contexto para generar deseo antes de que el
 * atleta se identifique. Lee por RPC SECURITY DEFINER validando el token exacto.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(req: NextRequest) {
  const token = new URL(req.url).searchParams.get('token')
  if (!token) return NextResponse.json({ error: 'token requerido' }, { status: 400 })

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return NextResponse.json({ error: 'Config error' }, { status: 500 })

  const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
  const { data, error } = await supabase.rpc('get_routine_share_public', { p_token: token })

  if (error || !data) return NextResponse.json({ error: 'Link no disponible' }, { status: 404 })
  return NextResponse.json(data)
}
