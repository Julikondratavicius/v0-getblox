'use client'

import { useEffect, useState, useCallback, useRef, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconArrowLeft as ArrowLeft, IconEye as Eye, IconEyeOff as EyeOff, IconTrophy as Trophy, IconUsers as Users } from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Wod, WodScore } from '@/types/blox'

const WOD_TYPE_LABELS: Record<string, string> = {
  strength:  'Fuerza',
  metcon:    'MetCon',
  endurance: 'Resistencia',
  skill:     'Skill',
  hyrox:     'HYROX',
  benchmark: 'Benchmark',
  custom:    'Custom',
}

type ScoreRow = WodScore & {
  reactions: { id: string; from_user_id: string }[]
}

function sortScores(items: ScoreRow[], scoreType: string): ScoreRow[] {
  return [...items].sort((a, b) => {
    if (scoreType === 'time') {
      return (a.score_numeric ?? Infinity) - (b.score_numeric ?? Infinity)
    }
    if (scoreType === 'pass_fail') {
      const ap = a.score_value === 'completado' ? 0 : 1
      const bp = b.score_value === 'completado' ? 0 : 1
      return ap - bp
    }
    return (b.score_numeric ?? -Infinity) - (a.score_numeric ?? -Infinity)
  })
}

interface WodDetailPageProps {
  params: Promise<{ id: string }>
}

export default function WodDetailPage({ params }: WodDetailPageProps) {
  const { id } = use(params)
  const { trainerId, supabase } = useCoach()
  const router = useRouter()

  const [wod,      setWod]      = useState<Wod | null>(null)
  const [scores,   setScores]   = useState<ScoreRow[]>([])
  const [loading,  setLoading]  = useState(true)
  const [toggling, setToggling] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const { data: wodData } = await supabase
      .from('wods')
      .select('*')
      .eq('id', id)
      .eq('coach_id', trainerId)
      .single()

    if (!wodData) { router.push('/blox/admin/wods'); return }
    setWod(wodData as Wod)

    const { data: scoresData } = await supabase
      .from('wod_scores')
      .select('*, reactions:wod_reactions(id, from_user_id)')
      .eq('wod_id', id)
      .order('created_at', { ascending: true })

    setScores((scoresData ?? []) as ScoreRow[])
    setLoading(false)
  }, [id, trainerId, supabase, router])

  useEffect(() => { load() }, [load])

  const loadRef = useRef(load)
  useEffect(() => { loadRef.current = load }, [load])

  // Realtime — solo depende de id y supabase; load se accede via ref para evitar
  // re-suscripciones cuando el callback cambia de referencia
  useEffect(() => {
    const channel = supabase
      .channel(`coach-wod-${id}`)
      .on('postgres_changes', {
        event:  '*',
        schema: 'public',
        table:  'wod_scores',
        filter: `wod_id=eq.${id}`,
      }, () => { void loadRef.current() })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [id, supabase])

  async function togglePublish() {
    if (!wod) return
    setToggling(true)
    const { error } = await supabase
      .from('wods')
      .update({
        published_at: wod.published_at ? null : new Date().toISOString(),
        updated_at:   new Date().toISOString(),
      })
      .eq('id', id)

    setToggling(false)
    if (error) { toast.error('Error al cambiar el estado'); return }

    const msg = wod.published_at
      ? 'WOD vuelto a borrador.'
      : '¡WOD publicado! Tus atletas ya lo pueden ver.'
    toast.success(msg)
    void load()
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-4">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-40 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    )
  }

  if (!wod) return null

  const sorted     = sortScores(scores, wod.score_type)
  const isPublished = !!wod.published_at
  const dateLabel   = new Date(wod.scheduled_date + 'T12:00:00').toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long',
  })

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      {/* Back */}
      <Link
        href="/blox/admin/wods"
        className="mb-5 flex items-center gap-1.5 text-sm font-semibold text-zinc-500 hover:text-zinc-800"
      >
        <ArrowLeft className="size-4" />
        Todos los WODs
      </Link>

      {/* Header */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-zinc-200 text-zinc-500 text-xs">
              {WOD_TYPE_LABELS[wod.type] ?? wod.type}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                'text-xs font-bold',
                isPublished
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                  : 'border-zinc-200 text-zinc-400',
              )}
            >
              {isPublished ? 'Publicado' : 'Borrador'}
            </Badge>
          </div>
          <h1 className="text-2xl font-black text-zinc-900">{wod.title}</h1>
          <p className="mt-0.5 text-sm text-zinc-400 capitalize">{dateLabel}</p>
        </div>

        <Button
          onClick={togglePublish}
          disabled={toggling}
          variant={isPublished ? 'outline' : 'default'}
          className={cn(
            'shrink-0 gap-2',
            !isPublished && 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]',
          )}
        >
          {isPublished ? (
            <><EyeOff className="size-4" /> Despublicar</>
          ) : (
            <><Eye className="size-4" /> Publicar</>
          )}
        </Button>
      </div>

      {/* WOD content */}
      <div className="mb-6 space-y-3 rounded-lg border border-zinc-100 bg-white p-5">
        {wod.description && (
          <p className="text-sm text-zinc-600">{wod.description}</p>
        )}
        {wod.rx_description && (
          <div>
            <p className="mb-1 text-xs font-bold text-[#2a6b4a]">Rx</p>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 font-sans">
              {wod.rx_description}
            </pre>
          </div>
        )}
        {wod.scaled_description && (
          <div className="border-t border-zinc-100 pt-3">
            <p className="mb-1 text-xs font-bold text-zinc-400">Scaled</p>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-500 font-sans">
              {wod.scaled_description}
            </pre>
          </div>
        )}
        {wod.notes && (
          <div className="rounded-xl bg-zinc-50 px-3 py-2 border border-zinc-100">
            <p className="text-xs font-bold text-zinc-400 mb-0.5">Notas del coach (solo vos)</p>
            <p className="text-sm text-zinc-600">{wod.notes}</p>
          </div>
        )}
      </div>

      {/* Leaderboard */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-zinc-900 flex items-center gap-2">
            <Users className="size-4" />
            Leaderboard
            <span className="text-sm font-normal text-zinc-400">
              ({scores.length} {scores.length === 1 ? 'atleta' : 'atletas'})
            </span>
          </h2>
        </div>

        {scores.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border border-dashed border-zinc-200 px-6 py-8 text-center">
            <span className="text-3xl">🏅</span>
            <p className="mt-2 text-sm font-bold text-zinc-600">Todavía no hay scores</p>
            <p className="mt-1 text-xs text-zinc-400">
              {isPublished
                ? 'Los atletas aún no registraron su score.'
                : 'Publicá el WOD para que los atletas puedan registrar.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {sorted.map((score, i) => {
              const pos = i + 1
              return (
                <div
                  key={score.id}
                  className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white px-4 py-3"
                >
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

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-zinc-800">
                      Atleta #{score.athlete_id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {score.modality.toUpperCase()}
                      {score.rpe !== null && ` · RPE ${score.rpe}`}
                    </p>
                  </div>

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
                    {score.reactions?.length > 0 && (
                      <p className="text-[10px] text-zinc-400">
                        👊 {score.reactions.length}
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
