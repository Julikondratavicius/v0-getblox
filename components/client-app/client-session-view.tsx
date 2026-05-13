'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, ChevronLeft, Clock } from 'lucide-react'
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
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

function formatSetsReps(ex: RoutineExerciseRow): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets} series × ${ex.reps} reps`
  if (ex.sets && ex.time_seconds) return `${ex.sets} series × ${ex.time_seconds}seg`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

/** Extrae info de peso desde weight_kg o desde el texto de notas */
function extractWeight(ex: RoutineExerciseRow): { main: string; sub: string } | null {
  if (ex.weight_kg) {
    const rmMatch = ex.notes?.match(/(\d+(?:[.,]\d+)?)\s*%\s*RM/i)
    return { main: String(ex.weight_kg), sub: rmMatch ? `${rmMatch[1]}% RM` : 'kg' }
  }
  // "X% RM" en notas
  const rmMatch = ex.notes?.match(/(\d+(?:[.,]\d+)?)\s*%\s*RM/i)
  if (rmMatch) return { main: `${rmMatch[1]}%`, sub: 'RM' }
  // "X kg" en notas (sin weight_kg)
  const kgMatch = ex.notes?.match(/^(\d+(?:[.,]\d+)?)\s*kg/i)
  if (kgMatch) return { main: kgMatch[1]!, sub: 'kg' }
  return null
}

/** Nota limpia: quita la parte de peso/RM para no repetirla */
function cleanNote(ex: RoutineExerciseRow): string {
  if (!ex.notes) return ''
  return ex.notes
    .replace(/\d+(?:[.,]\d+)?\s*%\s*RM[^·]*/gi, '')
    .replace(/\d+(?:[.,]\d+)?\s*kg\b/gi, '')
    .replace(/^[\s·]+|[\s·]+$/g, '')
    .trim()
}

function getSectionAccent(name: string): { color: string; bg: string; emoji: string } {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm') || l.includes('movilidad'))
    return { color: '#d97706', bg: '#fef3c7', emoji: '🔥' }
  if (l.includes('estir') || l.includes('cool') || l.includes('flex') || l.includes('recuper'))
    return { color: '#64748b', bg: '#f1f5f9', emoji: '🧘' }
  if (l.includes('cardio') || l.includes('aerob'))
    return { color: '#dc2626', bg: '#fef2f2', emoji: '❤️' }
  if (l.includes('core') || l.includes('abdom') || l.includes('zona'))
    return { color: '#ea580c', bg: '#fff7ed', emoji: '🎯' }
  if (l.includes('conector') || l.includes('activ'))
    return { color: '#7c3aed', bg: '#f5f3ff', emoji: '🔗' }
  if (l.includes('balist') || l.includes('potencia') || l.includes('pliom'))
    return { color: '#ea580c', bg: '#fff7ed', emoji: '⚡' }
  if (l.includes('equilib') || l.includes('complement'))
    return { color: '#0891b2', bg: '#ecfeff', emoji: '⚖️' }
  return { color: '#16a34a', bg: '#f0fdf4', emoji: '💪' }
}

// ─── ExerciseCard ─────────────────────────────────────────────────────────────

function ExerciseCard({
  ex,
  index,
  done,
  onToggle,
}: {
  ex: RoutineExerciseRow
  index: number
  done: boolean
  onToggle: () => void
}) {
  const setsReps = formatSetsReps(ex)
  const weight   = extractWeight(ex)
  const note     = cleanNote(ex)
  const subtitle = [setsReps, note].filter(Boolean).join(' · ')

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-2xl border bg-white px-4 py-4 transition-all',
        done ? 'border-[#2a6b4a] opacity-60' : 'border-[#e8e7e2]',
      )}
    >
      {/* Badge numérico */}
      <div
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[14px] font-bold',
          done ? 'bg-[#2a6b4a] text-white' : 'bg-[#f0efe9] text-[#8f8e8b]',
        )}
      >
        {done ? <Check className="size-4" /> : index}
      </div>

      {/* Nombre + subtítulo */}
      <div className="min-w-0 flex-1">
        <p className={cn(
          'text-[15px] font-bold leading-snug',
          done ? 'text-[#8f8e8b] line-through' : 'text-[#1a1917]',
        )}>
          {ex.name}
        </p>
        {subtitle && (
          <p className="mt-0.5 text-[12px] leading-snug text-[#8f8e8b]">{subtitle}</p>
        )}
      </div>

      {/* Peso / % RM */}
      {weight && !done && (
        <div className="shrink-0 text-right">
          <p className="text-[18px] font-extrabold leading-none text-[#2a6b4a]">
            {weight.main}
            <span className="ml-0.5 text-[12px] font-semibold text-[#8f8e8b]">
              {weight.sub === 'kg' || weight.sub === 'RM' ? weight.sub : ''}
            </span>
          </p>
          {weight.sub !== 'kg' && weight.sub !== 'RM' && (
            <p className="text-[11px] font-semibold text-[#8f8e8b]">{weight.sub}</p>
          )}
        </div>
      )}

      {/* Botón de marcar — visible y dedicado */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={done ? 'Desmarcar ejercicio' : 'Marcar como hecho'}
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          done
            ? 'border-[#2a6b4a] bg-[#2a6b4a]'
            : 'border-[#d1d0cb] bg-white hover:border-[#2a6b4a]',
        )}
      >
        {done && <Check className="size-3.5 text-white" />}
      </button>
    </div>
  )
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
  const [elapsed, setElapsed] = useState(0)
  const [sessionStart] = useState(() => Date.now())
  const [rpe, setRpe] = useState<number | null>(null)
  const [comments, setComments] = useState('')

  const day = days[activeDayIndex]

  const allExercises = useMemo(
    () => (day ? day.sections.flatMap((s) => s.exercises) : []),
    [day],
  )

  const totalSeries = useMemo(
    () => allExercises.reduce((n, ex) => n + (ex.sets ?? 0), 0),
    [allExercises],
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
              weight_used: ex.weight_kg ?? null,
            })),
        }),
      })
    } catch { /* silencioso */ }
    setPhase('done')
  }

  // ─── Selección de día ──────────────────────────────────────────────────────
  if (phase === 'day-select') {
    return (
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-8">
        <h2 className="text-[20px] font-bold text-[#1a1917]">¿Qué día entrenás hoy?</h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">Seleccioná el día de tu rutina</p>
        <ul className="mt-6 space-y-2">
          {days.map((d, i) => {
            const exCount = d.sections.reduce((n, s) => n + s.exercises.length, 0)
            const serCount = d.sections.reduce((n, s) => n + s.exercises.reduce((m, e) => m + (e.sets ?? 0), 0), 0)
            return (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => { setActiveDayIndex(i); setChecks({}); setPhase('workout') }}
                  className="flex w-full items-center justify-between rounded-2xl border border-[#e8e7e2] bg-white px-5 py-4 text-left transition-colors hover:border-[#2a6b4a]"
                >
                  <div>
                    <p className="font-bold text-[#1a1917]">{d.name || `Día ${i + 1}`}</p>
                    <p className="text-[13px] text-[#8f8e8b]">
                      {exCount} ejercicios · {serCount} series
                    </p>
                  </div>
                  <span className="text-[#2a6b4a] font-bold">→</span>
                </button>
              </li>
            )
          })}
        </ul>
        <Link href={`/c/${clientToken}`} className="mt-auto pt-6 text-center text-sm text-[#8f8e8b]">
          ← Volver al inicio
        </Link>
      </div>
    )
  }

  // ─── RPE ───────────────────────────────────────────────────────────────────
  if (phase === 'rpe' || phase === 'saving') {
    return (
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-8">
        <h2 className="text-[20px] font-bold text-[#1a1917]">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
          {formatMmSs(elapsed)} · {doneCount}/{allExercises.length} ejercicios
        </p>

        <div className="mt-8">
          <p className="mb-3 text-sm font-semibold text-[#1a1917]">Esfuerzo percibido (RPE 1–10)</p>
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
                    : 'border-[#e8e7e2] bg-white text-[#1a1917] hover:border-[#2a6b4a]',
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
          <label className="text-sm font-semibold text-[#1a1917]">
            Comentario para tu entrenador (opcional)
          </label>
          <textarea
            className="mt-2 w-full rounded-xl border border-[#e8e7e2] bg-white px-4 py-3 text-[15px] text-[#1a1917] outline-none focus:border-[#2a6b4a]"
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
          className="mt-auto h-14 w-full rounded-2xl bg-[#2a6b4a] text-[16px] font-bold text-white disabled:opacity-60"
        >
          {phase === 'saving' ? 'Guardando...' : 'Terminar y guardar →'}
        </button>
        <button type="button" onClick={() => setPhase('workout')} className="mt-3 text-sm text-[#8f8e8b]">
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
        <p className="mt-4 text-[22px] font-bold text-[#1a1917]">¡Sesión registrada!</p>
        <p className="mt-2 text-[14px] text-[#8f8e8b]">
          {formatMmSs(elapsed)} · {doneCount} ejercicios{rpe ? ` · RPE ${rpe}/10` : ''}
        </p>
        <p className="mt-4 max-w-xs text-[13px] text-[#8f8e8b]">
          Tu entrenador ya puede ver tu progreso. ¡Buen trabajo!
        </p>
        <Link
          href={`/c/${clientToken}`}
          className="mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-2xl bg-[#2a6b4a] text-[15px] font-bold text-white"
        >
          Volver al inicio
        </Link>
        <Link href={`/c/${clientToken}/historial`} className="mt-3 text-[13px] font-semibold text-[#2a6b4a]">
          Ver mi historial →
        </Link>
      </div>
    )
  }

  // ─── Workout ───────────────────────────────────────────────────────────────
  let globalIndex = 0

  return (
    <div className="min-h-screen bg-[#f5f4f0] pb-32">
      {/* Header */}
      <div className="bg-[#f5f4f0] px-4 pb-3 pt-5">
        <div className="flex items-center justify-between">
          <Link
            href={`/c/${clientToken}/rutina`}
            className="flex size-9 items-center justify-center rounded-xl bg-white text-[#302f2b] shadow-sm"
          >
            <ChevronLeft className="size-5" />
          </Link>

          {/* Timer pill */}
          <div className="flex items-center gap-1.5 rounded-full bg-[#1a1917] px-4 py-1.5 text-white">
            <Clock className="size-3.5 opacity-70" />
            <span className="text-[14px] font-bold tabular-nums">{formatMmSs(elapsed)}</span>
          </div>
        </div>

        <div className="mt-4">
          <h1 className="text-[20px] font-extrabold leading-tight text-[#1a1917]">
            {day?.name || 'Entrenamiento de hoy'}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#8f8e8b]">
            {allExercises.length} ejercicios · {totalSeries} series
            {doneCount > 0 && (
              <span className="ml-2 font-semibold text-[#2a6b4a]">
                · {doneCount}/{allExercises.length} hechos
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Secciones */}
      <div className="space-y-6 px-4 pt-2">
        {day?.sections.map((section) => {
          const { color, bg, emoji } = getSectionAccent(section.name)
          return (
            <div key={section.id}>
              {/* Header de sección */}
              <div className="mb-2 flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                  style={{ background: bg, color }}
                >
                  {emoji} {section.name}
                </span>
              </div>

              {/* Cards de ejercicios */}
              <div className="space-y-2">
                {section.exercises.map((ex) => {
                  globalIndex++
                  const idx = globalIndex
                  return (
                    <ExerciseCard
                      key={ex.id}
                      ex={ex}
                      index={idx}
                      done={!!checks[ex.id]}
                      onToggle={() => toggleCheck(ex.id)}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* CTA sticky */}
      {doneCount > 0 && !allDone && (
        <div className="fixed bottom-[64px] left-0 right-0 border-t border-[#e8e7e2] bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            className="w-full rounded-2xl bg-[#2a6b4a] text-[15px] font-bold text-white"
            style={{ height: 52 }}
          >
            Terminar sesión ({doneCount}/{allExercises.length}) →
          </button>
        </div>
      )}
    </div>
  )
}
