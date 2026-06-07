'use client'

import { useEffect, useState, useCallback } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  getTodayWodsForAthlete,
  getRecentWodsForAthlete,
  submitWodScore,
} from '@/lib/supabase/wods'
import { WodCard } from '@/components/blox/WodCard'
import { Skeleton } from '@/components/ui/skeleton'
import type { WodWithMyScore, WodScore } from '@/types/blox'

export default function HoyPage() {
  const [userId, setUserId]         = useState<string | null>(null)
  const [todayWods, setTodayWods]   = useState<WodWithMyScore[]>([])
  const [recentWods, setRecentWods] = useState<WodWithMyScore[]>([])
  const [loading, setLoading]       = useState(true)
  const [noAuth, setNoAuth]         = useState(false)

  useEffect(() => {
    const supabase = createBrowserSupabase()
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { setNoAuth(true); setLoading(false); return }
      setUserId(data.user.id)
    })
  }, [])

  const load = useCallback(async (uid: string) => {
    setLoading(true)
    const [today, recent] = await Promise.all([
      getTodayWodsForAthlete(uid).catch(() => [] as WodWithMyScore[]),
      getRecentWodsForAthlete(uid).catch(() => [] as WodWithMyScore[]),
    ])
    setTodayWods(today)
    setRecentWods(recent)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (userId) load(userId)
  }, [userId, load])

  async function handleScore(
    wodId: string,
    score: Omit<WodScore, 'id' | 'created_at' | 'athlete' | 'reactions'>,
  ) {
    await submitWodScore(score)
    if (userId) await load(userId)
  }

  const today = new Date()
  const todayLabel = today.toLocaleDateString('es-AR', {
    weekday: 'long',
    day:     'numeric',
    month:   'long',
  })

  if (noAuth) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <p className="text-2xl font-black text-zinc-900">Hola 👋</p>
        <p className="mt-2 text-sm text-zinc-500">
          Necesitás iniciar sesión para ver el WOD del día.
        </p>
      </div>
    )
  }

  return (
    <div className="px-4 pb-6 pt-5">
      {/* Header */}
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          {todayLabel}
        </p>
        <h1 className="mt-0.5 text-2xl font-black text-zinc-900">WOD de hoy</h1>
      </div>

      {/* WODs de hoy */}
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : todayWods.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 px-6 py-10 text-center">
          <span className="text-4xl">🏋️</span>
          <p className="mt-3 font-bold text-zinc-700">Tu coach aún no publicó el WOD de hoy</p>
          <p className="mt-1 text-sm text-zinc-400">
            Revisá más tarde o chequeá tus rutinas asignadas.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {todayWods.map((wod) => (
            <WodCard
              key={wod.id}
              wod={wod}
              athleteId={userId ?? ''}
              myScore={wod.my_score}
              totalScores={wod.total_scores}
              onScoreSubmit={(score) => handleScore(wod.id, score)}
              variant="athlete"
            />
          ))}
        </div>
      )}

      {/* WODs recientes */}
      {!loading && recentWods.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-bold text-zinc-500">Últimos 7 días</h2>
          <div className="space-y-3">
            {recentWods.map((wod) => (
              <WodCard
                key={wod.id}
                wod={wod}
                athleteId={userId ?? ''}
                myScore={wod.my_score}
                totalScores={wod.total_scores}
                onScoreSubmit={(score) => handleScore(wod.id, score)}
                variant="athlete"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
