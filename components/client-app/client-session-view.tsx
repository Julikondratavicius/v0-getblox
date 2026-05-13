'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, ChevronDown, ChevronUp, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { RoutineDayRow, RoutineSectionRow, RoutineExerciseRow } from '@/lib/supabase/routinesRepo'

type DayWithSections = RoutineDayRow & {
  sections: Array<RoutineSectionRow & { exercises: RoutineExerciseRow[] }>
}

type Phase = 'day-select' | 'workout' | 'rpe' | 'saving' | 'done'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatSetsReps(ex: RoutineExerciseRow): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets && ex.time_seconds) return `${ex.sets}×${ex.time_seconds}seg`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

function getSectionAccent(name: string): { color: string; bg: string; emoji: string } {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm') || l.includes('movilidad'))
    return { color: '#d97706', bg: 'rgba(217,119,6,0.08)', emoji: '🔥' }
  if (l.includes('estir') || l.includes('cool') || l.includes('flex') || l.includes('recuper'))
    return { color: '#64748b', bg: 'rgba(100,116,139,0.08)', emoji: '🧘' }
  if (l.includes('cardio') || l.includes('aerob'))
    return { color: '#dc2626', bg: 'rgba(220,38,38,0.08)', emoji: '❤️' }
  if (l.includes('core') || l.includes('abdom') || l.includes('zona'))
    return { color: '#ea580c', bg: 'rgba(234,88,12,0.08)', emoji: '🎯' }
  if (l.includes('conector') || l.includes('activ'))
    return { color: '#7c3aed', bg: 'rgba(124,58,237,0.08)', emoji: '🔗' }
  if (l.includes('balist') || l.includes('potencia') || l.includes('pliom'))
    return { color: '#ea580c', bg: 'rgba(234,88,12,0.08)', emoji: '⚡' }
  if (l.includes('equilib') || l.includes('complement'))
    return { color: '#0891b2', bg: 'rgba(8,145,178,0.08)', emoji: '⚖️' }
  return { color: '#16a34a', bg: 'rgba(22,163,74,0.08)', emoji: '💪' }
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function ClientSessionView({
  clientId,
  clientToken,
  routineId,
  days,
}: {
  clientId: string
  clientToken: string
  routineId: string
  days: DayWithSections[]
}) {
  const [phase, setPhase] = useState<Phase>(days.length > 1 ? 'day-select' : 'workout')
  const [activeDayIndex, setActiveDayIndex] = useState(0)
  const [checks, setChecks] = useState<Record<string, boolean>>({})
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [weights, setWeights] = useState<Record<string, string>>({})
  const [elapsed, setElapsed] = useState(0)
  const [sessionStart] = useState(() => Date.now())
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')

  const day = days[activeDayIndex]

  const allExercises = useMemo(
    () => (day ? day.sections.flatMap((s) => s.exercises) : []),
    [day],
  )

  const doneCount = useMemo(
    () => allExercises.filter((ex) => checks[ex.id]).length,
    [allExercises, checks],
  )

  const allDone = allExercises.length > 0 && doneCount === allExercises.length

  // Timer
  useEffect(() => {
    if (phase !== 'workout') return
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStart) / 1000)),
      1000,
    )
    return () => clearInterval(t)
  }, [phase, sessionStart])

  // Auto-avanzar a RPE cuando todos completos
  useEffect(() => {
    if (allDone && phase === 'workout') setPhase('rpe')
  }, [allDone, phase])

  const toggleCheck = useCallback((exId: string) => {
    setChecks((c) => ({ ...c, [exId]: !c[exId] }))
  }, [])

  async function saveSession() {
    setPhase('saving')
    try {
      await fetch('/api/blox-app/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          routine_id: routineId,
          routine_day_id: day?.id ?? null,
          rpe,
          duration_minutes: Math.round(elapsed / 60),
          comments: comments.trim() || null,
          exercises_completed: allExercises
            .filter((ex) => checks[ex.id])
            .map((ex) => ({
              exercise_name: ex.name,
              sets_done: ex.sets ?? 1,
              reps_done: ex.reps ?? ex.sets_reps_text ?? null,
              weight_used: weights[ex.id] || null,
            })),
        }),
      })
    } catch {
      // Silencioso — mostramos resumen igual
    }
    setPhase('done')
  }

  // ─── Selección de día ──────────────────────────────────────────────────────
  if (phase === 'day-select') {
    return (
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-8">
        <h2 className="text-[20px] font-bold text-[#302f2b]">¿Qué día entrenás hoy?</h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">Seleccioná el día de tu rutina</p>

        <ul className="mt-6 space-y-2">
          {days.map((d, i) => {
            const exCount = d.sections.reduce((n, s) => n + s.exercises.length, 0)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDayIndex(i)
                    setChecks({})
                    setPhase('workout')
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#edece7] bg-white px-5 py-4 text-left transition-colors hover:border-[#2a6b4a]"
                >
                  <div>
                    <p className="font-semibold text-[#302f2b]">{d.name || `Día ${i + 1}`}</p>
                    <p className="text-[13px] text-[#8f8e8b]">
                      {d.sections.length} bloques · {exCount} ejercicios
                    </p>
                  </div>
                  <span className="text-[#2a6b4a]">→</span>
                </button>
              </li>
            )
          })}
        </ul>

        <Link
          href={`/c/${clientToken}`}
          className="mt-auto pt-6 text-center text-sm text-[#8f8e8b]"
        >
          ← Volver al inicio
        </Link>
      </div>
    )
  }

  // ─── RPE ───────────────────────────────────────────────────────────────────
  if (phase === 'rpe' || phase === 'saving') {
    return (
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-8">
        <h2 className="text-[20px] font-bold text-[#302f2b]">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          Tiempo: {formatMmSs(elapsed)} · {doneCount}/{allExercises.length} ejercicios
        </p>

        <div className="mt-8">
          <p className="mb-3 text-sm font-semibold text-[#302f2b]">Esfuerzo percibido (RPE 1–10)</p>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRpe(n)}
                className={cn(
                  'flex h-12 w-full items-center justify-center rounded-xl border-2 text-lg font-bold transition-all',
                  rpe === n
                    ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white'
                    : 'border-[#edece7] bg-white text-[#302f2b] hover:border-[#2a6b4a]',
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-[#8f8e8b]">
            <span>Muy fácil</span>
            <span>Máximo esfuerzo</span>
          </div>
        </div>

        <div className="mt-6">
          <label className="text-sm font-semibold text-[#302f2b]">
            Comentario para tu entrenador (opcional)
          </label>
          <textarea
            className="mt-2 w-full rounded-xl border border-[#edece7] bg-white px-4 py-3 text-[15px] text-[#302f2b] outline-none focus:border-[#2a6b4a]"
            rows={3}
            placeholder="Ej: Me cansé más de lo habitual en las sentadillas..."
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
          className="mt-3 text-sm text-[#8f8e8b]"
        >
          ← Volver a los ejercicios
        </button>
      </div>
    )
  }

  // ─── Done ──────────────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-5xl">🎉</p>
        <p className="mt-4 text-[22px] font-bold text-[#302f2b]">¡Sesión registrada!</p>
        <p className="mt-2 text-[14px] text-[#8f8e8b]">
          Tiempo: {formatMmSs(elapsed)} · {doneCount} ejercicios
          {rpe ? ` · RPE ${rpe}/10` : ''}
        </p>
        <p className="mt-4 max-w-xs text-[13px] text-[#8f8e8b]">
          Tu entrenador ya puede ver tu progreso. ¡Buen trabajo!
        </p>
        <Link
          href={`/c/${clientToken}`}
          className="mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
        >
          Volver al inicio
        </Link>
        <Link
          href={`/c/${clientToken}/historial`}
          className="mt-3 text-[13px] font-semibold text-[#2a6b4a]"
        >
          Ver mi historial →
        </Link>
      </div>
    )
  }

  // ─── Workout ───────────────────────────────────────────────────────────────
  return (
    <div className="pb-32 pt-5">
      {/* Header */}
      <div className="flex items-center justify-between px-4">
        <div>
          <h1 className="text-[17px] font-bold text-[#302f2b]">
            {day?.name || 'Entrenamiento de hoy'}
          </h1>
          <p className="flex items-center gap-1 text-[13px] text-[#8f8e8b]">
            <Clock className="size-3.5" />
            {formatMmSs(elapsed)}
          </p>
        </div>
        <span className="text-[13px] font-semibold text-[#2a6b4a]">
          {doneCount}/{allExercises.length}
        </span>
      </div>

      {/* Ejercicios agrupados por sección */}
      <div className="mt-4 space-y-4 px-4">
        {day?.sections.map((section) => {
          const { color, bg, emoji } = getSectionAccent(section.name)
          return (
            <div key={section.id} className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
              {/* Cabecera del bloque */}
              <div
                className="flex items-center gap-2 px-4 py-3"
                style={{ background: bg, borderLeft: `3px solid ${color}` }}
              >
                <span className="text-base leading-none">{emoji}</span>
                <span className="flex-1 text-[13px] font-bold uppercase tracking-wide text-[#302f2b]">
                  {section.name}
                </span>
                <span className="text-[11px] text-[#8f8e8b]">
                  {section.exercises.filter((ex) => checks[ex.id]).length}/{section.exercises.length}
                </span>
              </div>

              {/* Ejercicios */}
              <ul className="divide-y divide-[#f0efe9]">
                {section.exercises.map((ex) => {
                  const done = !!checks[ex.id]
                  const expanded = expandedId === ex.id
                  return (
                    <li key={ex.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 px-4 py-3 text-left"
                        onClick={() => setExpandedId(expanded ? null : ex.id)}
                      >
                        {/* Checkbox */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleCheck(ex.id)
                          }}
                          className="shrink-0"
                          aria-label={done ? 'Marcar pendiente' : 'Marcar hecho'}
                        >
                          {done ? (
                            <CheckCircle2 className="size-6 text-[#2a6b4a]" />
                          ) : (
                            <span
                              className="flex size-6 items-center justify-center rounded-full border-2"
                              style={{ borderColor: color, opacity: 0.5 }}
                            />
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className={cn(
                            'text-[14px] font-semibold leading-snug',
                            done ? 'text-[#8f8e8b] line-through' : 'text-[#302f2b]',
                          )}>
                            {ex.name}
                          </p>
                          <p className="text-[12px] text-[#8f8e8b]">{formatSetsReps(ex)}</p>
                        </div>

                        {(ex.notes || (ex.rest_seconds != null && ex.rest_seconds > 0)) && (
                          expanded
                            ? <ChevronUp className="size-4 shrink-0 text-[#8f8e8b]" />
                            : <ChevronDown className="size-4 shrink-0 text-[#8f8e8b]" />
                        )}
                      </button>

                      {expanded && (
                        <div className="space-y-3 border-t border-[#f0efe9] px-4 pb-4 pt-3">
                          <div>
                            <label
                              className="text-[12px] font-semibold text-[#302f2b]"
                              htmlFor={`w-${ex.id}`}
                            >
                              Peso usado (kg)
                            </label>
                            <input
                              id={`w-${ex.id}`}
                              type="text"
                              inputMode="decimal"
                              value={weights[ex.id] ?? ''}
                              onChange={(e) =>
                                setWeights((w) => ({ ...w, [ex.id]: e.target.value }))
                              }
                              placeholder="—"
                              className="mt-1 h-10 w-full rounded-[10px] border border-[#edece7] bg-white px-3 text-[15px] text-[#302f2b] outline-none focus:border-[#2a6b4a]"
                            />
                          </div>
                          {ex.notes && (
                            <p className="text-[12px] leading-snug text-[#5e5d5c]">
                              <span className="font-semibold text-[#302f2b]">Nota: </span>
                              {ex.notes}
                            </p>
                          )}
                          {ex.rest_seconds != null && ex.rest_seconds > 0 && (
                            <p className="text-[12px] text-[#8f8e8b]">
                              Descanso: {ex.rest_seconds}s
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>

      {/* CTA sticky */}
      {doneCount > 0 && !allDone && (
        <div className="fixed bottom-[64px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            className="w-full rounded-xl bg-[#5dba84] text-[15px] font-bold text-white"
            style={{ height: 52 }}
          >
            Terminar sesión ({doneCount}/{allExercises.length}) →
          </button>
        </div>
      )}
    </div>
  )
}
