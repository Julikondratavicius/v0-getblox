// Helpers de Supabase para WODs — solo cliente (browser)
// Los helpers de server están en wods-server.ts

import type { Wod, WodScore } from '@/types/blox'
import { createBrowserSupabase } from './browser'

// ── Atleta: WODs del día ─────────────────────────────────────────────────────

export async function getTodayWodsForAthlete(
  athleteUserId: string,
): Promise<(Wod & { my_score: WodScore | null; total_scores: number })[]> {
  const supabase = createBrowserSupabase()
  const today    = new Date().toISOString().slice(0, 10)

  const { data: wods, error } = await supabase
    .from('wods')
    .select('*')
    .eq('scheduled_date', today)
    .not('published_at', 'is', null)
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!wods?.length) return []

  const wodIds = wods.map((w) => w.id)

  const [{ data: myScores }, { data: countData }] = await Promise.all([
    supabase
      .from('wod_scores')
      .select('*')
      .in('wod_id', wodIds)
      .eq('athlete_id', athleteUserId),
    supabase
      .from('wod_scores')
      .select('wod_id')
      .in('wod_id', wodIds),
  ])

  const countMap: Record<string, number> = {}
  countData?.forEach((row: { wod_id: string }) => {
    countMap[row.wod_id] = (countMap[row.wod_id] ?? 0) + 1
  })

  const scoreMap: Record<string, WodScore> = {}
  myScores?.forEach((s) => { scoreMap[s.wod_id] = s as WodScore })

  return wods.map((w) => ({
    ...(w as Wod),
    my_score:     scoreMap[w.id] ?? null,
    total_scores: countMap[w.id] ?? 0,
  }))
}

export async function getRecentWodsForAthlete(
  athleteUserId: string,
  days = 7,
): Promise<(Wod & { my_score: WodScore | null; total_scores: number })[]> {
  const supabase = createBrowserSupabase()
  const today    = new Date()
  const from     = new Date(today)
  from.setDate(from.getDate() - days)
  const fromStr  = from.toISOString().slice(0, 10)
  const todayStr = today.toISOString().slice(0, 10)

  const { data: wods, error } = await supabase
    .from('wods')
    .select('*')
    .gte('scheduled_date', fromStr)
    .lt('scheduled_date', todayStr)
    .not('published_at', 'is', null)
    .order('scheduled_date', { ascending: false })

  if (error) throw error
  if (!wods?.length) return []

  const wodIds = wods.map((w) => w.id)

  const [{ data: myScores }, { data: countData }] = await Promise.all([
    supabase
      .from('wod_scores')
      .select('*')
      .in('wod_id', wodIds)
      .eq('athlete_id', athleteUserId),
    supabase
      .from('wod_scores')
      .select('wod_id')
      .in('wod_id', wodIds),
  ])

  const countMap: Record<string, number> = {}
  countData?.forEach((row: { wod_id: string }) => {
    countMap[row.wod_id] = (countMap[row.wod_id] ?? 0) + 1
  })

  const scoreMap: Record<string, WodScore> = {}
  myScores?.forEach((s) => { scoreMap[s.wod_id] = s as WodScore })

  return wods.map((w) => ({
    ...(w as Wod),
    my_score:     scoreMap[w.id] ?? null,
    total_scores: countMap[w.id] ?? 0,
  }))
}

// ── Atleta: registrar score ──────────────────────────────────────────────────

export async function submitWodScore(
  score: Omit<WodScore, 'id' | 'created_at' | 'athlete' | 'reactions'>,
): Promise<WodScore> {
  const supabase = createBrowserSupabase()
  const { data, error } = await supabase
    .from('wod_scores')
    .upsert(score, { onConflict: 'wod_id,athlete_id' })
    .select()
    .single()

  if (error) throw error
  return data as WodScore
}

// ── Leaderboard (cliente) ────────────────────────────────────────────────────

export async function getLeaderboardClient(wodId: string) {
  const supabase = createBrowserSupabase()
  const { data, error } = await supabase
    .from('wod_scores')
    .select('*, reactions:wod_reactions(id, from_user_id, type)')
    .eq('wod_id', wodId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

// ── Fistbump ─────────────────────────────────────────────────────────────────

export async function toggleFistbump(
  wod_score_id: string,
  from_user_id: string,
): Promise<'added' | 'removed'> {
  const supabase = createBrowserSupabase()

  const { data: existing } = await supabase
    .from('wod_reactions')
    .select('id')
    .eq('wod_score_id', wod_score_id)
    .eq('from_user_id', from_user_id)
    .single()

  if (existing) {
    await supabase.from('wod_reactions').delete().eq('id', existing.id)
    return 'removed'
  }

  await supabase
    .from('wod_reactions')
    .insert({ wod_score_id, from_user_id, type: 'fistbump' })
  return 'added'
}
