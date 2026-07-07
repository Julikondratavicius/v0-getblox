'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { IconTrophy as Trophy } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import type { WodScore, Wod } from '@/types/blox'

type HistoryRow = WodScore & { wod: Wod }

export default function HistorialPage() {
  const [userId, setUserId]       = useState<string | null>(null)
  const [history, setHistory]     = useState<HistoryRow[]>([])
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    const supabase = createBrowserSupabase()
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { setLoading(false); return }
      setUserId(data.user.id)
    })
  }, [])

  useEffect(() => {
    if (!userId) return
    const supabase = createBrowserSupabase()

    supabase
      .from('wod_scores')
      .select('*, wod:wod_id(*)')
      .eq('athlete_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setHistory((data ?? []) as HistoryRow[])
        setLoading(false)
      })
  }, [userId])

  const dateLabel = (iso: string) =>
    new Date(iso).toLocaleDateString('es-AR', {
      weekday: 'short',
      day:     'numeric',
      month:   'short',
    })

  return (
    <div className="px-4 pb-6 pt-5">
      <h1 className="mb-5 text-2xl font-black text-zinc-900">Mi historial</h1>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-200 px-6 py-10 text-center">
          <span className="text-4xl">📋</span>
          <p className="mt-3 font-bold text-zinc-700">Aún no registraste ningún WOD</p>
          <p className="mt-1 text-sm text-zinc-400">
            Cuando anotes tu primer score, va a aparecer acá.
          </p>
          <Link
            href="/blox/app/hoy"
            className="mt-4 text-sm font-bold text-[#2a6b4a] hover:underline"
          >
            Ver WOD de hoy →
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((row) => (
            <Link
              key={row.id}
              href={`/blox/app/leaderboard/${row.wod_id}`}
              className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white px-4 py-3 transition-all hover:border-zinc-200 hover:shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-zinc-800">
                  {row.wod?.title ?? 'WOD'}
                </p>
                <p className="text-xs text-zinc-400">{dateLabel(row.created_at)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {row.is_pr && (
                  <Badge className="border-amber-200 bg-amber-100 text-amber-800 hover:bg-amber-100">
                    <Trophy className="mr-0.5 size-3" />
                    PR
                  </Badge>
                )}
                <span className="text-sm font-black text-zinc-900">{row.score_value}</span>
                <span className="text-xs text-zinc-400">{row.modality.toUpperCase()}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
