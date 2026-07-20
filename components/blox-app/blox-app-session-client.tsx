'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { IconCircleCheck as CheckCircle2, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconClock as Clock } from '@tabler/icons-react'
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

type Phase = 'workout' | 'rpe' | 'saving' | 'summary'

export function BloxAppSessionClient() {
  const day = getDayById(DEMO_TODAY_DAY_ID)
  const exercises = useMemo(() => (day ? flattenExercises(day) : []), [day])

  const [checks, setChecks] = useState<Record<string, boolean[]>>(() => initChecks(exercises))
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [sessionStarted] = useState(() => Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [phase, setPhase] = useState<Phase>('workout')
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')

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
    if (allDone && phase === 'workout') setPhase('rpe')
  }, [allDone, phase])

  async function saveSession() {
    setPhase('saving')
    try {
      const res = await fetch('/api/blox-app/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: '00000000-0000-0000-0000-000000000001',
          client_token: 'demotoken2026martinagarcia',
          rpe,
          duration_minutes: Math.round(elapsed / 60),
          comments: comments.trim() || null,
          exercises_completed: exercises
            .filter(isExerciseDone)
            .map((e) => ({
              exercise_name: e.name,
              sets_done: e.sets,
              reps_done: e.reps,
              weight_used: weights[e.id] || null,
            })),
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        console.error('[blox-app] saveSession error:', err)
      }
    } catch (err) {
      console.error('[blox-app] saveSession network error:', err)
    }
    setPhase('summary')
  }

  if (!day) return null

  const toggleSet = (exId: string, setIndex: number) => {
    setChecks((prev) => {
      const row = [...(prev[exId] ?? [])]
      row[setIndex] = !row[setIndex]
      return { ...prev, [exId]: row }
    })
  }

  // ── RPE Screen ──────────────────────────────────────────────────────────────
  if (phase === 'rpe' || phase === 'saving') {
    return (
      <div className="flex min-h-[100dvh] flex-col px-5 pb-10 pt-6">
        <h2 className="text-xl font-bold text-[#0C0E0C]">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-sm text-[#667069]">
          Tiempo: {formatMmSs(elapsed)} · {completedCount}/{exercises.length} ejercicios
        </p>

        <div className="mt-8">
          <p className="mb-3 text-sm font-semibold text-[#0C0E0C]">Esfuerzo percibido (RPE 1–10)</p>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRpe(n)}
                className={cn(
                  'flex h-12 w-full items-center justify-center rounded-xl border-2 text-lg font-bold transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.97]',
                  rpe === n
                    ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white'
                    : 'border-[#E7EAE6] bg-white text-[#0C0E0C]',
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-[#667069]">
            <span>Muy fácil</span>
            <span>Máximo esfuerzo</span>
          </div>
        </div>

        <div className="mt-6">
          <label className="text-sm font-semibold text-[#0C0E0C]">
            Comentario para tu entrenador (opcional)
          </label>
          <textarea
            className="mt-2 w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            rows={3}
            placeholder="Ej: Me cansé más de lo habitual en el press..."
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={saveSession}
          disabled={phase === 'saving'}
          className="mt-auto h-14 w-full rounded-xl bg-[#2a6b4a] text-[16px] font-bold text-white disabled:opacity-60"
        >
          {phase === 'saving' ? 'Guardando...' : 'Terminar y guardar →'}
        </button>
        <button
          type="button"
          onClick={() => setPhase('workout')}
          className="mt-3 inline-flex min-h-11 items-center text-sm text-[#667069]"
        >
          ← Volver a los ejercicios
        </button>
      </div>
    )
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  if (phase === 'summary') {
    return (
      <div className="flex min-h-[100dvh] flex-col px-4 pb-8 pt-6">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-4xl">🎉</p>
          <p className="mt-3 text-2xl font-bold text-[#0C0E0C]">¡Sesión registrada!</p>
          <p className="mt-2 text-sm text-[#667069]">Tiempo total: {formatMmSs(elapsed)}</p>
          <p className="mt-1 text-sm text-[#667069]">
            {completedCount} de {exercises.length} ejercicios completados
            {rpe ? ` · RPE ${rpe}/10` : ''}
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

  // ── Workout ──────────────────────────────────────────────────────────────
  return (
    <div className="px-4 pb-28 pt-4">
      <Link href="/blox/app" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[#2a6b4a]">
        ← Volver
      </Link>
      <header className="mt-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-[#0C0E0C]">
            {day.tabLabel} — {day.title}
          </h1>
          <p className="flex items-center gap-1 mt-0.5 text-sm text-[#667069]">
            <Clock className="size-3.5" />
            {formatMmSs(elapsed)}
          </p>
        </div>
        <span className="text-sm font-semibold text-[#2a6b4a]">
          {completedCount}/{exercises.length}
        </span>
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

      {/* CTA fijo para terminar antes de completar todo */}
      {completedCount > 0 && !allDone && (
        <div
          className="fixed bottom-0 left-0 right-0 border-t border-[#E7EAE6] bg-white px-4 pt-3"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            className="h-12 w-full rounded-xl bg-[#5dba84] text-[15px] font-bold text-white"
          >
            Terminar sesión ({completedCount}/{exercises.length}) →
          </button>
        </div>
      )}
    </div>
  )
}

function SessionExerciseCard({
  ex, expanded, onToggleExpand, checks, onToggleSet, weight, onWeight, done,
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

  const restTotal = ex.restSec
  const restFillPct =
    restLeft !== null && restTotal > 0 ? Math.max(0, (restLeft / restTotal) * 100) : 0

  return (
    <li className={cn('rounded-xl border bg-white transition-colors', done ? 'border-[#2a6b4a]' : 'border-[#E7EAE6]')} style={{ borderRadius: 12 }}>
      <button type="button" onClick={onToggleExpand} className="flex w-full items-start gap-3 p-4 text-left">
        <span className="mt-0.5 shrink-0" aria-hidden>
          {done
            ? <CheckCircle2 className="size-6 text-[#2a6b4a]" />
            : <span className="flex size-6 items-center justify-center rounded-full border-2 border-[#E7EAE6]" />
          }
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn('font-semibold', done ? 'text-[#667069] line-through' : 'text-[#0C0E0C]')}>{ex.name}</p>
          <p className="mt-0.5 text-[13px] text-[#667069]">{exerciseMetaLine(ex)}</p>
        </div>
        {expanded ? <ChevronUp className="size-5 shrink-0 text-[#667069]" aria-hidden /> : <ChevronDown className="size-5 shrink-0 text-[#667069]" aria-hidden />}
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-[#E7EAE6] px-4 pb-4 pt-3">
          <div className="flex flex-wrap gap-2">
            {checks.map((c, i) => (
              <label key={i} className="flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#E7EAE6] bg-[#FAFBF8] px-3 py-2 text-sm">
                <input type="checkbox" checked={c} onChange={() => onToggleSet(i)} className="size-4 rounded border-[#E7EAE6] accent-[#2a6b4a]" />
                <span className={cn('text-[#0C0E0C]', c && 'text-[#667069] line-through')}>Serie {i + 1}</span>
              </label>
            ))}
          </div>
          <div>
            <label className="text-sm font-medium text-[#0C0E0C]" htmlFor={`w-${ex.id}`}>Peso (kg):</label>
            <input id={`w-${ex.id}`} type="text" inputMode="decimal" value={weight} onChange={(e) => onWeight(e.target.value)} placeholder="—" className="mt-1 h-11 w-full rounded-[10px] border border-[#E7EAE6] bg-white px-3 text-base text-[#0C0E0C] outline-none focus:border-[#2a6b4a]" />
          </div>
          {ex.notes && <p className="text-[13px] leading-snug text-[#667069]"><span className="font-semibold text-[#0C0E0C]">Notas: </span>{ex.notes}</p>}
          {ex.restSec > 0 && (
            <div>
              {restLeft !== null && restLeft > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#2a6b4a]">Descanso: {restLeft}s</p>
                  <div className="h-2 overflow-hidden rounded-full bg-[#E7EAE6]">
                    <div
                      className="h-full origin-left rounded-full bg-[#2a6b4a] transition-transform duration-1000 ease-linear"
                      style={{ transform: `scaleX(${restFillPct / 100})` }}
                    />
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setRestLeft(ex.restSec)} className="h-11 w-full rounded-[10px] border border-[#2a6b4a] bg-[#f4f9f4] text-sm font-semibold text-[#2a6b4a] hover:bg-[#e8f0e8]">
                  Iniciar descanso ({ex.restSec}s)
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  )
}
