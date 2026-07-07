'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { use } from 'react'
import Link from 'next/link'
import { IconArrowLeft as ArrowLeft, IconTrophy as Trophy } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { getLeaderboardClient, toggleFistbump } from '@/lib/supabase/wods'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { Wod, WodScore } from '@/types/blox'

type ScoreRow = WodScore & {
  reactions: { id: string; from_user_id: string; type: string }[]
}

interface LeaderboardPageProps {
  params: Promise<{ wodId: string }>
}

export default function LeaderboardPage({ params }: LeaderboardPageProps) {
  const { wodId } = use(params)

  const [userId, setUserId]   = useState<string | null>(null)
  const [wod, setWod]         = useState<Wod | null>(null)
  const [scores, setScores]   = useState<ScoreRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createBrowserSupabase()
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setUserId(data.user.id)
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const supabase = createBrowserSupabase()

    const { data: wodData } = await supabase
      .from('wods')
      .select('*')
      .eq('id', wodId)
      .single()

    setWod(wodData)

    const rows = await getLeaderboardClient(wodId).catch(() => [])
    setScores(rows as ScoreRow[])
    setLoading(false)
  }, [wodId])

  useEffect(() => { load() }, [load])

  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load }, [load])

  // Realtime — solo depende de wodId; load se accede via ref para evitar
  // re-suscripciones cuando el callback cambia de referencia
  useEffect(() => {
    const supabase = createBrowserSupabase()
    const channel = supabase
      .channel(`leaderboard-${wodId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'wod_scores',
        filter: `wod_id=eq.${wodId}`,
      }, () => { void loadRef.current() })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [wodId])

  // Ordenar scores según el tipo
  function sortScores(items: ScoreRow[], scoreType: string): ScoreRow[] {
    return [...items].sort((a, b) => {
      if (scoreType === 'time') {
        // Menor tiempo = mejor
        const an = a.score_numeric ?? Infinity
        const bn = b.score_numeric ?? Infinity
        return an - bn
      }
      if (scoreType === 'pass_fail') {
        const aP = a.score_value === 'completado' ? 0 : 1
        const bP = b.score_value === 'completado' ? 0 : 1
        return aP - bP
      }
      // Mayor = mejor
      const an = a.score_numeric ?? -Infinity
      const bn = b.score_numeric ?? -Infinity
      return bn - an
    })
  }

  async function handleFistbump(scoreId: string) {
    if (!userId) return
    await toggleFistbump(scoreId, userId)
    await load()
  }

  const sorted = wod ? sortScores(scores, wod.score_type) : scores
  const myPosition = sorted.findIndex((s) => s.athlete_id === userId)
  const hasMyScore = myPosition !== -1

  return (
    <div className="pb-6 pt-4">
      {/* Back nav */}
      <div className="flex items-center gap-2 px-4 pb-4">
        <Link
          href="/blox/app/hoy"
          className="flex items-center gap-1.5 text-sm font-semibold text-zinc-600"
        >
          <ArrowLeft className="size-4" />
          Volver
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3 px-4">
          <Skeleton className="h-6 w-48" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      ) : !wod ? (
        <p className="px-4 text-sm text-zinc-400">WOD no encontrado.</p>
      ) : (
        <div className="px-4">
          <h1 className="mb-1 text-xl font-black text-zinc-900">{wod.title}</h1>
          <p className="mb-5 text-xs text-zinc-400">
            {sorted.length} {sorted.length === 1 ? 'resultado' : 'resultados'}
          </p>

          {!hasMyScore && (
            <div className="mb-4 rounded-xl border border-dashed border-zinc-200 px-4 py-3 text-center">
              <p className="text-sm text-zinc-500">
                Registrá tu score para aparecer en el leaderboard
              </p>
              <Link
                href="/blox/app/hoy"
                className="mt-1 inline-block text-sm font-bold text-[#2a6b4a] hover:underline"
              >
                Ir al WOD de hoy →
              </Link>
            </div>
          )}

          {sorted.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 px-6 py-10 text-center">
              <span className="text-3xl">🏅</span>
              <p className="mt-3 font-bold text-zinc-700">Todavía no hay scores</p>
              <p className="mt-1 text-sm text-zinc-400">Sé el primero en completar este WOD.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {sorted.map((score, i) => {
                const isMe = score.athlete_id === userId
                const pos  = i + 1
                const myFistbump = score.reactions?.some((r) => r.from_user_id === userId)
                const fistCount  = score.reactions?.length ?? 0

                return (
                  <div
                    key={score.id}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border px-4 py-3 transition-all',
                      isMe
                        ? 'border-[#2a6b4a] bg-[#f0f9f4]'
                        : 'border-zinc-100 bg-white',
                    )}
                  >
                    {/* Posición */}
                    <div className="w-7 shrink-0 text-center">
                      {pos <= 3 ? (
                        <Trophy
                          className={cn('mx-auto size-5', {
                            'text-amber-400': pos === 1,
                            'text-zinc-400':  pos === 2,
                            'text-orange-400': pos === 3,
                          })}
                        />
                      ) : (
                        <span className="text-sm font-bold text-zinc-400">{pos}</span>
                      )}
                    </div>

                    {/* Info atleta */}
                    <div className="min-w-0 flex-1">
                      <p className={cn('truncate text-sm font-bold', isMe ? 'text-[#2a6b4a]' : 'text-zinc-800')}>
                        {isMe ? 'Vos' : `Atleta #${score.athlete_id.slice(0, 6)}`}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {score.modality.toUpperCase()}
                        {score.rpe !== null && ` · RPE ${score.rpe}`}
                      </p>
                    </div>

                    {/* Score */}
                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-1">
                        {score.is_pr && (
                          <span className="rounded-full border border-amber-200 bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                            PR
                          </span>
                        )}
                        <span className="text-base font-black text-zinc-900">
                          {score.score_value}
                        </span>
                      </div>
                    </div>

                    {/* Fistbump */}
                    {!isMe && (
                      <button
                        type="button"
                        onClick={() => handleFistbump(score.id)}
                        className={cn(
                          'ml-1 flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-bold transition-all',
                          myFistbump
                            ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                            : 'border-zinc-200 text-zinc-400 hover:border-zinc-300',
                        )}
                      >
                        👊 {fistCount > 0 && fistCount}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
