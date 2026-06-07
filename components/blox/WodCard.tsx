'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronUp, Pencil, Trophy, Users, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ScoreForm } from './ScoreForm'
import type { Wod, WodScore } from '@/types/blox'

// ── Colores por tipo de WOD ──────────────────────────────────────────────────
const WOD_TYPE_STYLES: Record<string, { label: string; classes: string }> = {
  strength:  { label: 'Fuerza',      classes: 'bg-blue-100 text-blue-700 border-blue-200' },
  metcon:    { label: 'MetCon',      classes: 'bg-orange-100 text-orange-700 border-orange-200' },
  endurance: { label: 'Resistencia', classes: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  skill:     { label: 'Skill',       classes: 'bg-purple-100 text-purple-700 border-purple-200' },
  hyrox:     { label: 'HYROX',       classes: 'bg-violet-100 text-violet-700 border-violet-200' },
  benchmark: { label: 'Benchmark',   classes: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  custom:    { label: 'Custom',      classes: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
}

interface WodCardProps {
  wod:          Wod
  athleteId?:   string
  myScore?:     WodScore | null
  totalScores?: number
  onScoreSubmit?: (score: Omit<WodScore, 'id' | 'created_at' | 'athlete' | 'reactions'>) => Promise<void>
  variant?:     'athlete' | 'coach'
}

export function WodCard({
  wod,
  athleteId,
  myScore,
  totalScores = 0,
  onScoreSubmit,
  variant = 'athlete',
}: WodCardProps) {
  const [showForm, setShowForm]       = useState(false)
  const [submitting, setSubmitting]   = useState(false)
  const [expandRx, setExpandRx]       = useState(true)
  const [expandScaled, setExpandScaled] = useState(false)

  const typeStyle = WOD_TYPE_STYLES[wod.type] ?? WOD_TYPE_STYLES.custom

  async function handleSubmit(
    score: Omit<WodScore, 'id' | 'created_at' | 'athlete' | 'reactions'>,
  ) {
    if (!onScoreSubmit) return
    setSubmitting(true)
    try {
      await onScoreSubmit(score)
      setShowForm(false)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-zinc-100 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn('border text-[11px] font-bold', typeStyle.classes)}
            >
              {typeStyle.label}
            </Badge>
            {!wod.published_at && variant === 'coach' && (
              <Badge variant="outline" className="border-zinc-200 text-[11px] text-zinc-400">
                Borrador
              </Badge>
            )}
          </div>
          <h3 className="truncate text-base font-bold text-zinc-900">{wod.title}</h3>
          {wod.description && (
            <p className="mt-0.5 line-clamp-2 text-sm text-zinc-500">{wod.description}</p>
          )}
        </div>

        {variant === 'coach' && (
          <Link href={`/blox/admin/wods/${wod.id}`}>
            <Button variant="ghost" size="icon" className="size-8 shrink-0">
              <Pencil className="size-4" />
            </Button>
          </Link>
        )}
      </div>

      {/* Descripción Rx */}
      {wod.rx_description && (
        <div className="border-t border-zinc-100 px-4 py-3">
          <button
            type="button"
            onClick={() => setExpandRx(!expandRx)}
            className="flex w-full items-center justify-between text-sm font-semibold text-zinc-700"
          >
            <span className="flex items-center gap-1.5">
              <Zap className="size-3.5 text-[#2a6b4a]" />
              Rx
            </span>
            {expandRx ? (
              <ChevronUp className="size-4 text-zinc-400" />
            ) : (
              <ChevronDown className="size-4 text-zinc-400" />
            )}
          </button>
          {expandRx && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">
              {wod.rx_description}
            </p>
          )}
        </div>
      )}

      {/* Descripción Scaled */}
      {wod.scaled_description && (
        <div className="border-t border-zinc-100 px-4 py-3">
          <button
            type="button"
            onClick={() => setExpandScaled(!expandScaled)}
            className="flex w-full items-center justify-between text-sm font-semibold text-zinc-500"
          >
            <span>Scaled</span>
            {expandScaled ? (
              <ChevronUp className="size-4 text-zinc-400" />
            ) : (
              <ChevronDown className="size-4 text-zinc-400" />
            )}
          </button>
          {expandScaled && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-500">
              {wod.scaled_description}
            </p>
          )}
        </div>
      )}

      {/* Footer — score del atleta o CTA */}
      <div className="border-t border-zinc-100 bg-zinc-50/50 px-4 py-3">
        {myScore ? (
          /* El atleta ya tiene score */
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {myScore.is_pr && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    <Trophy className="size-3" />
                    PR
                  </span>
                )}
                <span className="text-lg font-black text-zinc-900">{myScore.score_value}</span>
                <span className="text-xs font-medium text-zinc-400">
                  {myScore.modality.toUpperCase()}
                </span>
              </div>
              {myScore.rpe !== null && (
                <span className="text-xs text-zinc-400">RPE {myScore.rpe}</span>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-xs text-zinc-400">
                <Users className="size-3.5" />
                {totalScores} {totalScores === 1 ? 'atleta completó' : 'atletas completaron'} este WOD
              </span>
              <Link
                href={`/blox/app/leaderboard/${wod.id}`}
                className="text-xs font-semibold text-[#2a6b4a] hover:underline"
              >
                Ver leaderboard →
              </Link>
            </div>
          </div>
        ) : variant === 'athlete' ? (
          /* CTA para loguear score */
          showForm ? (
            <ScoreForm
              wodId={wod.id}
              athleteId={athleteId ?? ''}
              scoreType={wod.score_type}
              onSubmit={handleSubmit}
              onCancel={() => setShowForm(false)}
              isSubmitting={submitting}
            />
          ) : (
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-xs text-zinc-400">
                <Users className="size-3.5" />
                {totalScores} {totalScores === 1 ? 'atleta completó' : 'atletas completaron'}
              </span>
              <Button
                size="sm"
                onClick={() => setShowForm(true)}
                className="bg-[#2a6b4a] text-white hover:bg-[#235c3f]"
              >
                Anotá el score
              </Button>
            </div>
          )
        ) : (
          /* Vista del coach — sin form, solo stats */
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-xs text-zinc-400">
              <Users className="size-3.5" />
              {totalScores} {totalScores === 1 ? 'atleta completó' : 'atletas completaron'}
            </span>
            <Link
              href={`/blox/admin/wods/${wod.id}`}
              className="text-xs font-semibold text-[#2a6b4a] hover:underline"
            >
              Ver leaderboard →
            </Link>
          </div>
        )}
      </div>
    </article>
  )
}
