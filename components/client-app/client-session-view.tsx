'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, CheckCircle2, ChevronDown, ChevronUp, Clock } from 'lucide-react'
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

  // Estado por sección (completado o no)
  const [sectionDone, setSectionDone] = useState<Record<string, boolean>>({})

  // Estado por ejercicio expandido (para ver detalles)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [elapsed, setElapsed] = useState(0)
  const [sessionStart] = useState(() => Date.now())
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')

  const day = days[activeDayIndex]

  const allSections = useMemo(() => day?.sections ?? [], [day])
  const doneCount = useMemo(
    () => allSections.filter((s) => sectionDone[s.id]).length,
    [allSections, sectionDone],
  )
  const allDone = allSections.length > 0 && doneCount === allSections.length

  // Timer
  useEffect(() => {
    if (phase !== 'workout') return
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - sessionStart) / 1000)),
      1000,
    )
    return () => clearInterval(t)
  }, [phase, sessionStart])

  const toggleSection = useCallback((secId: string) => {
    setSectionDone((prev) => ({ ...prev, [secId]: !prev[secId] }))
  }, [])

  async function saveSession() {
    setPhase('saving')
    const completedExercises = allSections
      .filter((s) => sectionDone[s.id])
      .flatMap((s) => s.exercises)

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
          exercises_completed: completedExercises.map((ex) => ({
            exercise_name: ex.name,
            sets_done: ex.sets ?? 1,
            reps_done: ex.reps ?? ex.sets_reps_text ?? null,
            weight_used: null,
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
            const totalEx = d.sections.reduce((n, s) => n + s.exercises.length, 0)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveDayIndex(i)
                    setSectionDone({})
                    setPhase('workout')
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#edece7] bg-white px-5 py-4 text-left transition-colors hover:border-[#2a6b4a]"
                >
                  <div>
                    <p className="font-semibold text-[#302f2b]">{d.name || `Día ${i + 1}`}</p>
                    <p className="text-[13px] text-[#8f8e8b]">
                      {d.sections.length} bloques · {totalEx} ejercicios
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
    const completedEx = allSections
      .filter((s) => sectionDone[s.id])
      .flatMap((s) => s.exercises).length

    return (
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-8">
        <h2 className="text-[20px] font-bold text-[#302f2b]">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          Tiempo: {formatMmSs(elapsed)} · {doneCount}/{allSections.length} bloques
          {completedEx > 0 && ` · ${completedEx} ejercicios`}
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
          ← Volver a los bloques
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
          Tiempo: {formatMmSs(elapsed)} · {doneCount} {doneCount === 1 ? 'bloque' : 'bloques'}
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
    <div className="pb-36 pt-5">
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
        {/* Progreso de bloques */}
        <div className="flex items-center gap-1.5">
          {allSections.map((s) => (
            <div
              key={s.id}
              className="h-2 w-2 rounded-full transition-colors"
              style={{ backgroundColor: sectionDone[s.id] ? '#2a6b4a' : '#edece7' }}
            />
          ))}
          <span className="ml-1 text-[13px] font-semibold text-[#2a6b4a]">
            {doneCount}/{allSections.length}
          </span>
        </div>
      </div>

      {/* Secciones */}
      <div className="mt-5 space-y-4 px-4">
        {day?.sections.map((section) => {
          const { color, bg, emoji } = getSectionAccent(section.name)
          const done = !!sectionDone[section.id]

          return (
            <div
              key={section.id}
              className={cn(
                'overflow-hidden rounded-2xl border transition-all',
                done ? 'border-[#2a6b4a]' : 'border-[#edece7]',
              )}
              style={{ background: '#fff' }}
            >
              {/* Cabecera del bloque */}
              <div
                className="flex items-center gap-2 px-4 py-3"
                style={{
                  background: done ? 'rgba(42,107,74,0.07)' : bg,
                  borderLeft: `3px solid ${done ? '#2a6b4a' : color}`,
                }}
              >
                <span className="text-base leading-none">{done ? '✅' : emoji}</span>
                <span
                  className="flex-1 text-[13px] font-bold uppercase tracking-wide"
                  style={{ color: done ? '#2a6b4a' : '#302f2b' }}
                >
                  {section.name}
                </span>
                <span className="text-[11px] text-[#8f8e8b]">
                  {section.exercises.length} {section.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                </span>
              </div>

              {/* Lista de ejercicios (colapsable) */}
              {!done && (
                <div className="divide-y divide-[#f0efe9]">
                  {section.exercises.map((ex) => {
                    const expanded = expandedId === ex.id
                    return (
                      <div key={ex.id}>
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 px-4 py-3 text-left"
                          onClick={() => setExpandedId(expanded ? null : ex.id)}
                        >
                          {/* Dot acento */}
                          <div
                            className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: color, opacity: 0.65 }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-semibold text-[#302f2b]">{ex.name}</p>
                            <p className="text-[12px] text-[#8f8e8b]">{formatSetsReps(ex)}</p>
                          </div>
                          {(ex.notes || (ex.rest_seconds != null && ex.rest_seconds > 0)) && (
                            expanded
                              ? <ChevronUp className="size-4 shrink-0 text-[#8f8e8b]" />
                              : <ChevronDown className="size-4 shrink-0 text-[#8f8e8b]" />
                          )}
                        </button>

                        {expanded && (
                          <div className="space-y-1.5 border-t border-[#f0efe9] px-4 pb-3 pt-2">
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
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Botón completar bloque */}
              <div className={cn('px-4 py-3', !done && 'border-t border-[#f0efe9]')}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className={cn(
                    'flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-bold transition-all',
                    done
                      ? 'bg-[#f0faf4] text-[#2a6b4a]'
                      : 'bg-[#2a6b4a] text-white hover:bg-[#235a3e]',
                  )}
                >
                  {done ? (
                    <>
                      <CheckCircle2 className="size-4" />
                      Completado
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      Marcar bloque completo
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* CTA sticky — Finalizar */}
      <div className="fixed bottom-[64px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
        {allDone ? (
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            className="h-[52px] w-full rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            Finalizar entrenamiento 🎉
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <div className="mb-1 flex justify-between text-[11px] text-[#8f8e8b]">
                <span>Progreso</span>
                <span>{doneCount}/{allSections.length} bloques</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#edece7]">
                <div
                  className="h-full rounded-full bg-[#2a6b4a] transition-all"
                  style={{ width: allSections.length > 0 ? `${(doneCount / allSections.length) * 100}%` : '0%' }}
                />
              </div>
            </div>
            {doneCount > 0 && (
              <button
                type="button"
                onClick={() => setPhase('rpe')}
                className="shrink-0 rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
              >
                Terminar igual →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
