'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import { IconArchive as Archive, IconChartBar as BarChart3, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconCopy as Copy, IconBarbell as Dumbbell, IconLink as Link2, IconLoader2 as Loader2, IconLock as Lock, IconPlus as Plus, IconSearch as Search, IconSettings as Settings2, IconStopwatch as Timer, IconTrendingUp as TrendingUp, IconTrash as Trash2, IconX as X } from '@tabler/icons-react'
import { IconFlame, IconHeartbeat, IconTarget, IconStretching, IconCheck as Check, IconRulerMeasure, IconLayoutGrid } from '@tabler/icons-react'
import { computePeriodization } from '@/lib/blox-admin/periodization'
import { PeriodizationChart } from '@/components/blox-admin/periodization-chart'
import { ExercisePickerModal } from '@/components/blox-admin/exercise-picker-modal'
import {
  blankManualProgression,
  formatNum,
  generateLinearWeeks,
  parseNum,
  resizeWeeks,
} from '@/lib/blox-admin/progression'
import type { ExerciseProgression, WeekOverride } from '@/lib/blox-admin/types'
import { todayLocalDateKey } from '@/lib/timezone'
import { saveRoutine as saveRoutineToSupabase, updateRoutine, archiveRoutine as archiveRoutineRepo } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { useFeatures } from '@/hooks/useFeatures'
import type {
  LibraryExercise,
  RoutineDay,
  RoutineExercise,
  RoutineSection,
  SavedRoutine,
  WeightType,
} from '@/lib/blox-admin/types'
import {
  METCON_FORMATS,
  HYROX_STATIONS,
  HYROX_DIVISIONS,
  blockTypeMeta,
  metconFormatMeta,
  blockConfigSummary,
  hyroxStandardFallback,
  type BlockType,
  type BlockConfig,
  type HyroxStandard,
  type TestBatteryItem,
} from '@/lib/blox-admin/block-types'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { TestBatteryPicker } from '@/components/blox-admin/test-battery-picker'
import { inputHint } from '@/lib/marks/test-format'

/* ─── Colores de sección (mismo sistema que client-session-view) ─── */
const SECTION_ACCENT: Record<string, { bg: string; text: string; border: string }> = {
  calentamiento: { bg: '#fff7ed', text: '#d97706', border: '#fed7aa' },
  calor:         { bg: '#fff7ed', text: '#d97706', border: '#fed7aa' },
  cardio:        { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
  principal:     { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  fuerza:        { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' },
  conectores:    { bg: '#faf5ff', text: '#7c3aed', border: '#e9d5ff' },
  balístico:     { bg: '#fff7ed', text: '#ea580c', border: '#fed7aa' },
  potencia:      { bg: '#fff7ed', text: '#ea580c', border: '#fed7aa' },
  equilibrador:  { bg: '#f0f9ff', text: '#0891b2', border: '#bae6fd' },
  'zona media':  { bg: '#fefce8', text: '#d97706', border: '#fde68a' },
  core:          { bg: '#fefce8', text: '#d97706', border: '#fde68a' },
  estiramiento:  { bg: '#f5f3ff', text: '#7c3aed', border: '#ddd6fe' },
  recuperación:  { bg: '#f8fafc', text: '#64748b', border: '#e2e8f0' },
  movilidad:     { bg: '#f0f9ff', text: '#0891b2', border: '#bae6fd' },
}
const ACCENT_DEFAULT = { bg: '#f0fdf4', text: '#16a34a', border: '#bbf7d0' }

function getSectionAccent(name: string) {
  const lower = name.toLowerCase()
  for (const [key, val] of Object.entries(SECTION_ACCENT)) {
    if (lower.includes(key)) return val
  }
  return ACCENT_DEFAULT
}

/* ─── Presets de bloques ─── */
const BLOCK_PRESETS = [
  { label: 'Entrada en calor', icon: IconFlame },
  { label: 'Bloque principal', icon: Dumbbell },
  { label: 'Cardio', icon: IconHeartbeat },
  { label: 'Core', icon: IconTarget },
  { label: 'Estiramiento', icon: IconStretching },
] as const

const WEIGHT_LABELS: Record<WeightType, string> = {
  kg: 'kg',
  pct_rm: '%RM',
  rpe: 'RPE',
  bw: 'BW',
}

const DAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

/* ─── Constructores ─── */
function newExercise(): RoutineExercise {
  return { id: crypto.randomUUID(), name: '', sets: '3', reps: '10', weight: '', weightType: 'kg', rest: '90', notes: '', videoUrl: '' }
}
function exFromLibrary(lib: LibraryExercise): RoutineExercise {
  const isTime = lib.measurementType === 'time'
  return {
    id: crypto.randomUUID(),
    name: lib.name,
    sets: '3',
    reps: isTime ? '' : '10',
    durationSeconds: isTime ? '60' : undefined,
    measurementType: lib.measurementType,
    weight: '',
    weightType: isTime ? 'bw' : 'kg',
    rest: '90',
    notes: lib.notes ?? '',
    libraryId: lib.id,
    videoUrl: lib.videoUrl ?? '',
  }
}
function newExerciseFrom(input: Partial<RoutineExercise> & { name: string }): RoutineExercise {
  return {
    id: crypto.randomUUID(),
    name: input.name,
    sets: input.sets ?? '1',
    reps: input.reps ?? '',
    weight: input.weight ?? '',
    weightType: input.weightType ?? 'bw',
    rest: input.rest ?? '',
    notes: input.notes ?? '',
    videoUrl: input.videoUrl ?? '',
    durationSeconds: input.durationSeconds,
    measurementType: input.measurementType,
    progression: input.progression,
    supersetGroup: input.supersetGroup,
  }
}
function newSection(
  name = 'Bloque principal',
  type?: BlockType,
  config?: BlockConfig,
  exercises: RoutineExercise[] = [],
): RoutineSection {
  return { id: crypto.randomUUID(), name, collapsed: false, exercises, type, config }
}
function newDay(): RoutineDay {
  return {
    id: crypto.randomUUID(),
    name: '',
    collapsed: false,
    sections: [
      newSection('Entrada en calor'),
      newSection('Bloque principal'),
    ],
  }
}

type SessionPreset = {
  id: 'hyrox_station' | 'hyrox_compromised' | 'crossfit_strength_metcon' | 'engine'
  label: string
  eyebrow: string
  hint: string
  color: string
  Icon: typeof Dumbbell
}

const SESSION_PRESETS: SessionPreset[] = [
  {
    id: 'hyrox_station',
    label: 'HYROX estación',
    eyebrow: 'Técnica + pacing',
    hint: 'Warm-up, estación oficial y carrera corta',
    color: '#7c3aed',
    Icon: Dumbbell,
  },
  {
    id: 'hyrox_compromised',
    label: 'HYROX sim parcial',
    eyebrow: 'Compromised run',
    hint: 'Run + estación, rondas y descanso',
    color: '#7c3aed',
    Icon: IconHeartbeat,
  },
  {
    id: 'crossfit_strength_metcon',
    label: 'Fuerza + WOD',
    eyebrow: 'CrossFit',
    hint: 'Fuerza principal y metcon con score',
    color: '#ea580c',
    Icon: Dumbbell,
  },
  {
    id: 'engine',
    label: 'Engine',
    eyebrow: 'Carrera / erg',
    hint: 'Intervalos simples para capacidad aeróbica',
    color: '#dc2626',
    Icon: IconHeartbeat,
  },
]

function buildSessionPreset(id: SessionPreset['id']): { dayName: string; sections: RoutineSection[] } {
  if (id === 'hyrox_station') {
    return {
      dayName: 'HYROX · SkiErg',
      sections: [
        newSection('Entrada en calor', 'warmup', undefined, [
          newExerciseFrom({ name: 'Easy run / bike', durationSeconds: '480', notes: 'RPE 4 · respiración nasal' }),
          newExerciseFrom({ name: 'Movilidad cadera + tobillo', durationSeconds: '300' }),
          newExerciseFrom({ name: '3 progresivos de 100 m', rest: '45' }),
        ]),
        newSection('HYROX · SkiErg', 'hyrox_station', { station: 1, division: 'open_male' }, [
          newExerciseFrom({ name: 'SkiErg', sets: '1', notes: '1000 m · foco en ritmo sostenible' }),
        ]),
        newSection('Compromised run', 'running', { rounds: 4, intervalRestSec: 90 }, [
          newExerciseFrom({ name: 'Run', sets: '4', notes: '400 m a ritmo controlado' }),
          newExerciseFrom({ name: 'SkiErg', sets: '4', notes: '250 m después de correr' }),
        ]),
        newSection('Vuelta a la calma', 'cooldown', undefined, [
          newExerciseFrom({ name: 'Caminata suave', durationSeconds: '300' }),
          newExerciseFrom({ name: 'Respiración + movilidad', durationSeconds: '300' }),
        ]),
      ],
    }
  }

  if (id === 'hyrox_compromised') {
    return {
      dayName: 'HYROX · Sim parcial',
      sections: [
        newSection('Entrada en calor', 'warmup', undefined, [
          newExerciseFrom({ name: 'Run suave', durationSeconds: '600' }),
          newExerciseFrom({ name: 'Drills + movilidad dinámica', durationSeconds: '420' }),
        ]),
        newSection('Sim parcial', 'hyrox_sim', { rounds: 5, intervalRestSec: 120 }, [
          newExerciseFrom({ name: 'Run', sets: '5', notes: '500 m' }),
          newExerciseFrom({ name: 'Wall Balls', sets: '5', reps: '20', weight: '6', weightType: 'kg' }),
        ]),
        newSection('Core anti-fatiga', 'accessory', undefined, [
          newExerciseFrom({ name: 'Dead bug', sets: '3', reps: '10/10' }),
          newExerciseFrom({ name: 'Side plank', sets: '3', durationSeconds: '30' }),
        ]),
      ],
    }
  }

  if (id === 'crossfit_strength_metcon') {
    return {
      dayName: 'Fuerza + WOD',
      sections: [
        newSection('Entrada en calor', 'warmup', undefined, [
          newExerciseFrom({ name: 'Movilidad + activación', durationSeconds: '600' }),
        ]),
        newSection('Fuerza', 'strength', undefined, [
          newExerciseFrom({ name: 'Back Squat', sets: '5', reps: '5', weightType: 'pct_rm', weight: '75', rest: '150' }),
        ]),
        newSection('AMRAP 12', 'metcon', { format: 'amrap', scoreType: 'rounds_reps', timeCapSec: 720 }, [
          newExerciseFrom({ name: 'Wall Balls', reps: '10' }),
          newExerciseFrom({ name: 'Burpees', reps: '8' }),
          newExerciseFrom({ name: 'Run', notes: '200 m' }),
        ]),
      ],
    }
  }

  return {
    dayName: 'Engine',
    sections: [
      newSection('Entrada en calor', 'warmup', undefined, [
        newExerciseFrom({ name: 'Zona 2 suave', durationSeconds: '600' }),
      ]),
      newSection('Intervalos', 'running', { rounds: 6, intervalRestSec: 90 }, [
        newExerciseFrom({ name: 'Run / Bike / Row', sets: '6', notes: '2:00 fuerte · RPE 8' }),
      ]),
      newSection('Vuelta a la calma', 'cooldown', undefined, [
        newExerciseFrom({ name: 'Zona 1', durationSeconds: '420' }),
      ]),
    ],
  }
}

function isStarterRoutineDay(day: RoutineDay) {
  const hasExercises = day.sections.some((s) => s.exercises.length > 0)
  return (
    !day.name.trim() &&
    !hasExercises &&
    day.sections.length === 2 &&
    day.sections[0]?.name === 'Entrada en calor' &&
    day.sections[1]?.name === 'Bloque principal'
  )
}

function replaceDayWithPreset(day: RoutineDay, preset: ReturnType<typeof buildSessionPreset>): RoutineDay {
  return { ...day, name: preset.dayName, sections: preset.sections }
}

/* ─── Contadores ─── */
function countExercises(days: RoutineDay[]) {
  return days.reduce((n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0), 0)
}
function countSets(days: RoutineDay[]) {
  return days.reduce((n, d) => n + d.sections.reduce((m, s) => m + s.exercises.reduce((k, ex) => {
    const s2 = parseInt(ex.sets, 10)
    return k + (isNaN(s2) ? 0 : s2)
  }, 0), 0), 0)
}

/* ─── Editor de progresión por ejercicio ─── */
/* La carga deja de ser un valor fijo y pasa a ser una curva por semana.
   El coach define la regla una vez; el sistema resuelve cada semana. */

function unitLabelFor(wt: WeightType): string {
  if (wt === 'pct_rm') return '%RM'
  if (wt === 'kg') return 'kg'
  return ''
}

const DELOAD_FACTOR = 0.6

function ProgressionEditor({
  ex,
  totalWeeks,
  onUpdate,
  onClose,
}: {
  ex: RoutineExercise
  totalWeeks: number
  onUpdate: (p: Partial<RoutineExercise>) => void
  onClose: () => void
}) {
  const prog = ex.progression
  const enabled = !!prog?.weeks?.length
  const mode = prog?.mode ?? 'linear'
  const weeks = prog?.weeks ?? []
  const unit = unitLabelFor(ex.weightType)
  const canProgressWeight = ex.weightType === 'kg' || ex.weightType === 'pct_rm'

  // Parámetros del modo lineal (con defaults sensatos)
  const step = prog?.step ?? (ex.weightType === 'pct_rm' ? 5 : 2.5)
  const stepUnit = prog?.stepUnit ?? 'kg' // 'kg' = suma absoluta · 'pct' = % del valor base
  const lastWeekIsDeload = weeks.length > 0 && !!weeks[weeks.length - 1]?.isDeload

  /* ── Generar curva lineal con los params actuales ── */
  function regenLinear(over: Partial<{ step: number; stepUnit: 'kg' | 'pct'; deloadLast: boolean }> = {}) {
    const s = over.step ?? step
    const su = over.stepUnit ?? stepUnit
    const dl = over.deloadLast ?? lastWeekIsDeload
    const generated = generateLinearWeeks({
      weeks: totalWeeks,
      baseWeight: ex.weight,
      step: s,
      stepUnit: su,
      deloadWeeks: dl ? [totalWeeks] : [],
      deloadFactor: DELOAD_FACTOR,
    })
    onUpdate({ progression: { mode: 'linear', target: 'weight', step: s, stepUnit: su, weeks: generated } })
  }

  /* ── Activar progresión ── */
  function enable() {
    if (!canProgressWeight) return
    regenLinear()
  }

  function disable() {
    onUpdate({ progression: undefined })
    onClose()
  }

  function switchMode(next: 'linear' | 'manual') {
    if (next === mode) return
    if (next === 'linear') {
      regenLinear()
    } else {
      // Materializar lo que haya hoy en celdas editables.
      const seed = weeks.length
        ? { mode: 'manual' as const, target: 'weight' as const, weeks: resizeWeeks(weeks, totalWeeks) }
        : blankManualProgression(ex, totalWeeks)
      onUpdate({ progression: seed })
    }
  }

  /* ── Editar una celda manual ── */
  function updateWeek(i: number, patch: Partial<WeekOverride>) {
    if (!prog) return
    const next = weeks.map((w, idx) => (idx === i ? { ...w, ...patch } : w))
    onUpdate({ progression: { ...prog, weeks: next } })
  }

  /* ── Mantener el array sincronizado con la duración del programa ── */
  const lastSync = React.useRef('')
  React.useEffect(() => {
    if (!prog?.weeks?.length) return
    const key = `${mode}:${totalWeeks}:${ex.weight}:${step}:${stepUnit}:${lastWeekIsDeload}`
    if (lastSync.current === key) return
    lastSync.current = key
    if (prog.weeks.length === totalWeeks && mode === 'manual') return
    if (mode === 'linear') {
      regenLinear()
    } else if (prog.weeks.length !== totalWeeks) {
      onUpdate({ progression: { ...prog, weeks: resizeWeeks(prog.weeks, totalWeeks) } })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalWeeks, ex.weight, mode])

  return (
    <div className="border-t border-[#F3F5F2] bg-[#FAFBF8] px-3 py-3">
      {/* Header: título + toggle Fija/Progresiva + cerrar */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <TrendingUp className="size-3.5 text-[#2a6b4a]" aria-hidden="true" />
          <span className="text-[12px] font-bold text-[#0C0E0C]">Progresión semanal</span>
        </div>
        <div className="flex flex-1 items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 rounded-lg bg-[#E7EAE6] p-0.5">
            <button
              type="button"
              onClick={disable}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                !enabled ? 'bg-white text-[#0C0E0C] shadow-sm' : 'text-[#667069]'
              }`}
            >
              Fija
            </button>
            <button
              type="button"
              onClick={enable}
              disabled={!canProgressWeight}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                enabled ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] shadow-sm' : 'text-[#667069]'
              }`}
            >
              Progresiva
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-[11px] font-semibold text-[#2a6b4a] hover:bg-[#f0faf4] active:opacity-70"
          >
            Listo
          </button>
        </div>
      </div>

      {/* Sin carga numérica → no se puede progresar el peso */}
      {!canProgressWeight && (
        <p className="mt-2 text-[11px] leading-relaxed text-[#667069]">
          Definí una carga en <strong>kg</strong> o <strong>%RM</strong> para programar la progresión del peso.
        </p>
      )}

      {/* Panel activo */}
      {enabled && canProgressWeight && (
        <div className="mt-3 space-y-3">
          {/* Selector de modo */}
          <div className="flex items-center gap-1.5">
            {(['linear', 'manual'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  mode === m
                    ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                    : 'border border-[#E7EAE6] bg-white text-[#667069] hover:border-[#2a6b4a]'
                }`}
              >
                {m === 'linear' ? 'Lineal' : 'Manual'}
              </button>
            ))}
          </div>

          {/* ── Modo lineal: incremento + deload ── */}
          {mode === 'linear' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#667069]">Cada semana</span>
                <span className="text-[11px] font-bold text-[#2a6b4a]">+</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  className="w-14 rounded-lg border border-[#E7EAE6] bg-white py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
                  value={step}
                  onChange={(e) => regenLinear({ step: parseNum(e.target.value) ?? 0 })}
                  aria-label="Incremento por semana"
                />
                <div className="flex items-center gap-0.5 rounded-lg bg-[#E7EAE6] p-0.5">
                  <button
                    type="button"
                    onClick={() => regenLinear({ stepUnit: 'kg' })}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      stepUnit === 'kg' ? 'bg-white text-[#0C0E0C] shadow-sm' : 'text-[#667069]'
                    }`}
                  >
                    {unit || 'abs'}
                  </button>
                  <button
                    type="button"
                    onClick={() => regenLinear({ stepUnit: 'pct' })}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      stepUnit === 'pct' ? 'bg-white text-[#0C0E0C] shadow-sm' : 'text-[#667069]'
                    }`}
                  >
                    %
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={lastWeekIsDeload}
                  onChange={(e) => regenLinear({ deloadLast: e.target.checked })}
                  className="size-3.5 rounded accent-[#d97706]"
                />
                <span className="text-[11px] text-[#667069]">Deload última semana</span>
              </label>
            </div>
          )}

          {/* ── Curva resuelta: chips por semana ── */}
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none">
            {weeks.map((w, i) => {
              const isManual = mode === 'manual'
              return (
                <div
                  key={i}
                  className={`flex shrink-0 flex-col items-center gap-1 rounded-xl border px-2 py-1.5 ${
                    w.isDeload
                      ? 'border-[#fde68a] bg-[#fffbeb]'
                      : 'border-[#E7EAE6] bg-white'
                  }`}
                  style={{ minWidth: 56 }}
                >
                  <span className={`text-[9px] font-bold uppercase tracking-wide ${w.isDeload ? 'text-[#d97706]' : 'text-[#a8a7a2]'}`}>
                    Sem {i + 1}
                  </span>
                  {isManual ? (
                    <input
                      className="w-12 bg-transparent text-center text-[13px] font-bold text-[#0C0E0C] outline-none"
                      value={w.weight ?? ''}
                      onChange={(e) => updateWeek(i, { weight: e.target.value })}
                      placeholder="—"
                      aria-label={`Carga semana ${i + 1}`}
                    />
                  ) : (
                    <span className="text-[13px] font-bold text-[#0C0E0C]">{w.weight?.trim() || '—'}</span>
                  )}
                  {isManual ? (
                    <button
                      type="button"
                      onClick={() => updateWeek(i, { isDeload: !w.isDeload })}
                      className={`text-[9px] font-semibold transition-colors ${
                        w.isDeload ? 'text-[#d97706]' : 'text-[#8A928C] hover:text-[#d97706]'
                      }`}
                      title="Marcar como deload"
                    >
                      {w.isDeload ? 'deload' : unit || ' '}
                    </button>
                  ) : (
                    <span className={`text-[9px] font-semibold ${w.isDeload ? 'text-[#d97706]' : 'text-[#a8a7a2]'}`}>
                      {w.isDeload ? 'deload' : unit}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─── Fila de ejercicio — layout de 2 filas para mobile ─── */
function ExerciseRow({
  ex, index, totalWeeks, onUpdate, onRemove,
}: {
  ex: RoutineExercise
  index: number
  totalWeeks: number
  onUpdate: (p: Partial<RoutineExercise>) => void
  onRemove: () => void
}) {
  const isBw = ex.weightType === 'bw'
  const isTimeMode = ex.measurementType === 'time'
  const [showVideo, setShowVideo] = React.useState(!!ex.videoUrl)
  const [showProgression, setShowProgression] = React.useState(false)
  const hasProg = !!ex.progression?.weeks?.length
  const { plantillas: hasPlantillas } = useFeatures()

  function toggleTimeMode() {
    if (isTimeMode) {
      onUpdate({ measurementType: 'reps_weight', durationSeconds: undefined, reps: ex.reps || '10', weightType: ex.weightType === 'bw' ? 'kg' : ex.weightType })
    } else {
      onUpdate({ measurementType: 'time', durationSeconds: ex.durationSeconds || '60', reps: '', weightType: 'bw' })
    }
  }

  return (
    <div className="border-b border-[#f0efe9] last:border-0">
      {/* ── Fila 1: número + nombre + acciones ── */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
        <span
          aria-hidden="true"
          className="w-5 shrink-0 text-center text-[11px] font-bold text-[#8A928C]"
        >
          {index + 1}
        </span>

        <input
          className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
          value={ex.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre del ejercicio"
          aria-label={`Ejercicio ${index + 1} — nombre`}
        />

        {/* Acciones: siempre visibles en mobile */}
        <div className="flex shrink-0 items-center gap-1">
          {!isTimeMode && (
            <button
              type="button"
              onClick={() => {
                if (!hasPlantillas) { toast.error('Progresión semanal disponible en el plan Coach'); return }
                setShowProgression((v) => !v)
              }}
              aria-label={hasProg ? 'Editar progresión semanal' : 'Agregar progresión semanal'}
              title={hasPlantillas ? (hasProg ? 'Progresión activa' : 'Progresión semanal') : 'Progresión semanal — Plan Coach'}
              className={`rounded-lg p-2 transition-colors ${
                !hasPlantillas ? 'text-[#8A928C]' :
                hasProg ? 'bg-[#f0faf4] text-[#2a6b4a]' : 'text-[#8A928C] hover:bg-[#F3F5F2] hover:text-[#667069]'
              }`}
            >
              {hasPlantillas ? <TrendingUp className="size-4" /> : <Lock className="size-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowVideo((v) => !v)}
            aria-label={ex.videoUrl ? 'Editar link de video' : 'Agregar link de video'}
            className={`rounded-lg p-2 transition-colors ${
              ex.videoUrl ? 'text-[#2a6b4a]' : 'text-[#8A928C] hover:bg-[#F3F5F2] hover:text-[#667069]'
            }`}
          >
            <Link2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Quitar ejercicio"
            className="rounded-lg p-2 text-[#d1d0cb] transition-colors hover:bg-[#fff5f5] hover:text-[#f87171] active:text-[#ef4444]"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {/* ── Fila 2: parámetros — espacio suficiente en 375px ── */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 pb-2.5 pl-10">
        {/* Sets × Reps / Tiempo */}
        <div className="flex items-center gap-1">
          <input
            className="w-8 rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            value={ex.sets}
            onChange={(e) => onUpdate({ sets: e.target.value })}
            placeholder="3"
            aria-label="Series"
          />
          <span className="text-[10px] text-[#667069]">×</span>
          {isTimeMode ? (
            <>
              <input
                className="w-12 rounded-lg border border-[#0891b2] bg-[#f0f9ff] py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#0891b2]"
                value={ex.durationSeconds ?? ''}
                onChange={(e) => onUpdate({ durationSeconds: e.target.value })}
                placeholder="60"
                type="number"
                min="1"
                aria-label="Duración en segundos"
              />
              <span className="text-[11px] font-medium text-[#0891b2]">seg</span>
            </>
          ) : (
            <input
              className="w-10 rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              value={ex.reps}
              onChange={(e) => onUpdate({ reps: e.target.value })}
              placeholder="10"
              aria-label="Repeticiones"
            />
          )}
        </div>

        {/* Carga */}
        {!isTimeMode && (
          <div className="flex items-center gap-1">
            {!isBw && (
              <input
                className="w-12 rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
                value={ex.weight}
                onChange={(e) => onUpdate({ weight: e.target.value })}
                placeholder="0"
                aria-label="Carga"
              />
            )}
            <select
              className="rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] py-1 text-[11px] text-[#667069] outline-none"
              style={{ paddingLeft: 6, paddingRight: 6 }}
              value={ex.weightType}
              onChange={(e) => onUpdate({ weightType: e.target.value as WeightType, weight: e.target.value === 'bw' ? '' : ex.weight })}
              aria-label="Tipo de carga"
            >
              {(Object.keys(WEIGHT_LABELS) as WeightType[]).map((t) => (
                <option key={t} value={t}>{WEIGHT_LABELS[t]}</option>
              ))}
            </select>
          </div>
        )}

        {/* Descanso */}
        <div className="flex items-center gap-0.5">
          <input
            className="w-10 rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] py-1 text-center text-[12px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
            value={ex.rest}
            onChange={(e) => onUpdate({ rest: e.target.value })}
            placeholder="90"
            aria-label="Descanso en segundos"
          />
          <span className="text-[11px] text-[#667069]">s</span>
        </div>

        {/* Toggle tiempo (siempre visible — no hover) */}
        <button
          type="button"
          onClick={toggleTimeMode}
          aria-label={isTimeMode ? 'Cambiar a repeticiones' : 'Activar modo tiempo para ejercicios isométricos'}
          title={isTimeMode ? 'Cambiar a repeticiones' : 'Modo tiempo (isométrico)'}
          className={`rounded-lg p-2 transition-colors ${
            isTimeMode
              ? 'bg-[#e0f2fe] text-[#0891b2]'
              : 'text-[#8A928C] hover:bg-[#F3F5F2] hover:text-[#667069]'
          }`}
        >
          <Timer className="size-4" />
        </button>
      </div>

      {/* ── URL de video (expandible) ── */}
      {showVideo && (
        <div className="flex items-center gap-1.5 border-t border-[#F3F5F2] bg-[#FAFBF8] px-3 py-2">
          <Link2 className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden="true" />
          <input
            className="min-w-0 flex-1 bg-transparent text-[12px] text-[#667069] outline-none placeholder:text-[#8A928C]"
            value={ex.videoUrl ?? ''}
            onChange={(e) => onUpdate({ videoUrl: e.target.value })}
            placeholder="URL del video (YouTube, Instagram…)"
            aria-label="URL del video"
          />
          {ex.videoUrl && (
            <a
              href={ex.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 text-[11px] font-medium text-[#2a6b4a] hover:underline"
            >
              Ver
            </a>
          )}
        </div>
      )}

      {/* ── Resumen de progresión (cuando está activa pero el panel está cerrado) ── */}
      {hasProg && !showProgression && (
        <button
          type="button"
          onClick={() => setShowProgression(true)}
          className="flex w-full items-center gap-1.5 border-t border-[#F3F5F2] bg-[#f0faf4] px-3 py-2.5 text-left"
        >
          <TrendingUp className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#2a6b4a]">
            {(ex.progression?.weeks ?? [])
              .map((w) => (w.weight?.trim() ? w.weight.trim() : '·') + (w.isDeload ? '↓' : ''))
              .join(' → ')}
            {' '}{unitLabelFor(ex.weightType)}
          </span>
          <ChevronDown className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden="true" />
        </button>
      )}

      {/* ── Editor de progresión (expandible) ── */}
      {showProgression && (
        <ProgressionEditor
          ex={ex}
          totalWeeks={totalWeeks}
          onUpdate={onUpdate}
          onClose={() => setShowProgression(false)}
        />
      )}
    </div>
  )
}


/* ─── Tarjeta de sección ─── */
/* ─── Tipos de bloque: acento, chip selector y editor de config ─── */

// El acento del bloque prioriza su tipo; si no tiene, cae al color por nombre.
function sectionAccent(section: RoutineSection) {
  if (section.type) {
    const c = blockTypeMeta(section.type).color
    return { bg: `${c}14`, text: c, border: `${c}55` }
  }
  return getSectionAccent(section.name)
}

// Cuerpo de un bloque 'test': la batería elegida + botón para editarla.
// Los tests viven en config.tests (denormalizados); los resultados no se
// guardan acá — van a test_results cuando el atleta/coach los carga.
function TestSectionBody({
  section,
  onOpenPicker,
  onUpdate,
}: {
  section: RoutineSection
  onOpenPicker: () => void
  onUpdate: (patch: Partial<RoutineSection>) => void
}) {
  const tests = section.config?.tests ?? []

  function removeTest(movementId: string) {
    onUpdate({ config: { ...section.config, tests: tests.filter((t) => t.movementId !== movementId) } })
  }

  if (tests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 border-t border-[#f0efe9] py-6 text-center">
        <Dumbbell className="size-6 text-[#d1d0cb]" />
        <p className="text-[12px] text-[#667069]">Sin tests todavía</p>
        <button
          type="button"
          onClick={onOpenPicker}
          className="flex items-center gap-1.5 rounded-lg bg-[#fffbeb] px-3 py-1.5 text-[12px] font-semibold text-[#8a6d00] transition-colors hover:bg-[#fef3c7]"
        >
          <Plus className="size-3.5" />
          Elegir tests
        </button>
      </div>
    )
  }

  return (
    <div className="border-t border-[#f0efe9] p-3">
      <div className="flex flex-col gap-1.5">
        {tests.map((t) => (
          <div key={t.movementId} className="flex items-center gap-2 rounded-lg bg-[#FAFBF8] px-3 py-2">
            <span className="flex-1 text-[13px] font-medium text-[#0C0E0C]">{t.name}</span>
            <span className="text-[11px] text-[#8A928C]">{inputHint(t.measurement)}</span>
            <button
              type="button"
              onClick={() => removeTest(t.movementId)}
              className="rounded p-1 text-[#8A928C] transition-colors hover:text-red-500"
              aria-label={`Quitar ${t.name}`}
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onOpenPicker}
        className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-[#667069] transition-colors hover:text-[#8a6d00]"
      >
        <Plus className="size-3.5" />
        Editar batería
      </button>
    </div>
  )
}

const CFG_INPUT = 'h-9 w-16 rounded-lg border border-[#E7EAE6] bg-white px-2 text-center text-[13px] font-bold text-[#0C0E0C] outline-none focus:border-[#2a6b4a]'
const CFG_LABEL = 'text-[11px] font-semibold uppercase tracking-wide text-[#8A928C]'

// Editor de config específico del tipo de bloque. Sin config visible para
// fuerza/warmup/accesorio/cooldown → el caso simple no ve nada extra.
function BlockConfigEditor({
  section,
  onUpdate,
  onAddExercise,
}: {
  section: RoutineSection
  onUpdate: (patch: Partial<RoutineSection>) => void
  onAddExercise: (ex: RoutineExercise) => void
}) {
  const meta = blockTypeMeta(section.type)
  const cfg = section.config ?? {}

  function patchCfg(p: Partial<BlockConfig>) {
    onUpdate({ config: { ...cfg, ...p } })
  }

  if (meta.value === 'metcon') {
    const fmt = metconFormatMeta(cfg.format)
    const capMin = cfg.timeCapSec ? Math.round(cfg.timeCapSec / 60) : ''
    return (
      <div className="border-t border-[#f0efe9] bg-[#fcfcfb] px-4 py-3">
        <p className={CFG_LABEL}>Formato</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {METCON_FORMATS.map((f) => {
            const active = cfg.format === f.value
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => patchCfg({ format: f.value, scoreType: f.scoreType })}
                className={`rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors ${active ? 'bg-[#ea580c] text-white' : 'border border-[#E7EAE6] bg-white text-[#667069] hover:border-[#ea580c]'}`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
        {fmt && <p className="mt-2 text-[12px] text-[#8A928C]">{fmt.hint}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {fmt?.usesTimeCap && (
            <label className="flex items-center gap-2">
              <span className={CFG_LABEL}>Time cap</span>
              <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={capMin}
                onChange={(e) => patchCfg({ timeCapSec: e.target.value ? parseInt(e.target.value, 10) * 60 : undefined })} />
              <span className="text-[12px] text-[#8A928C]">min</span>
            </label>
          )}
          {fmt?.usesRounds && (
            <label className="flex items-center gap-2">
              <span className={CFG_LABEL}>Rondas</span>
              <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.rounds ?? ''}
                onChange={(e) => patchCfg({ rounds: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
            </label>
          )}
          {fmt?.usesIntervals && (
            <>
              <label className="flex items-center gap-2">
                <span className={CFG_LABEL}>Trabajo</span>
                <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.intervalWorkSec ?? ''}
                  onChange={(e) => patchCfg({ intervalWorkSec: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
                <span className="text-[12px] text-[#8A928C]">s</span>
              </label>
              <label className="flex items-center gap-2">
                <span className={CFG_LABEL}>Descanso</span>
                <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.intervalRestSec ?? ''}
                  onChange={(e) => patchCfg({ intervalRestSec: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
                <span className="text-[12px] text-[#8A928C]">s</span>
              </label>
            </>
          )}
        </div>
      </div>
    )
  }

  if (meta.hasIntervals) {
    return (
      <div className="border-t border-[#f0efe9] bg-[#fcfcfb] px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2">
            <span className={CFG_LABEL}>Rondas</span>
            <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.rounds ?? ''}
              onChange={(e) => patchCfg({ rounds: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
          </label>
          <label className="flex items-center gap-2">
            <span className={CFG_LABEL}>Descanso</span>
            <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.intervalRestSec ?? ''}
              onChange={(e) => patchCfg({ intervalRestSec: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
            <span className="text-[12px] text-[#8A928C]">s entre rondas</span>
          </label>
        </div>
        <p className="mt-2 text-[12px] text-[#8A928C]">La distancia/tiempo de cada esfuerzo va en cada ejercicio.</p>
      </div>
    )
  }

  if (meta.value === 'hyrox_station') {
    return (
      <HyroxStationConfig section={section} cfg={cfg} onPatch={patchCfg} onUpdate={onUpdate} onAddExercise={onAddExercise} />
    )
  }

  return null
}

// Estación HYROX: elegís estación + división → autocompleta el estándar oficial.
function HyroxStationConfig({
  section,
  cfg,
  onPatch,
  onUpdate,
  onAddExercise,
}: {
  section: RoutineSection
  cfg: BlockConfig
  onPatch: (p: Partial<BlockConfig>) => void
  onUpdate: (patch: Partial<RoutineSection>) => void
  onAddExercise: (ex: RoutineExercise) => void
}) {
  const [std, setStd] = React.useState<HyroxStandard | null>(null)
  const [loading, setLoading] = React.useState(false)
  const station = HYROX_STATIONS.find((s) => s.order === cfg.station) ?? HYROX_STATIONS[0]!

  React.useEffect(() => {
    if (!cfg.station || !cfg.division) { setStd(null); return }
    let cancelled = false
    setLoading(true)
    const supabase = createBrowserSupabase()
    void (async () => {
      try {
        const { data } = await supabase
          .from('hyrox_station_standards')
          .select('load_kg, load_per_hand, target_height_cm, distance_m, reps, season')
          .eq('station_order', cfg.station)
          .eq('division', cfg.division)
          .order('season', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (!cancelled) {
          setStd((data as HyroxStandard | null) ?? hyroxStandardFallback(cfg.station, cfg.division))
          setLoading(false)
        }
      } catch {
        if (!cancelled) {
          setStd(hyroxStandardFallback(cfg.station, cfg.division))
          setLoading(false)
        }
      }
    })()
    return () => { cancelled = true }
  }, [cfg.station, cfg.division])

  const summaryParts: string[] = []
  if (std?.distance_m) summaryParts.push(`${std.distance_m} m`)
  if (std?.reps) summaryParts.push(`${std.reps} reps`)
  if (std?.load_kg) summaryParts.push(`${std.load_kg} kg${std.load_per_hand ? ' × mano' : ''}`)
  if (std?.target_height_cm) summaryParts.push(`altura ${(std.target_height_cm / 100).toFixed(2)} m`)

  function addAsExercise() {
    if (!std) return
    const notesBits: string[] = []
    if (std.distance_m) notesBits.push(`${std.distance_m} m`)
    if (std.target_height_cm) notesBits.push(`altura ${(std.target_height_cm / 100).toFixed(2)} m`)
    if (std.load_per_hand) notesBits.push('por mano')
    onAddExercise({
      id: crypto.randomUUID(),
      name: station.name.replace(/\s+\d+m$/, ''),
      sets: '1',
      reps: std.reps ? String(std.reps) : '',
      weight: std.load_kg ? String(std.load_kg) : '',
      weightType: std.load_kg ? 'kg' : 'bw',
      rest: '',
      notes: notesBits.join(' · '),
      videoUrl: '',
    })
  }

  return (
    <div className="border-t border-[#f0efe9] bg-[#faf7ff] px-4 py-3">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <label className="flex flex-col gap-1">
          <span className={CFG_LABEL}>Estación</span>
          <select
            className="h-9 rounded-lg border border-[#E7EAE6] bg-white px-2 text-[13px] font-semibold text-[#0C0E0C] outline-none focus:border-[#7c3aed]"
            value={cfg.station ?? 1}
            onChange={(e) => {
              const stationOrder = parseInt(e.target.value, 10)
              const nextStation = HYROX_STATIONS.find((s) => s.order === stationOrder)
              onUpdate({
                name: `HYROX · ${nextStation?.name.replace(/\s+\d+m$/, '') ?? 'Estación'}`,
                config: { ...cfg, station: stationOrder },
              })
            }}
          >
            {HYROX_STATIONS.map((s) => <option key={s.order} value={s.order}>{s.order}. {s.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className={CFG_LABEL}>División</span>
          <select
            className="h-9 rounded-lg border border-[#E7EAE6] bg-white px-2 text-[13px] font-semibold text-[#0C0E0C] outline-none focus:border-[#7c3aed]"
            value={cfg.division ?? 'open_male'}
            onChange={(e) => onPatch({ division: e.target.value as BlockConfig['division'] })}
          >
            {HYROX_DIVISIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="mt-3 text-[12px] text-[#8A928C]">Buscando estándar…</p>
      ) : std && summaryParts.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-white px-2.5 py-1.5 text-[12px] font-bold text-[#7c3aed] ring-1 ring-[#e9d5ff]">
            {summaryParts.join(' · ')}
          </span>
          <button
            type="button"
            onClick={addAsExercise}
            className="flex items-center gap-1 rounded-lg bg-[#7c3aed] px-2.5 py-1.5 text-[12px] font-bold text-white transition-opacity hover:opacity-90"
          >
            <Plus className="size-3.5" /> Agregar como ejercicio
          </button>
          <span className="text-[11px] text-[#a8a7a3]">estándar {std.season} · editable</span>
        </div>
      ) : (
        <p className="mt-3 text-[12px] text-[#8A928C]">Sin estándar cargado para esta estación/división.</p>
      )}
    </div>
  )
}

function SectionCard({
  section,
  dayId,
  dayIdx,
  secIdx,
  exercises,
  totalWeeks,
  onUpdate,
  onRemoveSection,
  onDuplicateSection,
  onToggleCollapse,
  onAddExercise,
  onUpdateExercise,
  onRemoveExercise,
}: {
  section: RoutineSection
  dayId: string
  dayIdx: number
  secIdx: number
  exercises: LibraryExercise[]
  totalWeeks: number
  onUpdate: (patch: Partial<RoutineSection>) => void
  onRemoveSection: () => void
  onDuplicateSection: () => void
  onToggleCollapse: () => void
  onAddExercise: (ex: RoutineExercise) => void
  onUpdateExercise: (exIdx: number, patch: Partial<RoutineExercise>) => void
  onRemoveExercise: (exIdx: number) => void
}) {
  const [searching, setSearching] = React.useState(false)
  const [pickingTests, setPickingTests] = React.useState(false)
  const [confirmDelete, setConfirmDelete] = React.useState(false)
  const [confirmDuplicate, setConfirmDuplicate] = React.useState(false)
  const [neverAskDuplicate, setNeverAskDuplicate] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  const accent = sectionAccent(section)
  const cfgSummary = blockConfigSummary(section.type, section.config)
  // Tipo del bloque como badge no editable (viene de una sesión prearmada).
  // Los bloques manuales (sin tipo o 'strength') no muestran badge → simples.
  const typeMeta = section.type && section.type !== 'strength' ? blockTypeMeta(section.type) : null

  React.useEffect(() => { setMounted(true) }, [])

  function handleAddMany(libs: LibraryExercise[]) {
    libs.forEach((lib) => onAddExercise(exFromLibrary(lib)))
    setSearching(false)
  }

  function handleDuplicateClick() {
    const skip = typeof window !== 'undefined' && localStorage.getItem('blox_skip_dup_section') === '1'
    if (skip) { onDuplicateSection(); return }
    setNeverAskDuplicate(false)
    setConfirmDuplicate(true)
  }

  function handleConfirmDuplicate() {
    if (neverAskDuplicate) localStorage.setItem('blox_skip_dup_section', '1')
    setConfirmDuplicate(false)
    onDuplicateSection()
  }

  const MODAL_BG = 'rgba(0,0,0,0.45)'
  const MODAL_FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

  return (
    <>
      <div className="rounded-lg border border-[#E7EAE6] bg-white">
        {/* Header de sección */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {/* Tipo de bloque — badge no editable (viene de la sesión prearmada) */}
            {typeMeta && (
              <span
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide"
                style={{ background: `${typeMeta.color}14`, color: typeMeta.color, border: `1px solid ${typeMeta.color}55` }}
              >
                <typeMeta.Icon className="size-3.5" stroke={2} />
                {typeMeta.short}
              </span>
            )}

            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex shrink-0 items-center gap-1 rounded-lg p-1.5 text-[#8A928C] transition-colors hover:bg-[#f3f3f0]"
              aria-label={section.collapsed ? 'Expandir bloque' : 'Contraer bloque'}
            >
              {section.collapsed ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
              {section.collapsed && section.exercises.length > 0 && (
                <span className="text-[11px] font-semibold">({section.exercises.length})</span>
              )}
            </button>

            {/* Editar nombre */}
            <input
              className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold text-[#0C0E0C] outline-none placeholder:text-[#8A928C] focus:text-[#0C0E0C]"
              value={section.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder="Nombre del bloque"
            />
            {section.collapsed && cfgSummary && (
              <span className="shrink-0 text-[11px] font-medium" style={{ color: accent.text }}>{cfgSummary}</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={handleDuplicateClick}
              className="rounded-lg border border-[#E7EAE6] px-2.5 py-1.5 text-[11px] font-medium text-[#667069] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
              aria-label="Duplicar bloque"
            >
              Duplicar
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-lg p-2 text-[#8A928C] transition-colors hover:bg-[#fff5f5] hover:text-red-500"
              aria-label="Quitar bloque"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Config específica del tipo de bloque (metcon / intervalos / HYROX) */}
        {!section.collapsed && section.type !== 'test' && (
          <BlockConfigEditor section={section} onUpdate={onUpdate} onAddExercise={onAddExercise} />
        )}

        {/* Bloque de testeo: batería de tests en vez de ejercicios */}
        {!section.collapsed && section.type === 'test' && (
          <TestSectionBody section={section} onOpenPicker={() => setPickingTests(true)} onUpdate={onUpdate} />
        )}

        {/* Contenido de la sección (ejercicios) */}
        {!section.collapsed && section.type !== 'test' && (
          <>
            {section.exercises.length === 0 && !searching ? (
              /* Empty state */
              <div className="flex flex-col items-center gap-2 border-t border-[#f0efe9] py-6 text-center">
                <Dumbbell className="size-6 text-[#d1d0cb]" />
                <p className="text-[12px] text-[#667069]">Sin ejercicios todavía</p>
                <button
                  type="button"
                  onClick={() => setSearching(true)}
                  className="flex items-center gap-1.5 rounded-lg bg-[#f0faf4] px-3 py-1.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#e0f5eb]"
                >
                  <Plus className="size-3.5" />
                  Agregar ejercicio
                </button>
              </div>
            ) : (
              <>
                {/* Lista de ejercicios */}
                {section.exercises.length > 0 && (
                  <div className="border-t border-[#f0efe9]">
                    {section.exercises.map((ex, exIdx) => (
                      <ExerciseRow
                        key={ex.id}
                        ex={ex}
                        index={exIdx}
                        totalWeeks={totalWeeks}
                        onUpdate={(p) => onUpdateExercise(exIdx, p)}
                        onRemove={() => onRemoveExercise(exIdx)}
                      />
                    ))}
                  </div>
                )}

                {/* Botón agregar — abre el modal de selección múltiple */}
                <div className="border-t border-[#f0efe9] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setSearching(true)}
                    className="flex items-center gap-1.5 text-[12px] font-semibold text-[#667069] transition-colors hover:text-[#2a6b4a]"
                  >
                    <Plus className="size-3.5" />
                    Ejercicio
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* ── Modal: selección múltiple de ejercicios ── */}
      <ExercisePickerModal
        open={searching}
        exercises={exercises}
        sectionName={section.name}
        onClose={() => setSearching(false)}
        onAdd={handleAddMany}
      />

      {/* ── Modal: batería de tests (bloque 'test') ── */}
      <TestBatteryPicker
        open={pickingTests}
        initialSelected={section.config?.tests ?? []}
        onClose={() => setPickingTests(false)}
        onConfirm={(tests) => {
          onUpdate({ config: { ...section.config, tests } })
          setPickingTests(false)
        }}
      />

      {/* ── Modal: confirmar eliminación ── */}
      {mounted && confirmDelete && createPortal(
        <div
          role="presentation"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          style={{ background: MODAL_BG, ...MODAL_FONT }}
          onClick={() => setConfirmDelete(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dlg-delete-title"
            className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-[#fff1f2]">
              <Trash2 className="size-6 text-[#dc2626]" />
            </div>
            <h3 id="dlg-delete-title" className="text-[17px] font-bold text-[#0C0E0C]">
              ¿Eliminar &ldquo;{section.name}&rdquo;?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
              Se borran todos los ejercicios del bloque. Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-xl border border-[#E7EAE6] py-3 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => { setConfirmDelete(false); onRemoveSection() }}
                className="flex-1 rounded-xl bg-[#dc2626] py-3 text-[14px] font-bold text-white transition-colors hover:bg-[#b91c1c]"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* ── Modal: confirmar duplicar ── */}
      {mounted && confirmDuplicate && createPortal(
        <div
          role="presentation"
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          style={{ background: MODAL_BG, ...MODAL_FONT }}
          onClick={() => setConfirmDuplicate(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dlg-dup-title"
            className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-[#f0faf4]">
              <Copy className="size-6 text-[#2a6b4a]" />
            </div>
            <h3 id="dlg-dup-title" className="text-[17px] font-bold text-[#0C0E0C]">
              ¿Duplicar &ldquo;{section.name}&rdquo;?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
              Se va a crear una copia del bloque con todos sus ejercicios.
            </p>
            <label className="mt-4 flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={neverAskDuplicate}
                onChange={(e) => setNeverAskDuplicate(e.target.checked)}
                className="size-4 rounded accent-[#2a6b4a]"
              />
              <span className="text-[13px] text-[#667069]">No volver a preguntar</span>
            </label>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDuplicate(false)}
                className="flex-1 rounded-xl border border-[#E7EAE6] py-3 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDuplicate}
                className="flex-1 rounded-xl bg-[var(--admin-btn)] py-3 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
              >
                Duplicar
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}

/* ─── Editor de un día ─── */
// Modal grande: galería de sesiones prearmadas (micro-plantillas) + Testeos.
// Vive detrás de un "Ver todas" para que no tenga el protagonismo de antes.
// Elegís una, queda marcada, y con "Aplicar" se arma el día.
function PrearmedSessionsModal({
  open,
  onClose,
  onApplyPreset,
  onApplyTest,
}: {
  open: boolean
  onClose: () => void
  onApplyPreset: (presetId: SessionPreset['id']) => void
  onApplyTest: (tests: TestBatteryItem[]) => void
}) {
  const features = useFeatures()
  const [mounted, setMounted] = React.useState(false)
  const [selected, setSelected] = React.useState<SessionPreset['id'] | 'test' | null>(null)
  const [pickingBattery, setPickingBattery] = React.useState(false)

  React.useEffect(() => { setMounted(true) }, [])
  React.useEffect(() => { if (!open) { setSelected(null); setPickingBattery(false) } }, [open])

  if (!open || !mounted) return null

  function handleApply() {
    if (!selected) return
    if (selected === 'test') { setPickingBattery(true); return }
    onApplyPreset(selected)
  }

  const MODAL_BG = 'rgba(0,0,0,0.45)'
  const FONT: React.CSSProperties = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[65] flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: MODAL_BG, ...FONT }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sesiones prearmadas"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-t-2xl bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div>
            <h3 className="text-[16px] font-bold text-[#0C0E0C]">Sesiones prearmadas</h3>
            <p className="text-[12px] text-[#8A928C]">Elegí una plantilla y aplicala al día.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#8A928C] hover:bg-[#f3f3f0]" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-2 overflow-y-auto p-5 sm:grid-cols-2">
          {SESSION_PRESETS.map((preset) => {
            const on = selected === preset.id
            const Icon = preset.Icon
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelected(preset.id)}
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${on ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#E7EAE6] hover:bg-[#FAFBF8]'}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: `${preset.color}14`, color: preset.color }}>
                  <Icon className="size-4" stroke={2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-wide" style={{ color: preset.color }}>{preset.eyebrow}</span>
                  <span className="mt-0.5 block text-[13px] font-black text-[#0C0E0C]">{preset.label}</span>
                  <span className="mt-1 block text-[11px] leading-snug text-[#667069]">{preset.hint}</span>
                </span>
              </button>
            )
          })}

          {features.marcas && (
            <button
              type="button"
              onClick={() => setSelected('test')}
              className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${selected === 'test' ? 'border-[#caa300] bg-[#fffbeb]' : 'border-[#E7EAE6] hover:bg-[#FAFBF8]'}`}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg" style={{ background: '#caa30014', color: '#caa300' }}>
                <IconRulerMeasure className="size-4" stroke={2} />
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wide" style={{ color: '#caa300' }}>Marcas</span>
                <span className="mt-0.5 block text-[13px] font-black text-[#0C0E0C]">Testeo</span>
                <span className="mt-1 block text-[11px] leading-snug text-[#667069]">Batería de tests para medir al plantel.</span>
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E7EAE6] px-5 py-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-[#E7EAE6] px-4 py-2.5 text-[14px] font-semibold text-[#0C0E0C] hover:bg-[#FAFBF8]">
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!selected}
            className="rounded-xl bg-[var(--admin-btn)] px-5 py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-opacity disabled:opacity-40"
          >
            Aplicar
          </button>
        </div>
      </div>

      {/* Testeo: elegir la batería antes de aplicar */}
      <TestBatteryPicker
        open={pickingBattery}
        initialSelected={[]}
        onClose={() => setPickingBattery(false)}
        onConfirm={(tests) => { setPickingBattery(false); if (tests.length > 0) onApplyTest(tests) }}
      />
    </div>,
    document.body,
  )
}

function DayEditor({
  day,
  dayIdx,
  exercises,
  totalWeeks,
  onUpdateDay,
  onRemoveDay,
  onDuplicateDay,
  onApplyPreset,
  onAddTestSection,
  onAddSection,
  onUpdateSection,
  onRemoveSection,
  onDuplicateSection,
  onToggleSectionCollapse,
  onAddExercise,
  onUpdateExercise,
  onRemoveExercise,
}: {
  day: RoutineDay
  dayIdx: number
  exercises: LibraryExercise[]
  totalWeeks: number
  onUpdateDay: (patch: Partial<RoutineDay>) => void
  onRemoveDay: () => void
  onDuplicateDay: () => void
  onApplyPreset: (presetId: SessionPreset['id']) => void
  onAddTestSection: (tests: TestBatteryItem[]) => void
  onAddSection: (name: string) => void
  onUpdateSection: (secIdx: number, patch: Partial<RoutineSection>) => void
  onRemoveSection: (secIdx: number) => void
  onDuplicateSection: (secIdx: number) => void
  onToggleSectionCollapse: (secIdx: number) => void
  onAddExercise: (secIdx: number, ex: RoutineExercise) => void
  onUpdateExercise: (secIdx: number, exIdx: number, patch: Partial<RoutineExercise>) => void
  onRemoveExercise: (secIdx: number, exIdx: number) => void
}) {
  const [showPrearmed, setShowPrearmed] = React.useState(false)

  return (
    <div className="flex flex-col gap-4">
      {/* Nombre del día */}
      <div className="flex items-center gap-2 border-b border-[#E7EAE6] pb-4">
        <input
          className="flex-1 bg-transparent text-[15px] font-semibold text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
          value={day.name}
          onChange={(e) => onUpdateDay({ name: e.target.value })}
          placeholder={`Día ${DAY_LABELS[dayIdx] ?? dayIdx + 1} — poné un nombre (ej. Empuje, Piernas…)`}
        />
        <button
          type="button"
          onClick={onDuplicateDay}
          className="shrink-0 rounded-lg border border-[#E7EAE6] px-2.5 py-1 text-[11px] font-medium text-[#667069] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          Duplicar
        </button>
        <button
          type="button"
          onClick={onRemoveDay}
          className="shrink-0 text-[#8A928C] transition-colors hover:text-red-500"
          aria-label="Eliminar día"
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      {/* Sesiones prearmadas — secundario, detrás de "Ver todas" */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#E7EAE6] bg-[#FAFBF8] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#8A928C]">
            <IconLayoutGrid className="size-4" stroke={2} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#0C0E0C]">Sesiones prearmadas</p>
            <p className="truncate text-[11px] text-[#667069]">Plantillas listas: HYROX, CrossFit, Engine, Testeos.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowPrearmed(true)}
          className="shrink-0 rounded-lg border border-[#E7EAE6] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
        >
          Ver todas
        </button>
      </div>

      <PrearmedSessionsModal
        open={showPrearmed}
        onClose={() => setShowPrearmed(false)}
        onApplyPreset={(id) => { onApplyPreset(id); setShowPrearmed(false) }}
        onApplyTest={(tests) => { onAddTestSection(tests); setShowPrearmed(false) }}
      />

      {/* Secciones */}
      <div className="flex flex-col gap-3">
        {day.sections.map((sec, secIdx) => (
          <SectionCard
            key={sec.id}
            section={sec}
            dayId={day.id}
            dayIdx={dayIdx}
            secIdx={secIdx}
            exercises={exercises}
            totalWeeks={totalWeeks}
            onUpdate={(p) => onUpdateSection(secIdx, p)}
            onRemoveSection={() => onRemoveSection(secIdx)}
            onDuplicateSection={() => onDuplicateSection(secIdx)}
            onToggleCollapse={() => onToggleSectionCollapse(secIdx)}
            onAddExercise={(ex) => onAddExercise(secIdx, ex)}
            onUpdateExercise={(exIdx, p) => onUpdateExercise(secIdx, exIdx, p)}
            onRemoveExercise={(exIdx) => onRemoveExercise(secIdx, exIdx)}
          />
        ))}
      </div>

      {/* Agregar bloque */}
      <div className="flex flex-wrap gap-2 pt-1">
        {BLOCK_PRESETS.filter((p) => !day.sections.some((s) => s.name.toLowerCase().includes(p.label.toLowerCase()))).map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onAddSection(p.label)}
            className="flex items-center gap-1.5 rounded-xl border border-dashed border-[#E7EAE6] px-3 py-1.5 text-[12px] font-medium text-[#667069] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
          >
            <p.icon className="size-3.5" stroke={1.75} />
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onAddSection('Bloque personalizado')}
          className="flex items-center gap-1.5 rounded-xl border border-dashed border-[#E7EAE6] px-3 py-1.5 text-[12px] font-medium text-[#667069] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          <Plus className="size-3.5" />
          Personalizado
        </button>
      </div>
    </div>
  )
}

/* ─── Draft persistence ─── */
const DRAFT_KEY = 'blox_draft_routine'
type DraftData = { name: string; days: RoutineDay[]; durAmt: number; durUnit: 'weeks' | 'months' }

/* ─── Componente principal ─── */
type Props = { initialData?: SavedRoutine; routineId?: string; basePath?: string; clubSlug?: string }

export function NuevaRutinaWizard({ initialData, routineId, basePath = '/blox/admin/rutinas', clubSlug }: Props = {}) {
  const router = useRouter()
  const { trainerId, supabase } = useCoach()
  const { plantillas: hasPlantillas } = useFeatures()
  const isEditMode = !!routineId
  const { setItems } = useBreadcrumb()
  const [clubId, setClubId] = React.useState<string | null>(null)
  const [clubIdError, setClubIdError] = React.useState<string | null>(null)
  const isClubMode = !!clubSlug

  React.useEffect(() => {
    if (!clubSlug) {
      setClubId(null)
      setClubIdError(null)
      return
    }

    let cancelled = false
    setClubId(null)
    setClubIdError(null)
    ;(async () => {
      const { data, error } = await supabase.rpc('get_club_id_by_slug', { p_slug: clubSlug })
      if (cancelled) return
      if (error || !data) {
        setClubIdError(error?.message ?? 'No se encontró el club')
        return
      }
      setClubId(data as string)
    })()

    return () => { cancelled = true }
  }, [clubSlug, supabase])

  /* ─── Estado del programa ─── */
  const [name, setName] = React.useState(() => initialData?.name ?? '')
  const [durAmt, setDurAmt] = React.useState(() => initialData?.durationWeeks ?? 4)
  const [durUnit, setDurUnit] = React.useState<'weeks' | 'months'>('weeks')
  const [days, setDays] = React.useState<RoutineDay[]>(() =>
    initialData?.days.length ? structuredClone(initialData.days) : [newDay()],
  )
  const [activeDayIdx, setActiveDayIdx] = React.useState(0)

  /* ─── Draft: banner de recuperación + indicador de guardado ─── */
  const [pendingDraft, setPendingDraft] = React.useState<DraftData | null>(null)
  const [draftSaved, setDraftSaved] = React.useState(false)
  const saveDraftTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const skipFirstSave = React.useRef(true)

  /* ─── Breadcrumb para el topbar ─── */
  React.useEffect(() => {
    setItems([
      { label: 'Rutinas', href: basePath },
      { label: name.trim() || (isEditMode ? 'Editar rutina' : 'Nueva rutina') },
    ])
    return () => setItems([])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, isEditMode, basePath])

  // Detectar borrador al montar (solo en modo nueva rutina)
  React.useEffect(() => {
    if (isEditMode) return
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as DraftData
      if (parsed.name?.trim() || parsed.days?.some((d) => d.sections.some((s) => s.exercises.length > 0))) {
        setPendingDraft(parsed)
      }
    } catch { /* ignorar */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Auto-guardar borrador a localStorage (debounced 800ms)
  React.useEffect(() => {
    if (isEditMode) return
    if (skipFirstSave.current) { skipFirstSave.current = false; return }
    clearTimeout(saveDraftTimer.current)
    saveDraftTimer.current = setTimeout(() => {
      try {
        const draft: DraftData = { name, days: structuredClone(days), durAmt, durUnit }
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
        setDraftSaved(true)
      } catch { /* storage lleno — ignorar */ }
    }, 800)
    return () => clearTimeout(saveDraftTimer.current)
  }, [isEditMode, name, days, durAmt, durUnit])

  function handleRecoverDraft() {
    if (!pendingDraft) return
    setName(pendingDraft.name)
    setDays(pendingDraft.days)
    setDurAmt(pendingDraft.durAmt)
    setDurUnit(pendingDraft.durUnit)
    setActiveDayIdx(0)
    setPendingDraft(null)
    toast.success('Borrador recuperado')
  }

  function handleDismissDraft() {
    localStorage.removeItem(DRAFT_KEY)
    setPendingDraft(null)
  }

  /* ─── Biblioteca de ejercicios (cargada 1 vez) ─── */
  const [libraryExercises, setLibraryExercises] = React.useState<LibraryExercise[]>([])
  React.useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
        const json = (await res.json()) as { ok?: boolean; data?: LibraryExercise[] }
        if (json.ok && Array.isArray(json.data)) setLibraryExercises(json.data)
      } catch { /* fallback silencioso */ }
    })()
  }, [])

  /* ─── Importar desde Excel (sessionStorage) ─── */
  React.useEffect(() => {
    if (isEditMode) return
    try {
      const raw = sessionStorage.getItem('blox_import_days')
      if (raw) {
        const imported = JSON.parse(raw) as RoutineDay[]
        if (Array.isArray(imported) && imported.length > 0) {
          setDays(imported)
          toast.success(`${imported.length} día${imported.length > 1 ? 's' : ''} importados desde Excel`)
        }
        sessionStorage.removeItem('blox_import_days')
      }
    } catch { /* ignorar */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [saving, setSaving] = React.useState(false)
  const [showArchiveConfirm, setShowArchiveConfirm] = React.useState(false)
  const [archiving, setArchiving] = React.useState(false)
  const [archiveAffectedCount, setArchiveAffectedCount] = React.useState(0)
  const [showPeriodization, setShowPeriodization] = React.useState(false)
  const [pendingPresetReplacement, setPendingPresetReplacement] = React.useState<{
    dayIdx: number
    presetId: SessionPreset['id']
  } | null>(null)

  async function handleShowArchiveModal() {
    if (!routineId) return
    const { count } = await supabase
      .from('routine_assignments')
      .select('*', { count: 'exact', head: true })
      .eq('routine_id', routineId)
      .is('unassigned_at', null)
    setArchiveAffectedCount(count ?? 0)
    setShowArchiveConfirm(true)
  }

  async function handleArchiveRoutine() {
    if (!routineId) return
    setArchiving(true)
    try {
      await archiveRoutineRepo(supabase, routineId)
      toast.success('Rutina archivada')
      router.push(basePath)
      router.refresh()
    } catch {
      toast.error('No se pudo archivar la rutina')
      setArchiving(false)
    }
  }

  /* ─── Operaciones sobre días ─── */
  function addDay() {
    setDays((p) => { const next = [...p, newDay()]; setActiveDayIdx(next.length - 1); return next })
  }

  function duplicateDay(idx: number) {
    const src = days[idx]
    if (!src) return
    const dup: RoutineDay = {
      ...structuredClone(src),
      id: crypto.randomUUID(),
      name: src.name ? `${src.name} (copia)` : '',
      sections: src.sections.map((s) => ({
        ...structuredClone(s),
        id: crypto.randomUUID(),
        exercises: s.exercises.map((ex) => ({ ...structuredClone(ex), id: crypto.randomUUID() })),
      })),
    }
    setDays((p) => {
      const next = [...p.slice(0, idx + 1), dup, ...p.slice(idx + 1)]
      setActiveDayIdx(idx + 1)
      return next
    })
  }

  function applySessionPreset(dayIdx: number, presetId: SessionPreset['id']) {
    const day = days[dayIdx]
    if (!day) return
    if (!isStarterRoutineDay(day)) {
      setPendingPresetReplacement({ dayIdx, presetId })
      return
    }

    const preset = buildSessionPreset(presetId)
    setDays((prev) => prev.map((d, i) => {
      if (i !== dayIdx) return d
      return replaceDayWithPreset(d, preset)
    }))
    toast.success('Sesión armada')
  }

  function confirmPresetReplacement() {
    if (!pendingPresetReplacement) return
    const { dayIdx, presetId } = pendingPresetReplacement
    const preset = buildSessionPreset(presetId)
    setDays((prev) => prev.map((d, i) => {
      if (i !== dayIdx) return d
      return replaceDayWithPreset(d, preset)
    }))
    setActiveDayIdx(dayIdx)
    setPendingPresetReplacement(null)
    toast.success('Sesión reemplazada')
  }

  function removeDay(idx: number) {
    if (days.length <= 1) { toast.error('Necesitás al menos un día'); return }
    const d = days[idx]
    if (!d) return
    const hasContent = d.sections.some((s) => s.exercises.length > 0)
    if (hasContent && !window.confirm('¿Eliminar este día y todo su contenido?')) return
    setDays((p) => {
      const next = p.filter((_, i) => i !== idx)
      setActiveDayIdx(Math.min(idx, next.length - 1))
      return next
    })
  }

  function updateDay(idx: number, patch: Partial<RoutineDay>) {
    setDays((p) => p.map((d, i) => i === idx ? { ...d, ...patch } : d))
  }

  /* ─── Operaciones sobre secciones ─── */
  function addSection(dayIdx: number, name: string) {
    setDays((p) => p.map((d, i) => i !== dayIdx ? d : { ...d, sections: [...d.sections, newSection(name)] }))
  }

  // Agrega un bloque de testeo (con la batería elegida) al día — desde el modal
  // de sesiones prearmadas. Los resultados se cargan después (atleta/coach).
  function addTestSection(dayIdx: number, tests: TestBatteryItem[]) {
    setDays((p) => p.map((d, i) => i !== dayIdx ? d : {
      ...d,
      sections: [...d.sections, newSection('Testeo', 'test', { tests })],
    }))
    toast.success(`Bloque de testeo agregado (${tests.length} ${tests.length === 1 ? 'test' : 'tests'})`)
  }

  function updateSection(dayIdx: number, secIdx: number, patch: Partial<RoutineSection>) {
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.map((s, si) => si !== secIdx ? s : { ...s, ...patch }),
    }))
  }

  function removeSection(dayIdx: number, secIdx: number) {
    // La confirmación ya la hace el modal branded del bloque (setConfirmDelete).
    // Nada de window.confirm acá: evita la doble confirmación.
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.filter((_, si) => si !== secIdx),
    }))
  }

  function duplicateSection(dayIdx: number, secIdx: number) {
    const src = days[dayIdx]?.sections[secIdx]
    if (!src) return
    const dup: RoutineSection = {
      ...structuredClone(src),
      id: crypto.randomUUID(),
      name: src.name ? `${src.name} (copia)` : 'Bloque',
      exercises: src.exercises.map((ex) => ({ ...structuredClone(ex), id: crypto.randomUUID() })),
    }
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: [...d.sections.slice(0, secIdx + 1), dup, ...d.sections.slice(secIdx + 1)],
    }))
  }

  function toggleSectionCollapse(dayIdx: number, secIdx: number) {
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.map((s, si) => si !== secIdx ? s : { ...s, collapsed: !s.collapsed }),
    }))
  }

  /* ─── Operaciones sobre ejercicios ─── */
  function addExercise(dayIdx: number, secIdx: number, ex: RoutineExercise) {
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.map((s, si) => si !== secIdx ? s : { ...s, exercises: [...s.exercises, ex] }),
    }))
  }

  function updateExercise(dayIdx: number, secIdx: number, exIdx: number, patch: Partial<RoutineExercise>) {
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.map((s, si) => si !== secIdx ? s : {
        ...s,
        exercises: s.exercises.map((ex, ei) => ei !== exIdx ? ex : { ...ex, ...patch }),
      }),
    }))
  }

  function removeExercise(dayIdx: number, secIdx: number, exIdx: number) {
    setDays((p) => p.map((d, di) => di !== dayIdx ? d : {
      ...d,
      sections: d.sections.map((s, si) => si !== secIdx ? s : {
        ...s,
        exercises: s.exercises.filter((_, ei) => ei !== exIdx),
      }),
    }))
  }

  /* ─── Guardar ─── */
  function durWeeksApprox() {
    return durUnit === 'weeks' ? durAmt : durAmt * 4
  }

  async function saveRoutine(redirectTo?: string) {
    if (saving) return
    const n = name.trim()
    if (!n) { toast.error('Escribí un nombre para el programa'); return }
    if (days.length === 0) { toast.error('Agregá al menos un día'); return }
    if (isClubMode && !clubId) {
      toast.error(clubIdError ?? 'Todavía no se pudo cargar el club')
      return
    }

    setSaving(true)
    const startDate = initialData?.startDateIso
      ? initialData.startDateIso
      : new Date(todayLocalDateKey() + 'T12:00:00').toISOString()

    const routineInput = {
      trainerId,
      clubId: isClubMode ? clubId : undefined,
      name: n,
      description: null,
      durationWeeks: durWeeksApprox(),
      startDateIso: startDate,
      days: structuredClone(days),
      assignedClientIds: initialData?.assignedClientIds ?? [],
      status: 'active' as const,
      shareToken: initialData?.shareToken ?? null,
    }

    try {
      let nextRoutineId = routineId
      if (isEditMode && routineId) {
        await updateRoutine(supabase, routineId, routineInput)
      } else {
        const created = await saveRoutineToSupabase(supabase, routineInput)
        nextRoutineId = created.id
      }

      if (!redirectTo) {
        toast.success(isEditMode ? `Rutina "${n}" actualizada` : `"${n}" creada. Elegí atletas para asignarla`)
      }
      if (!isEditMode) localStorage.removeItem(DRAFT_KEY)
      const nextUrl = redirectTo ?? (nextRoutineId ? `${basePath}/${nextRoutineId}/asignar` : basePath)
      router.push(nextUrl)
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo guardar: ${msg}`)
      setSaving(false)
    }
  }

  const activeDay = days[activeDayIdx]

  /* ─── Periodización: curva del mesociclo computada en vivo ─── */
  const periodization = React.useMemo(
    () => computePeriodization(days, durWeeksApprox()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [days, durAmt, durUnit],
  )
  const hasAnyExercise = countExercises(days) > 0
  const pendingPreset = pendingPresetReplacement
    ? SESSION_PRESETS.find((preset) => preset.id === pendingPresetReplacement.presetId)
    : null
  const PendingPresetIcon = pendingPreset?.Icon
  const pendingReplacementDay = pendingPresetReplacement ? days[pendingPresetReplacement.dayIdx] : undefined
  const pendingReplacementExercises = pendingReplacementDay ? countExercises([pendingReplacementDay]) : 0
  const pendingReplacementBlocks = pendingReplacementDay?.sections.length ?? 0

  /* ─── RENDER ─── */
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#FAFBF8]" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
      {/* ── Header ── */}
      <header className="sticky top-0 z-20 border-b border-[#E7EAE6] bg-white">
        <div className="flex items-center gap-3 px-4 py-3">
          <input
            className="min-w-0 flex-1 bg-transparent text-[15px] font-bold text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del programa de entrenamiento…"
          />

          {isEditMode && (
            <button
              type="button"
              onClick={() => void handleShowArchiveModal()}
              title="Archivar rutina"
              className="shrink-0 flex items-center justify-center rounded-xl border border-[#E7EAE6] p-2 text-[#667069] transition-colors hover:border-[#fecaca] hover:bg-[#fff8f8] hover:text-[#dc2626]"
            >
              <Archive className="size-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (saving) return
              if (!name.trim()) { toast.error('Escribí un nombre para el programa'); return }
              if (isEditMode && routineId) {
                void saveRoutine(`${basePath}/${routineId}/asignar`)
              } else {
                void saveRoutine()
              }
            }}
            disabled={saving}
            aria-busy={saving}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 py-2 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-all hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {saving ? 'Continuando…' : 'Continuar y asignar →'}
          </button>
        </div>

        {/* Estadísticas */}
        <div className="flex items-center gap-4 border-t border-[#f0efe9] px-4 py-1.5">
          <span className="text-[11px] text-[#667069]">
            <strong className="text-[#0C0E0C]">{days.length}</strong> días
          </span>
          <span className="text-[11px] text-[#667069]">
            <strong className="text-[#0C0E0C]">{countExercises(days)}</strong> ejercicios
          </span>
          <span className="text-[11px] text-[#667069]">
            <strong className="text-[#0C0E0C]">{countSets(days)}</strong> series totales
          </span>
          <button
            type="button"
            onClick={() => {
              if (!hasPlantillas) {
                toast('Desbloqueá Periodización con el plan Coach', { description: 'Visualizá la curva de carga de tu mesociclo.' })
                return
              }
              setShowPeriodization(true)
            }}
            disabled={!hasAnyExercise}
            className="flex items-center gap-1 text-[11px] font-semibold text-[#2a6b4a] transition-opacity hover:opacity-70 disabled:opacity-30"
          >
            {hasPlantillas ? <BarChart3 className="size-3.5" /> : <Lock className="size-3.5" />}
            Periodización
          </button>
          {draftSaved && !isEditMode && (
            <span className="ml-auto text-[10px] font-medium text-[#10b981]">Borrador guardado</span>
          )}
        </div>

        {/* Tabs de días */}
        <div className="flex items-center gap-1 overflow-x-auto px-3 pb-2 pt-1 scrollbar-none">
          {days.map((d, idx) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveDayIdx(idx)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                activeDayIdx === idx
                  ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                  : 'bg-[#f0efe9] text-[#667069] hover:bg-[#D9DED9]'
              }`}
            >
              {d.name ? (d.name.length > 12 ? d.name.slice(0, 12) + '…' : d.name) : `Día ${DAY_LABELS[idx] ?? idx + 1}`}
            </button>
          ))}
          <button
            type="button"
            onClick={addDay}
            className="shrink-0 flex items-center gap-1 rounded-lg bg-[#f0efe9] px-2.5 py-1.5 text-[12px] font-semibold text-[#667069] transition-colors hover:bg-[#D9DED9]"
          >
            <Plus className="size-3" />
            Día
          </button>
        </div>
      </header>

      {/* ── Banner: recuperar borrador ── */}
      {pendingDraft && (
        <div className="border-b border-[#fde68a] bg-[#fffbeb] px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-[#92400e]">
              Tenés un borrador sin guardar. ¿Querés recuperarlo?
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleRecoverDraft}
                className="rounded-lg bg-[#d97706] px-3 py-1 text-[12px] font-bold text-white transition-colors hover:bg-[#b45309]"
              >
                Recuperar
              </button>
              <button
                type="button"
                onClick={handleDismissDraft}
                className="rounded-lg border border-[#fde68a] px-3 py-1 text-[12px] font-medium text-[#92400e] transition-colors hover:bg-[#fef3c7]"
              >
                Empezar de cero
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Editor del día activo ── */}
      <div className="flex-1 overflow-y-auto px-4 py-5 pb-20">
        {activeDay ? (
          <DayEditor
            day={activeDay}
            dayIdx={activeDayIdx}
            exercises={libraryExercises}
            totalWeeks={durWeeksApprox()}
            onUpdateDay={(p) => updateDay(activeDayIdx, p)}
            onRemoveDay={() => removeDay(activeDayIdx)}
            onDuplicateDay={() => duplicateDay(activeDayIdx)}
            onApplyPreset={(presetId) => applySessionPreset(activeDayIdx, presetId)}
            onAddTestSection={(tests) => addTestSection(activeDayIdx, tests)}
            onAddSection={(n) => addSection(activeDayIdx, n)}
            onUpdateSection={(si, p) => updateSection(activeDayIdx, si, p)}
            onRemoveSection={(si) => removeSection(activeDayIdx, si)}
            onDuplicateSection={(si) => duplicateSection(activeDayIdx, si)}
            onToggleSectionCollapse={(si) => toggleSectionCollapse(activeDayIdx, si)}
            onAddExercise={(si, ex) => addExercise(activeDayIdx, si, ex)}
            onUpdateExercise={(si, ei, p) => updateExercise(activeDayIdx, si, ei, p)}
            onRemoveExercise={(si, ei) => removeExercise(activeDayIdx, si, ei)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
            <Dumbbell className="size-8 text-[#d1d0cb]" />
            <p className="text-[14px] text-[#667069]">No hay días. Agregá el primero.</p>
            <button type="button" onClick={addDay} className="blox-btn-primary" style={{ borderRadius: 12 }}>
              <Plus className="size-4" /> Agregar día
            </button>
          </div>
        )}
      </div>

      {/* Modal: reemplazar preset del día */}
      {pendingPresetReplacement && pendingPreset && (
        <div
          role="presentation"
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
          style={{ background: 'rgba(12,14,12,0.48)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
          onClick={(e) => { if (e.target === e.currentTarget) setPendingPresetReplacement(null) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Reemplazar sesión"
            className="w-full max-w-md rounded-t-3xl border border-[#E7EAE6] bg-white p-5 shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-2xl"
                  style={{ background: `${pendingPreset.color}14`, color: pendingPreset.color }}
                >
                  {PendingPresetIcon && <PendingPresetIcon className="size-5" stroke={2} />}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: pendingPreset.color }}>
                    {pendingPreset.eyebrow}
                  </p>
                  <h3 className="mt-0.5 text-[18px] font-black leading-tight text-[#0C0E0C]">
                    ¿Reemplazar por {pendingPreset.label}?
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingPresetReplacement(null)}
                className="rounded-xl p-1.5 text-[#667069] transition-colors hover:bg-[#F3F5F1] hover:text-[#0C0E0C] active:scale-[0.97]"
                aria-label="Cerrar"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-[#E7EAE6] bg-[#FAFBF8] p-3">
              <p className="text-[13px] leading-relaxed text-[#47524B]">
                Este día ya tiene {pendingReplacementBlocks} bloque{pendingReplacementBlocks !== 1 ? 's' : ''}
                {pendingReplacementExercises > 0
                  ? ` y ${pendingReplacementExercises} ejercicio${pendingReplacementExercises !== 1 ? 's' : ''}`
                  : ''}. Si seguís, se cambia toda la estructura por el preset elegido.
              </p>
              <p className="mt-2 text-[12px] font-semibold text-[#8A4B00]">
                No se va a agregar abajo: se reemplaza la sesión actual.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPendingPresetReplacement(null)}
                className="rounded-xl border border-[#E7EAE6] px-4 py-3 text-[14px] font-bold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8] active:scale-[0.98]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmPresetReplacement}
                className="rounded-xl bg-[var(--admin-btn)] px-4 py-3 text-[14px] font-black text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
              >
                Reemplazar sesión
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: periodización del programa */}
      {showPeriodization && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowPeriodization(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Periodización del programa"
            className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-[16px] font-bold text-[#0C0E0C]">
                  <BarChart3 className="size-4 text-[#2a6b4a]" />
                  Periodización
                </h2>
                <p className="text-[12px] text-[#667069]">
                  La curva de carga de las {durWeeksApprox()} semanas del programa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPeriodization(false)}
                className="text-[#667069] hover:text-[#0C0E0C]"
                aria-label="Cerrar"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {hasAnyExercise ? (
                <>
                  <PeriodizationChart summary={periodization} />

                  {!periodization.hasProgression && (
                    <p className="mt-4 rounded-xl bg-[#fffbeb] px-3 py-2.5 text-[12px] leading-relaxed text-[#92400e]">
                      Todavía no programaste ninguna progresión. La curva es plana porque la carga es fija
                      todas las semanas. Activá <strong>Progresión</strong> en un ejercicio (ícono de progresión) para
                      ver la onda del mesociclo.
                    </p>
                  )}

                  {/* Resumen por semana */}
                  <div className="mt-5">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#667069]">
                      Detalle por semana
                    </p>
                    <div className="overflow-hidden rounded-lg border border-[#E7EAE6]">
                      {periodization.weeks.map((w, i) => (
                        <div
                          key={w.week}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] ${
                            i > 0 ? 'border-t border-[#f3f4f2]' : ''
                          } ${w.isDeload ? 'bg-[#fffbeb]' : 'bg-white'}`}
                        >
                          <span className="flex items-center gap-2 font-semibold text-[#0C0E0C]">
                            Semana {w.week}
                            {w.isDeload && (
                              <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-bold text-[#d97706]">
                                deload
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-3 text-[12px] text-[#667069]">
                            <span><strong className="text-[#0C0E0C]">{w.totalSets}</strong> series</span>
                            {w.tonnage > 0 && (
                              <span><strong className="text-[#0C0E0C]">{w.tonnage.toLocaleString('es-AR')}</strong> kg</span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center gap-3 py-12 text-center">
                  <BarChart3 className="size-8 text-[#d1d0cb]" />
                  <p className="text-[13px] text-[#667069]">
                    Agregá ejercicios para ver la periodización del programa.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: confirmar archivado de rutina */}
      {showArchiveConfirm && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.45)', fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowArchiveConfirm(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#fff7ed]">
              <Archive className="size-6 text-[#d97706]" />
            </div>
            <h3 className="text-[17px] font-bold text-[#0C0E0C]">¿Archivar &ldquo;{name}&rdquo;?</h3>
            <div className="mt-2 space-y-1 text-[13px] leading-relaxed text-[#667069]">
              <p>Esta rutina dejará de estar disponible para todos los alumnos que la tienen asignada.</p>
              {archiveAffectedCount > 0 && (
                <p className="font-semibold text-[#d97706]">
                  Afecta a {archiveAffectedCount} alumno{archiveAffectedCount !== 1 ? 's' : ''}.
                </p>
              )}
            </div>
            <p className="mt-1.5 text-[12px] text-[#8A928C]">
              Podés restaurarla como borrador desde la sección de archivadas.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                disabled={archiving}
                className="flex-1 rounded-xl border border-[#E7EAE6] py-2.5 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleArchiveRoutine}
                disabled={archiving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d97706] py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#b45309] disabled:opacity-50"
              >
                {archiving ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : 'Sí, archivar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
