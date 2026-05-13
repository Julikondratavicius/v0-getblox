'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, Clock, Play } from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Exercise = {
  name: string
  setsDisplay: string
  muscleGroup?: string
  modifier?: string
  note?: string
  video?: string
}

type Section = {
  id: string
  name: string
  emoji: string
  accent: string
  accentBg: string
  series?: number
  rest?: string
  note?: string
  exercises: Exercise[]
}

// ─── Datos del entrenamiento ──────────────────────────────────────────────────

const WORKOUT: { day: string; date: string; sections: Section[] } = {
  day: 'Miércoles',
  date: '13 de mayo',
  sections: [
    {
      id: 'calentamiento',
      name: 'Calentamiento',
      emoji: '🔥',
      accent: '#d97706',
      accentBg: '#fef3c7',
      note: '1° correctivos del pizarrón LMF · Movilidad articular ×2 vueltas',
      exercises: [
        { name: 'Correctivos LMF', setsDisplay: '5 min', muscleGroup: 'Activación general', note: 'Ver pizarrón' },
        { name: 'Rotación cervical', setsDisplay: '×2 vueltas', muscleGroup: 'Cuello / Movilidad', note: '8 rep c/lado — lento y controlado' },
        { name: 'Péndulo de hombros', setsDisplay: '×2 vueltas', muscleGroup: 'Hombros / Movilidad', note: '10 círculos c/lado' },
        { name: 'Rotación de tronco parado', setsDisplay: '×2 vueltas', muscleGroup: 'Columna torácica / Core', note: '10 rep c/lado' },
        { name: 'Círculos de cadera', setsDisplay: '×2 vueltas', muscleGroup: 'Cadera / Glúteos', note: '10 círculos c/lado' },
        { name: 'Bisagra de cadera', setsDisplay: '×2 vueltas', muscleGroup: 'Isquiotibiales / Glúteos', note: '10 rep — empuje de caderas atrás' },
        { name: 'Sentadilla profunda con agarre', setsDisplay: '×2 vueltas', muscleGroup: 'Tobillo / Cadera', note: '10 rep — talones en suelo' },
        { name: 'Lunge con rotación torácica', setsDisplay: '×2 vueltas', muscleGroup: 'Flexores cadera / Torácica', note: '8 rep c/lado' },
        { name: 'Movilidad de tobillo en pared', setsDisplay: '×2 vueltas', muscleGroup: 'Tobillo / Pantorrilla', note: '10 rep c/lado' },
      ],
    },
    {
      id: 'conectores',
      name: 'Conectores',
      emoji: '🔗',
      accent: '#7c3aed',
      accentBg: '#f5f3ff',
      series: 3,
      note: 'Al final solo 1 vez',
      exercises: [
        { name: 'Plancha frontal', setsDisplay: '30 seg', muscleGroup: 'Core anterior' },
        { name: 'Plancha lateral', setsDisplay: '30 seg', muscleGroup: 'Oblicuos / Core lateral', modifier: 'c/lado' },
        { name: 'Lumbares', setsDisplay: '30 seg', muscleGroup: 'Lumbar / Core posterior' },
        { name: 'Cuadrupedia isométrica', setsDisplay: '30 seg', muscleGroup: 'Core estabilizador', note: 'Con disco 15 kg' },
      ],
    },
    {
      id: 'balistico',
      name: 'Balístico',
      emoji: '⚡',
      accent: '#ea580c',
      accentBg: '#fff7ed',
      series: 3,
      rest: '2–3 min',
      exercises: [
        { name: 'COD Wall Drills', setsDisplay: '3 × 3 rep', muscleGroup: 'Cadena posterior', modifier: 'c/lado', video: 'https://youtu.be/0Pu2hQm7Iiw?si=6Q9wlvWr83dNYggs' },
        { name: 'Caídas extensión tijera + empuje lateral', setsDisplay: '3 × 3 rep', muscleGroup: 'Cadena cinética / COD', modifier: 'c/lado' },
      ],
    },
    {
      id: 'principal',
      name: 'Principal',
      emoji: '💪',
      accent: '#16a34a',
      accentBg: '#f0fdf4',
      series: 4,
      rest: '3 min',
      exercises: [
        { name: 'Sentadilla búlgara', setsDisplay: '4 × 3 rep', muscleGroup: 'Cuádriceps / Glúteos', modifier: 'c/pp', note: '30% RM Sentadilla' },
        { name: 'Wall Drills COD', setsDisplay: '4 × 3 rep', muscleGroup: 'Cadena posterior', modifier: 'c/pp', video: 'https://youtube.com/shorts/ZAn4YrFZDEQ?si=JHQpe4xF3IWni7hu' },
        { name: 'Remo parado', setsDisplay: '4 × 5 rep', muscleGroup: 'Dorsales / Bíceps', modifier: 'c/barra' },
        { name: 'Lanzamientos cubierta', setsDisplay: '4 × 3 rep', muscleGroup: 'Core / Explosividad', note: 'Hacia abajo' },
      ],
    },
    {
      id: 'equilibrador',
      name: 'Equilibrador',
      emoji: '⚖️',
      accent: '#0891b2',
      accentBg: '#ecfeff',
      series: 4,
      rest: '3 min',
      exercises: [
        { name: 'Press hombros', setsDisplay: '4 × 5 rep', muscleGroup: 'Deltoides / Tríceps', modifier: 'c/barra' },
        { name: 'Hip Thrust 1 pierna', setsDisplay: '4 × 6 rep', muscleGroup: 'Glúteos / Core', modifier: 'c/pp' },
        { name: 'Curl de bíceps', setsDisplay: '4 × 8 rep', muscleGroup: 'Bíceps / Braquial', modifier: 'c/barra' },
      ],
    },
    {
      id: 'cardio',
      name: 'Cardio',
      emoji: '❤️',
      accent: '#dc2626',
      accentBg: '#fef2f2',
      series: 7,
      exercises: [
        { name: 'Battle Rope', setsDisplay: '7 × 15 seg', muscleGroup: 'Hombros / Core', note: 'Hacer variantes', video: 'https://youtube.com/shorts/ShV0PUKMtxY?si=1ZLwRwDrI6Pf5Svi' },
        { name: 'Trote en el lugar', setsDisplay: '7 × 45 seg', muscleGroup: 'Cardiovascular' },
      ],
    },
    {
      id: 'zona-media',
      name: 'Zona Media',
      emoji: '🎯',
      accent: '#d97706',
      accentBg: '#fef3c7',
      series: 4,
      exercises: [
        { name: 'Ejercicios zona media', setsDisplay: '4 × 30 pasos', muscleGroup: 'Core completo' },
      ],
    },
    {
      id: 'recuperacion',
      name: 'Recuperación',
      emoji: '🧘',
      accent: '#64748b',
      accentBg: '#f1f5f9',
      note: 'Máx. 10 min de rolo / stick / pelota',
      exercises: [
        { name: 'Movilidad general', setsDisplay: '2× lento', muscleGroup: 'Cadera / Hombros' },
        { name: 'Stretching', setsDisplay: '1 min c/ejercicio', muscleGroup: 'Cuerpo completo' },
        { name: 'Respiración', setsDisplay: '×3', muscleGroup: 'Sistema nervioso', note: 'Inhala 6s · Sostener 4s · Exhala 10s' },
      ],
    },
  ],
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatMmSs(totalSec: number) {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

/** Extrae porcentaje de RM desde la nota */
function extractRM(note?: string): string | null {
  if (!note) return null
  const m = note.match(/(\d+(?:[.,]\d+)?)\s*%\s*RM/i)
  return m ? `${m[1]}% RM` : null
}

/** Nota sin la parte de RM */
function cleanNote(note?: string): string {
  if (!note) return ''
  return note.replace(/\d+(?:[.,]\d+)?\s*%\s*RM[^·]*/gi, '').replace(/^[\s·]+|[\s·]+$/g, '').trim()
}

// ─── Página ───────────────────────────────────────────────────────────────────

export default function CaranchosPage() {
  const allExercises = WORKOUT.sections.flatMap((s) => s.exercises)
  const totalSeries  = WORKOUT.sections.reduce((n, s) => n + (s.series ?? 0), 0)

  const [checks,  setChecks]  = useState<Record<string, boolean>>({})
  const [elapsed, setElapsed] = useState(0)
  const [started, setStarted] = useState(false)
  const [done,    setDone]    = useState(false)

  const doneCount = allExercises.filter((_, i) => checks[String(i)]).length
  const allDone   = doneCount === allExercises.length

  const toggle = (idx: number) => {
    if (!started) setStarted(true)
    setChecks((c) => ({ ...c, [String(idx)]: !c[String(idx)] }))
  }

  if (done) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f4f0] px-6 text-center">
        <p className="text-5xl">🎉</p>
        <p className="mt-4 text-[22px] font-bold text-[#1a1917]">¡Entrenamiento completado!</p>
        <p className="mt-2 text-[14px] text-[#8f8e8b]">
          {doneCount} ejercicios · Club Los Caranchos
        </p>
        <button
          type="button"
          onClick={() => { setChecks({}); setDone(false); setStarted(false) }}
          className="mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-2xl bg-[#2a6b4a] text-[15px] font-bold text-white"
        >
          Volver al inicio
        </button>
      </div>
    )
  }

  let globalIdx = -1

  return (
    <div className="min-h-screen bg-[#f5f4f0] pb-32">
      {/* Header */}
      <div className="bg-[#f5f4f0] px-4 pb-3 pt-5">
        <div className="flex items-center justify-between">
          <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#302f2b] shadow-sm">
            <ChevronLeft className="size-5" />
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-[#1a1917] px-4 py-1.5 text-white">
            <Clock className="size-3.5 opacity-70" />
            <TimerDisplay started={started} />
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#8f8e8b]">
            Club Los Caranchos · {WORKOUT.day} {WORKOUT.date}
          </p>
          <h1 className="mt-1 text-[20px] font-extrabold leading-tight text-[#1a1917]">
            Rutina de hoy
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
        {WORKOUT.sections.map((section) => (
          <div key={section.id}>
            {/* Header de sección */}
            <div className="mb-2 flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
                style={{ background: section.accentBg, color: section.accent }}
              >
                {section.emoji} {section.name}
              </span>
              {section.series && (
                <span className="text-[11px] text-[#8f8e8b]">{section.series} series</span>
              )}
              {section.rest && (
                <span className="text-[11px] text-[#8f8e8b]">· pausa {section.rest}</span>
              )}
            </div>
            {section.note && (
              <p className="mb-2 text-[11px] italic text-[#a8a7a3]">{section.note}</p>
            )}

            {/* Cards de ejercicios */}
            <div className="space-y-2">
              {section.exercises.map((ex) => {
                globalIdx++
                const idx     = globalIdx
                const isDone  = !!checks[String(idx)]
                const rm      = extractRM(ex.note)
                const noteClean = cleanNote(ex.note)
                const subtitle  = [
                  ex.setsDisplay,
                  ex.modifier,
                  noteClean,
                ].filter(Boolean).join(' · ')

                return (
                  <div
                    key={idx}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border bg-white px-4 py-4 transition-all',
                      isDone ? 'border-[#2a6b4a] opacity-60' : 'border-[#e8e7e2]',
                    )}
                  >
                    {/* Número badge */}
                    <div
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-[10px] text-[14px] font-bold',
                        isDone ? 'bg-[#2a6b4a] text-white' : 'bg-[#f0efe9] text-[#8f8e8b]',
                      )}
                    >
                      {isDone ? <Check className="size-4" /> : idx + 1}
                    </div>

                    {/* Nombre + subtítulo */}
                    <div className="min-w-0 flex-1">
                      <p className={cn(
                        'text-[15px] font-bold leading-snug',
                        isDone ? 'text-[#8f8e8b] line-through' : 'text-[#1a1917]',
                      )}>
                        {ex.name}
                      </p>
                      {subtitle && (
                        <p className="mt-0.5 text-[12px] leading-snug text-[#8f8e8b]">
                          {subtitle}
                        </p>
                      )}
                    </div>

                    {/* RM / video */}
                    <div className="flex shrink-0 items-center gap-2">
                      {rm && !isDone && (
                        <div className="text-right">
                          <p className="text-[13px] font-extrabold leading-none text-[#2a6b4a]">
                            {rm}
                          </p>
                        </div>
                      )}
                      {ex.video && (
                        <a
                          href={ex.video}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex size-7 items-center justify-center rounded-lg border border-[#e8e7e2] bg-[#fafaf8] text-[#8f8e8b]"
                        >
                          <Play className="size-3.5" fill="currentColor" />
                        </a>
                      )}
                    </div>

                    {/* Botón de marcar — visible y dedicado */}
                    <button
                      type="button"
                      onClick={() => toggle(idx)}
                      aria-label={isDone ? 'Desmarcar' : 'Marcar como hecho'}
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                        isDone
                          ? 'border-[#2a6b4a] bg-[#2a6b4a]'
                          : 'border-[#d1d0cb] bg-white hover:border-[#2a6b4a]',
                      )}
                    >
                      {isDone && <Check className="size-3.5 text-white" />}
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* CTA sticky */}
      {doneCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 border-t border-[#e8e7e2] bg-white px-4 py-3">
          <button
            type="button"
            onClick={() => setDone(true)}
            className={cn(
              'w-full rounded-2xl text-[15px] font-bold text-white transition-colors',
              allDone ? 'bg-[#2a6b4a]' : 'bg-[#5dba84]',
            )}
            style={{ height: 52 }}
          >
            {allDone
              ? 'Finalizar entrenamiento 🎉'
              : `Terminar sesión (${doneCount}/${allExercises.length}) →`}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Timer como componente separado ──────────────────────────────────────────

function TimerDisplay({ started }: { started: boolean }) {
  const [elapsed, setElapsed] = useState(0)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (!started) return
    if (!startRef.current) startRef.current = Date.now()
    const t = setInterval(
      () => setElapsed(Math.floor((Date.now() - startRef.current!) / 1000)),
      1000,
    )
    return () => clearInterval(t)
  }, [started])

  return <span className="text-[14px] font-bold tabular-nums">{formatMmSs(elapsed)}</span>
}
