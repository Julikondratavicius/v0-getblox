'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { BloxAppExercise } from '@/lib/blox-app/demo-data'
import {
  DEMO_TODAY_DAY_ID,
  exerciseMetaLine,
  flattenExercises,
  getDayById,
} from '@/lib/blox-app/demo-data'
import { cn } from '@/lib/utils'

function initChecks(exercises: BloxAppExercise[]): Record<string, boolean[]> {
  const o: Record<string, boolean[]> = {}
  for (const e of exercises) o[e.id] = Array.from({ length: e.sets }, () => false)
  return o
}

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function BloxAppSessionClient() {
  const day = getDayById(DEMO_TODAY_DAY_ID)
  const exercises = useMemo(() => (day ? flattenExercises(day) : []), [day])

  const [checks, setChecks] = useState<Record<string, boolean[]>>(() => initChecks(exercises))
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [sessionStarted] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [phase, setPhase] = useState<'workout' | 'summary'>('workout')

  useEffect(() => {
    if (phase !== 'workout') return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - sessionStarted) / 1000)), 1000)
    return () => clearInterval(t)
  }, [phase, sessionStarted])

  const isExerciseDone = useCallback(
    (ex: BloxAppExercise) => checks[ex.id]?.every(Boolean) ?? false,
    [checks],
  )

  const completedCount = exercises.filter(isExerciseDone).length
  const allDone = exercises.length > 0 && exercises.every(isExerciseDone)

  useEffect(() => {
    if (allDone && phase === 'workout') setPhase('summary')
  }, [allDone, phase])

  if (!day) return null

  const toggleSet = (exId: string, setIndex: number) => {
    setChecks((prev) => {
      const row = [...(prev[exId] ?? [])]
      row[setIndex] = !row[setIndex]
      return { ...prev, [exId]: row }
    })
  }

  if (phase === 'summary') {
    return (
      <div className="flex min-h-screen flex-col px-4 pb-8 pt-6">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-2xl font-bold text-[#302f2b]">🎉 ¡Sesión completada!</p>
          <p className="mt-3 text-sm text-[#8f8e8b]">Tiempo total: {formatMmSs(elapsed)}</p>
          <p className="mt-1 text-sm text-[#8f8e8b]">
            Ejercicios completados: {completedCount} de {exercises.length}
          </p>
          <Link
            href="/blox/app"
            className="mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-[10px] bg-[#2a6b4a] text-base font-semibold text-white hover:bg-[#235a3e]"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 pb-8 pt-4">
      <Link
        href="/blox/app"
        className="inline-flex items-center gap-1 text-sm font-medium text-[#2a6b4a]"
      >
        ← Volver
      </Link>
      <header className="mt-3">
        <h1 className="text-lg font-bold text-[#302f2b]">
          {day.tabLabel} — {day.title}
        </h1>
        <p className="mt-1 text-sm text-[#8f8e8b]">{formatMmSs(elapsed)}</p>
      </header>

      <ul className="mt-6 space-y-3">
        {exercises.map((ex) => (
          <SessionExerciseCard
            key={ex.id}
            ex={ex}
            expanded={expandedId === ex.id}
            onToggleExpand={() => setExpandedId((id) => (id === ex.id ? null : ex.id))}
            checks={checks[ex.id] ?? []}
            onToggleSet={(i) => toggleSet(ex.id, i)}
            weight={weights[ex.id] ?? ''}
            onWeight={(v) => setWeights((w) => ({ ...w, [ex.id]: v }))}
            done={isExerciseDone(ex)}
          />
        ))}
      </ul>
    </div>
  )
}

function SessionExerciseCard({
  ex,
  expanded,
  onToggleExpand,
  checks,
  onToggleSet,
  weight,
  onWeight,
  done,
}: {
  ex: BloxAppExercise
  expanded: boolean
  onToggleExpand: () => void
  checks: boolean[]
  onToggleSet: (i: number) => void
  weight: string
  onWeight: (v: string) => void
  done: boolean
}) {
  const [restLeft, setRestLeft] = useState<number | null>(null)

  useEffect(() => {
    if (restLeft === null || restLeft <= 0) return
    const t = setInterval(() => setRestLeft((s) => (s !== null && s > 0 ? s - 1 : 0)), 1000)
    return () => clearInterval(t)
  }, [restLeft])

  const startRest = () => {
    if (ex.restSec <= 0) return
    setRestLeft(ex.restSec)
  }

  const restTotal = ex.restSec
  const restFillPct =
    restLeft !== null && restTotal > 0 ? Math.max(0, (restLeft / restTotal) * 100) : 0

  return (
    <li
      className={cn(
        'rounded-xl border border-[#edece7] bg-white transition-colors',
        done && 'opacity-90',
      )}
      style={{ borderRadius: 12 }}
    >
      <button
        type="button"
        onClick={onToggleExpand}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center" aria-hidden>
          {done ? (
            <span className="text-lg leading-none text-[#2a6b4a]">✅</span>
          ) : (
            <span className="text-lg leading-none text-[#8f8e8b]">☐</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn('font-semibold', done ? 'text-[#8f8e8b]' : 'text-[#302f2b]')}>{ex.name}</p>
          <p className="mt-0.5 text-[13px] text-[#8f8e8b]">{exerciseMetaLine(ex)}</p>
        </div>
        {expanded ? (
          <ChevronUp className="size-5 shrink-0 text-[#8f8e8b]" aria-hidden />
        ) : (
          <ChevronDown className="size-5 shrink-0 text-[#8f8e8b]" aria-hidden />
        )}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-[#edece7] px-4 pb-4 pt-3">
          <div className="flex flex-wrap gap-2">
            {checks.map((c, i) => (
              <label
                key={i}
                className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={c}
                  onChange={() => onToggleSet(i)}
                  className="size-4 rounded border-[#edece7] accent-[#2a6b4a]"
                />
                <span className={cn('text-[#302f2b]', c && 'text-[#8f8e8b] line-through')}>
                  Serie {i + 1}
                </span>
              </label>
            ))}
          </div>

          <div>
            <label className="text-sm font-medium text-[#302f2b]" htmlFor={`w-${ex.id}`}>
              Peso (kg):
            </label>
            <input
              id={`w-${ex.id}`}
              type="text"
              inputMode="decimal"
              value={weight}
              onChange={(e) => onWeight(e.target.value)}
              placeholder="—"
              className="mt-1 h-10 w-full rounded-[10px] border border-[#edece7] bg-white px-3 text-base text-[#302f2b] outline-none focus:border-[#2a6b4a]"
            />
          </div>

          {ex.notes ? (
            <p className="text-[13px] leading-snug text-[#5e5d5c]">
              <span className="font-semibold text-[#302f2b]">Notas: </span>
              {ex.notes}
            </p>
          ) : null}

          {ex.restSec > 0 ? (
            <div>
              {restLeft !== null && restLeft > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#2a6b4a]">Descanso: {restLeft}s</p>
                  <div className="h-2 overflow-hidden rounded-full bg-[#edece7]">
                    <div
                      className="h-full rounded-full bg-[#2a6b4a] transition-all duration-1000 ease-linear"
                      style={{ width: `${restFillPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startRest}
                  className="h-10 w-full rounded-[10px] border border-[#2a6b4a] bg-[#f4f9f4] text-sm font-semibold text-[#2a6b4a] hover:bg-[#e8f0e8]"
                >
                  Iniciar descanso ({ex.restSec}s)
                </button>
              )}
            </div>
          ) : null}
        </div>
      )}
    </li>
  )
}
