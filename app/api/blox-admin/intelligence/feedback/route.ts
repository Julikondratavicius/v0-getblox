/**
 * POST /api/blox-admin/intelligence/feedback
 *
 * Registra si un caso del Brief sirvió o fue ruido. Es el paso previo a
 * cualquier automatización: antes de dejar que Blox ejecute, hay que saber qué
 * combinaciones de reglas producen decisiones reales.
 *
 * No modifica planteles, estados ni planificaciones. Solo guarda el veredicto.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { IntelligenceVerdict } from '@/lib/intelligence/types'

export const runtime = 'nodejs'

const VERDICTS: IntelligenceVerdict[] = ['util', 'ruido']
const MAX_NOTE = 500

function getAdmin(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

async function verifySuperadmin(req: NextRequest, supabase: SupabaseClient) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null

  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return null

  const { data: trainer } = await supabase
    .from('trainers')
    .select('is_superadmin')
    .eq('id', user.id)
    .maybeSingle()

  return trainer?.is_superadmin === true ? user : null
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const user = await verifySuperadmin(req, supabase)
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const body = await req.json() as {
      club_id?:   string
      player_id?: string
      verdict?:   string
      signature?: string
      rule_ids?:  string[]
      priority?:  string
      headline?:  string
      note?:      string | null
    }

    const clubId    = body.club_id?.trim()
    const playerId  = body.player_id?.trim()
    const signature = body.signature?.trim()
    const headline  = body.headline?.trim()
    const priority  = body.priority?.trim()
    const ruleIds   = Array.isArray(body.rule_ids) ? body.rule_ids.filter((id) => typeof id === 'string') : []

    if (!clubId || !playerId || !signature || !headline || !priority || ruleIds.length === 0) {
      return NextResponse.json({ error: 'Faltan datos del caso.' }, { status: 400 })
    }
    if (!VERDICTS.includes(body.verdict as IntelligenceVerdict)) {
      return NextResponse.json({ error: 'Veredicto inválido.' }, { status: 400 })
    }

    // El jugador tiene que pertenecer al club del caso: sin esto se podría
    // dejar un veredicto apuntando a un atleta de otro club.
    const { data: player } = await supabase
      .from('players')
      .select('id')
      .eq('id', playerId)
      .eq('club_id', clubId)
      .maybeSingle()

    if (!player) {
      return NextResponse.json({ error: 'El atleta no pertenece a ese club.' }, { status: 404 })
    }

    const note = body.note?.trim().slice(0, MAX_NOTE) || null

    const { error } = await supabase
      .from('intelligence_case_feedback')
      .upsert(
        {
          club_id:    clubId,
          player_id:  playerId,
          author_id:  user.id,
          verdict:    body.verdict,
          signature,
          rule_ids:   ruleIds,
          priority,
          headline,
          note,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'club_id,player_id,author_id,signature' },
      )

    if (error) {
      // La migración se corre a mano: si todavía no pasó, decirlo claro en vez
      // de un 500 opaco.
      if (error.code === '42P01') {
        return NextResponse.json(
          { error: 'Falta correr la migración 20260806120000_intelligence_case_feedback.sql.' },
          { status: 503 },
        )
      }
      throw error
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[blox-admin/intelligence/feedback POST]', error)
    return NextResponse.json({ error: 'No pudimos guardar tu respuesta.' }, { status: 500 })
  }
}
