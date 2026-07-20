'use client'

import * as React from 'react'
import { IconCircleCheck as CheckCircle2, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconClock as Clock } from '@tabler/icons-react'
import type { FullRoutine, RoutineExerciseRow } from '@/lib/supabase/routinesRepo'
import { cn } from '@/lib/utils'

type Phase = 'view' | 'session' | 'rpe' | 'done'

function getSectionMeta(name: string): { emoji: string; color: string } {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm')) return { emoji: '🔥', color: '#e85d2a' }
  if (l.includes('estiramiento') || l.includes('cool') || l.includes('flex') || l.includes('cierre')) return { emoji: '🧘', color: '#6b5ce7' }
  if (l.includes('cardio')) return { emoji: '❤️', color: '#e04a6b' }
  if (l.includes('core') || l.includes('abdom')) return { emoji: '🎯', color: '#d4a024' }
  return { emoji: '💪', color: '#2a6b4a' }
}

function formatSetsReps(ex: RoutineExerciseRow): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

function formatRest(ex: RoutineExerciseRow): string {
  if (ex.rest_text) return ex.rest_text
  if (ex.rest_seconds) return `${ex.rest_seconds}s`
  return ''
}

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function ShareRoutineView({ routine, token }: { routine: FullRoutine; token: string }) {
  const [activeDay, setActiveDay] = React.useState(0)
  const [phase, setPhase] = React.useState<Phase>('view')
  const [rpe, setRpe] = React.useState<number | null>(null)
  const [comments, setComments] = React.useState('')
  const [elapsed, setElapsed] = React.useState(0)
  const [sessionStart] = React.useState(() => Date.now())
  const [saving, setSaving] = React.useState(false)
  const [checks, setChecks] = React.useState<Record<string, boolean>>({})
  const [expandedEx, setExpandedEx] = React.useState<string | null>(null)

  // Timer
  React.useEffect(() => {
    if (phase !== 'session') return
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - sessionStart) / 1000)), 1000)
    return () => clearInterval(t)
  }, [phase, sessionStart])

  const { routine: r, days } = routine
  const day = days[activeDay]
  const allExercises = day
    ? day.sections.flatMap((s) =>
        s.exercises.map((e) => ({ ...e, sectionName: s.name })),
      )
    : []

  const doneCount = Object.values(checks).filter(Boolean).length
  const allDone = allExercises.length > 0 && doneCount === allExercises.length

  async function finishSession() {
    if (saving) return
    setSaving(true)
    try {
      const payload = {
        // Sin client_id real por ahora (share link sin auth) → usamos null-safe
        client_id: routine.assignedClientIds[0] ?? '00000000-0000-0000-0000-000000000001',
        routine_id: r.id,
        routine_day_id: day?.id ?? null,
        rpe,
        duration_minutes: Math.round(elapsed / 60),
        comments: comments.trim() || null,
        exercises_completed: allExercises
          .filter((e) => checks[e.id])
          .map((e) => ({ exercise_name: e.name, sets_done: e.sets ?? 1 })),
      }
      await fetch('/api/blox-app/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } catch {
      // Silencioso — la sesión se muestra igual
    } finally {
      setSaving(false)
      setPhase('done')
    }
  }

  // ─── DONE ─────────────────────────────────────────────────────────────────
  if (phase === 'done') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 py-12 text-center" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", background: '#FAFBF8' }}>
        <div className="text-5xl">🎉</div>
        <h1 className="mt-4 text-2xl font-bold text-[#0C0E0C]">¡Sesión registrada!</h1>
        <p className="mt-2 text-[15px] text-[#667069]">
          Tiempo: {formatMmSs(elapsed)} · {doneCount} ejercicios completados
          {rpe ? ` · RPE ${rpe}/10` : ''}
        </p>
        <p className="mt-6 max-w-xs text-sm text-[#667069]">
          Tu entrenador va a ver tu progreso. ¡Buen trabajo!
        </p>
        <button
          type="button"
          onClick={() => { setPhase('view'); setChecks({}); setRpe(null); setComments('') }}
          className="mt-8 h-12 w-full max-w-xs rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
        >
          Ver rutina de nuevo
        </button>
      </div>
    )
  }

  // ─── RPE INPUT ────────────────────────────────────────────────────────────
  if (phase === 'rpe') {
    return (
      <div className="flex min-h-[100dvh] flex-col px-5 py-10" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", background: '#FAFBF8' }}>
        <h2 className="text-xl font-bold text-[#0C0E0C]">¿Cómo te sentiste?</h2>
        <p className="mt-1 text-sm text-[#667069]">Tiempo total: {formatMmSs(elapsed)}</p>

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
                    : 'border-[#E7EAE6] bg-white text-[#0C0E0C] hover:border-[#2a6b4a]',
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
            Comentarios para tu entrenador (opcional)
          </label>
          <textarea
            className="mt-2 w-full rounded-xl border border-[#E7EAE6] bg-white px-4 py-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            rows={3}
            placeholder="Ej: Sentí la rodilla derecha..."
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>

        <button
          type="button"
          onClick={finishSession}
          disabled={saving}
          className="mt-auto h-14 w-full rounded-xl bg-[#2a6b4a] text-[16px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-60"
        >
          {saving ? 'Guardando...' : 'Finalizar sesión →'}
        </button>
        <button
          type="button"
          onClick={() => setPhase('session')}
          className="mt-3 inline-flex min-h-11 items-center text-sm text-[#667069]"
        >
          ← Volver a los ejercicios
        </button>
      </div>
    )
  }

  // ─── SESSION ──────────────────────────────────────────────────────────────
  if (phase === 'session') {
    return (
      <div className="min-h-[100dvh] px-4 pb-32 pt-5" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", background: '#FAFBF8' }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#0C0E0C]">
              {day ? (day.name || `Día ${activeDay + 1}`) : 'Sesión'}
            </h1>
            <p className="flex items-center gap-1 text-sm text-[#667069]">
              <Clock className="size-3.5" />
              {formatMmSs(elapsed)}
            </p>
          </div>
          <span className="text-sm font-semibold text-[#2a6b4a]">
            {doneCount}/{allExercises.length} hechos
          </span>
        </div>

        <ul className="mt-5 space-y-3">
          {allExercises.map((ex) => {
            const done = !!checks[ex.id]
            const expanded = expandedEx === ex.id
            const rest = formatRest(ex)
            return (
              <li
                key={ex.id}
                className={cn('rounded-xl border bg-white transition-colors', done ? 'border-[#2a6b4a]' : 'border-[#E7EAE6]')}
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                  onClick={() => setExpandedEx(expanded ? null : ex.id)}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setChecks((c) => ({ ...c, [ex.id]: !c[ex.id] }))
                    }}
                    className="shrink-0"
                    aria-label={done ? 'Marcar como pendiente' : 'Marcar como hecho'}
                  >
                    {done
                      ? <CheckCircle2 className="size-6 text-[#2a6b4a]" />
                      : <span className="flex size-6 items-center justify-center rounded-full border-2 border-[#E7EAE6]" />
                    }
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={cn('font-semibold', done ? 'text-[#667069] line-through' : 'text-[#0C0E0C]')}>{ex.name}</p>
                    <p className="text-[13px] text-[#667069]">
                      {formatSetsReps(ex)}{rest ? ` · ${rest} descanso` : ''}
                    </p>
                  </div>
                  {expanded ? <ChevronUp className="size-4 shrink-0 text-[#667069]" /> : <ChevronDown className="size-4 shrink-0 text-[#667069]" />}
                </button>
                {expanded && (ex.notes) && (
                  <div className="border-t border-[#E7EAE6] px-4 pb-3 pt-2">
                    <p className="text-[13px] leading-snug text-[#667069]">
                      <span className="font-semibold text-[#0C0E0C]">Nota: </span>{ex.notes}
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        <div
          className="fixed bottom-0 left-0 right-0 border-t border-[#E7EAE6] bg-white px-4 pt-3"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={() => setPhase('rpe')}
            disabled={doneCount === 0}
            className={cn(
              'h-14 w-full rounded-xl text-[16px] font-bold text-white transition-colors',
              allDone ? 'bg-[#2a6b4a] hover:bg-[#235a3e]' : 'bg-[#5dba84] hover:bg-[#4da870]',
              doneCount === 0 && 'opacity-40 cursor-not-allowed',
            )}
          >
            {allDone ? '¡Listo! Registrar sesión →' : `Terminar sesión (${doneCount}/${allExercises.length})`}
          </button>
        </div>
      </div>
    )
  }

  // ─── VIEW (rutina completa) ────────────────────────────────────────────────
  return (
    <div className="min-h-[100dvh] pb-8" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif", background: '#FAFBF8' }}>
      {/* Header */}
      <div className="bg-[#2a6b4a] px-5 pb-6 pt-8 text-white">
        <p className="text-[13px] font-medium uppercase tracking-widest opacity-70">Tu rutina</p>
        <h1 className="mt-1 text-2xl font-bold">{r.name}</h1>
        <p className="mt-1 text-[14px] opacity-75">
          {r.duration_weeks} semanas
        </p>
      </div>

      {/* Tabs de días */}
      {days.length > 1 && (
        <div className="overflow-x-auto border-b border-[#E7EAE6] bg-white px-4">
          <div className="flex min-w-min gap-1 py-1">
            {days.map((d, i) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDay(i)}
                className={cn(
                  'shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
                  i === activeDay
                    ? 'bg-[#f4f9f4] text-[#2a6b4a]'
                    : 'text-[#667069] hover:text-[#0C0E0C]',
                )}
              >
                {d.name || `Día ${i + 1}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Contenido del día */}
      <div className="px-4 pt-5">
        {day ? (
          <div className="space-y-6">
            {day.sections.map((section) => {
              const meta = getSectionMeta(section.name)
              return (
                <div key={section.id}>
                  <div className="mb-3 flex items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide"
                      style={{ background: `${meta.color}18`, color: meta.color }}
                    >
                      {meta.emoji} {section.name}
                    </span>
                  </div>
                  <ul className="space-y-2">
                    {section.exercises.map((ex) => (
                      <li
                        key={ex.id}
                        className="rounded-xl border border-[#E7EAE6] bg-white p-4"
                      >
                        <p className="font-semibold text-[#0C0E0C]">{ex.name}</p>
                        <p className="mt-0.5 text-[13px] text-[#667069]">
                          {formatSetsReps(ex)}
                          {formatRest(ex) ? ` · ${formatRest(ex)} descanso` : ''}
                        </p>
                        {ex.notes ? (
                          <p className="mt-2 text-[13px] leading-snug text-[#667069]">{ex.notes}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-[#667069]">Esta rutina no tiene días cargados aún.</p>
        )}
      </div>

      {/* CTA fijo */}
      {day && day.sections.some((s) => s.exercises.length > 0) && (
        <div
          className="fixed bottom-0 left-0 right-0 border-t border-[#E7EAE6] bg-white px-4 pt-3"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          <button
            type="button"
            onClick={() => setPhase('session')}
            className="h-14 w-full rounded-xl bg-[#2a6b4a] text-[16px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            Empezar entrenamiento →
          </button>
        </div>
      )}
    </div>
  )
}
