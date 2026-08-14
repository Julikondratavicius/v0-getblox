'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { IconArchive as Archive, IconChartBar as BarChart3, IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconCopy as Copy, IconBarbell as Dumbbell, IconLink as Link2, IconLoader2 as Loader2, IconLock as Lock, IconPlus as Plus, IconSearch as Search, IconSettings as Settings2, IconStopwatch as Timer, IconTrendingUp as TrendingUp, IconTrash as Trash2, IconX as X } from '@tabler/icons-react'
import { IconFlame, IconHeartbeat, IconTarget, IconStretching, IconCheck as Check, IconBolt, IconRun, IconRepeat, IconClockHour4 } from '@tabler/icons-react'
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
import { saveRoutine as saveRoutineToSupabase, updateRoutine, archiveRoutine as archiveRoutineRepo, findRoutineByName, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { IconMessage2 as MessageSquare } from '@tabler/icons-react'
import {
  MEASURE_OPTIONS,
  LOAD_OPTIONS,
  WEIGHT_UNIT_OPTIONS,
  manualPrescription,
  prescriptionFromLegacy,
  weightTypeFromUnit,
} from '@/lib/blox-admin/prescription'
import { useFeatures } from '@/hooks/useFeatures'
import type {
  LibraryExercise,
  LoadType,
  MeasureType,
  Prescription,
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
// Los tipos de bloque = lo que elegís al agregar. Name-based (sin BlockType) →
// siempre una lista simple de ejercicios, sin editores especiales ni trampas.
const BLOCK_PRESETS = [
  { label: 'Entrada en calor', icon: IconFlame },
  { label: 'Fuerza', icon: Dumbbell },
  { label: 'Accesorio', icon: IconTarget },
  { label: 'Metcon', icon: IconBolt },
  { label: 'Carrera', icon: IconRun },
  { label: 'Core', icon: IconHeartbeat },
  { label: 'Vuelta a la calma', icon: IconStretching },
] as const

// Bloques con formato propio: el atleta los ve nativos y llevan una config chica.
// format se reusa: amrap/emom del motor metcon; 'rft' = circuito (rondas + descanso).
const RECOMMENDED_TYPED: { label: string; icon: typeof IconBolt; type: BlockType; config: BlockConfig }[] = [
  { label: 'AMRAP', icon: IconClockHour4, type: 'metcon', config: { format: 'amrap', timeCapSec: 720 } },
  { label: 'Circuito', icon: IconRepeat, type: 'metcon', config: { format: 'rft', rounds: 4 } },
  { label: 'EMOM', icon: IconBolt, type: 'metcon', config: { format: 'emom', rounds: 4 } },
]

/** Etiqueta corta del bloque: prioriza el formato (AMRAP/EMOM/Circuito) sobre el tipo. */
function blockKindLabel(section: RoutineSection): string | null {
  const fmt = section.config?.format
  if (fmt === 'amrap') return 'AMRAP'
  if (fmt === 'emom') return 'EMOM'
  if (fmt === 'rft') return 'Circuito'
  if (section.type && section.type !== 'strength') return blockTypeMeta(section.type).short
  return null
}

const WEIGHT_LABELS: Record<WeightType, string> = {
  kg: 'kg',
  pct_rm: '%RM',
  rpe: 'RPE',
  bw: 'BW',
}

const DAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

/**
 * Label chico arriba de cada input de parámetro del ejercicio (series, reps, carga…).
 * Alto fijo: los labels que además son selectores (medida/carga) usan la misma
 * caja, así todas las columnas de la fila arrancan y terminan en la misma línea.
 */
const ROW_LABEL_CLS = 'mb-1 flex h-4 items-center text-[9px] font-bold uppercase tracking-wide text-[#737373]'

/* ─── Constructores ─── */
function newExercise(): RoutineExercise {
  return { id: crypto.randomUUID(), name: '', sets: '', reps: '', weight: '', weightType: 'kg', rest: '', notes: '', videoUrl: '' }
}
function exFromLibrary(lib: LibraryExercise): RoutineExercise {
  const isTime = lib.measurementType === 'time'
  return {
    id: crypto.randomUUID(),
    name: lib.name,
    sets: '',
    reps: '',
    durationSeconds: isTime ? '' : undefined,
    measurementType: lib.measurementType,
    weight: '',
    weightType: isTime ? 'bw' : 'kg',
    rest: '',
    notes: lib.notes ?? '',
    libraryId: lib.id,
    videoUrl: lib.videoUrl ?? '',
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
  // Arranca vacío: el coach agrega su primer bloque desde el empty state.
  return { id: crypto.randomUUID(), name: '', collapsed: false, sections: [] }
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
    <div className="border-t border-[#F5F5F5] bg-[#FAFAFA] px-3 py-3">
      {/* Header: título + toggle Fija/Progresiva + cerrar */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <TrendingUp className="size-3.5 text-[#2a6b4a]" aria-hidden="true" />
          <span className="text-[12px] font-bold text-[#0A0A0A]">Progresión semanal</span>
        </div>
        <div className="flex flex-1 items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 rounded-lg bg-[#E5E5E5] p-0.5">
            <button
              type="button"
              onClick={disable}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                !enabled ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#525252]'
              }`}
            >
              Fija
            </button>
            <button
              type="button"
              onClick={enable}
              disabled={!canProgressWeight}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                enabled ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] shadow-sm' : 'text-[#525252]'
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
        <p className="mt-2 text-[11px] leading-relaxed text-[#525252]">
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
                    : 'border border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]'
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
                <span className="text-[11px] text-[#525252]">Cada semana</span>
                <span className="text-[11px] font-bold text-[#2a6b4a]">+</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  className="w-14 rounded-lg border border-[#E5E5E5] bg-white py-1 text-center text-[12px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
                  value={step}
                  onChange={(e) => regenLinear({ step: parseNum(e.target.value) ?? 0 })}
                  aria-label="Incremento por semana"
                />
                <div className="flex items-center gap-0.5 rounded-lg bg-[#E5E5E5] p-0.5">
                  <button
                    type="button"
                    onClick={() => regenLinear({ stepUnit: 'kg' })}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      stepUnit === 'kg' ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#525252]'
                    }`}
                  >
                    {unit || 'abs'}
                  </button>
                  <button
                    type="button"
                    onClick={() => regenLinear({ stepUnit: 'pct' })}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                      stepUnit === 'pct' ? 'bg-white text-[#0A0A0A] shadow-sm' : 'text-[#525252]'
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
                <span className="text-[11px] text-[#525252]">Deload última semana</span>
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
                      : 'border-[#E5E5E5] bg-white'
                  }`}
                  style={{ minWidth: 56 }}
                >
                  <span className={`text-[9px] font-bold uppercase tracking-wide ${w.isDeload ? 'text-[#d97706]' : 'text-[#a8a7a2]'}`}>
                    Sem {i + 1}
                  </span>
                  {isManual ? (
                    <input
                      className="w-12 bg-transparent text-center text-[13px] font-bold text-[#0A0A0A] outline-none"
                      value={w.weight ?? ''}
                      onChange={(e) => updateWeek(i, { weight: e.target.value })}
                      placeholder="—"
                      aria-label={`Carga semana ${i + 1}`}
                    />
                  ) : (
                    <span className="text-[13px] font-bold text-[#0A0A0A]">{w.weight?.trim() || '—'}</span>
                  )}
                  {isManual ? (
                    <button
                      type="button"
                      onClick={() => updateWeek(i, { isDeload: !w.isDeload })}
                      className={`text-[9px] font-semibold transition-colors ${
                        w.isDeload ? 'text-[#d97706]' : 'text-[#737373] hover:text-[#d97706]'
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

/**
 * Instrucciones adicionales del ejercicio (los "comentarios" del coach).
 *
 * Es el canal del coach para hablarle al atleta dentro de la rutina — core del
 * producto —, así que está en todas las cuentas y en todos los planes, no solo
 * en la fila v2.
 */
function ExerciseNotesButton({
  ex, onUpdate,
}: {
  ex: RoutineExercise
  onUpdate: (p: Partial<RoutineExercise>) => void
}) {
  const [open, setOpen] = React.useState(false)
  const has = !!ex.notes?.trim()

  function confirm() {
    const el = document.getElementById(`notes-${ex.id}`) as HTMLTextAreaElement | null
    const v = el?.value.trim() ?? ''
    onUpdate({ notes: v })
    setOpen(false)
    if (v && !has) toast.success('Comentario agregado')
    else if (!v && has) toast('Comentario quitado')
  }

  return (
    <>
      <IconTooltip label={has ? 'Editar instrucciones' : 'Instrucciones adicionales'}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Instrucciones adicionales"
          className={`relative cursor-pointer rounded-lg p-2 transition-colors ${
            has ? 'text-[#2a6b4a]' : 'text-[#737373] hover:bg-[#F5F5F5] hover:text-[#525252]'
          }`}
        >
          <MessageSquare className="size-4" />
          {has && (
            <span className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-[#2a6b4a] text-[9px] font-bold text-white">1</span>
          )}
        </button>
      </IconTooltip>

      {open && createPortal(
        <div role="presentation" className="fixed inset-0 z-[60] flex items-center justify-center p-4" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
          <div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-5">
            <h3 className="text-[15px] font-bold text-[#0A0A0A]">Instrucciones adicionales</h3>
            <p className="mt-0.5 text-[12px] text-[#737373]">{ex.name?.trim() || 'Ejercicio sin nombre'}</p>
            <textarea
              autoFocus
              defaultValue={ex.notes ?? ''}
              id={`notes-${ex.id}`}
              rows={4}
              placeholder="Indicaciones para el atleta: técnica, sensación, advertencias…"
              className="mt-3 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 py-2.5 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)}
                className="h-10 cursor-pointer rounded-xl border border-[#E5E5E5] bg-white px-4 text-[13px] font-bold text-[#525252]">Cancelar</button>
              <button type="button" onClick={confirm}
                className="h-10 cursor-pointer rounded-xl bg-[var(--admin-btn)] px-5 text-[13px] font-bold text-[var(--admin-btn-fg)]">Confirmar</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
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
  const isFree = ex.freeText != null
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

  // Alterna entre prescripción estructurada (series×reps) y texto libre.
  function toggleFreeMode() {
    if (isFree) {
      onUpdate({ freeText: undefined, measurementType: 'reps_weight', reps: ex.reps || '10', sets: ex.sets || '3' })
    } else {
      onUpdate({ freeText: '', measurementType: 'reps_weight', durationSeconds: undefined })
    }
  }

  return (
    <div className="border-b border-[#f0efe9] last:border-0">
      {/* ── Fila 1: número + nombre + acciones ── */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
        <span
          aria-hidden="true"
          className="w-5 shrink-0 text-center text-[11px] font-bold text-[#737373]"
        >
          {index + 1}
        </span>

        <input
          className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#0A0A0A] outline-none placeholder:text-[#737373]"
          value={ex.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre del ejercicio"
          aria-label={`Ejercicio ${index + 1} — nombre`}
        />

        {/* Acciones: siempre visibles en mobile */}
        <div className="flex shrink-0 items-center gap-1">
          {!isTimeMode && (
            <IconTooltip label={hasPlantillas ? (hasProg ? 'Progresión activa' : 'Progresión semanal') : 'Progresión semanal · Plan Coach'}>
              <button
                type="button"
                onClick={() => {
                  if (!hasPlantillas) { toast.error('Progresión semanal disponible en el plan Coach'); return }
                  setShowProgression((v) => !v)
                }}
                aria-label={hasProg ? 'Editar progresión semanal' : 'Agregar progresión semanal'}
                className={`cursor-pointer rounded-lg p-2 transition-colors ${
                  !hasPlantillas ? 'text-[#737373]' :
                  hasProg ? 'bg-[#f0faf4] text-[#2a6b4a]' : 'text-[#737373] hover:bg-[#F5F5F5] hover:text-[#525252]'
                }`}
              >
                {hasPlantillas ? <TrendingUp className="size-4" /> : <Lock className="size-4" />}
              </button>
            </IconTooltip>
          )}
          <ExerciseNotesButton ex={ex} onUpdate={onUpdate} />
          <IconTooltip label={ex.videoUrl ? 'Editar link de video' : 'Agregar link de video'}>
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              aria-label={ex.videoUrl ? 'Editar link de video' : 'Agregar link de video'}
              className={`cursor-pointer rounded-lg p-2 transition-colors ${
                ex.videoUrl ? 'text-[#2a6b4a]' : 'text-[#737373] hover:bg-[#F5F5F5] hover:text-[#525252]'
              }`}
            >
              <Link2 className="size-4" />
            </button>
          </IconTooltip>
          <IconTooltip label="Quitar ejercicio">
            <button
              type="button"
              onClick={onRemove}
              aria-label="Quitar ejercicio"
              className="cursor-pointer rounded-lg p-2 text-[#d1d0cb] transition-colors hover:bg-[#fff5f5] hover:text-[#f87171] active:text-[#ef4444]"
            >
              <Trash2 className="size-4" />
            </button>
          </IconTooltip>
        </div>
      </div>

      {/* ── Fila 2: parámetros — cada input con su label arriba para lectura y click claros ── */}
      <div className="flex flex-wrap items-end gap-x-3 gap-y-2.5 px-3 pb-3 pl-10">
        {isFree ? (
          /* Detalle libre — HYROX/CrossFit: distancias, AMRAP, máx reps… */
          <label className="min-w-0 flex-1">
            <span className={ROW_LABEL_CLS + ' text-[#a98a3a]'}>Detalle</span>
            <input
              className="w-full rounded-lg border border-[#caa300]/50 bg-[#fffbeb] px-2.5 py-2 text-[13px] text-[#0A0A0A] outline-none focus:border-[#caa300] placeholder:text-[#a98a3a]"
              value={ex.freeText ?? ''}
              onChange={(e) => onUpdate({ freeText: e.target.value })}
              placeholder="Ej: 1000m · AMRAP 10 · máx reps · 50m sled push…"
              aria-label="Detalle libre"
            />
          </label>
        ) : (
          <>
            <label className="shrink-0">
              <span className={ROW_LABEL_CLS}>Series</span>
              <input
                className="w-14 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] py-2 text-center text-[13px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
                value={ex.sets}
                onChange={(e) => onUpdate({ sets: e.target.value })}
                placeholder="3"
                aria-label="Series"
              />
            </label>

            {isTimeMode ? (
              <label className="shrink-0">
                <span className={ROW_LABEL_CLS + ' text-[#0891b2]'}>Tiempo (s)</span>
                <input
                  className="w-16 rounded-lg border border-[#0891b2] bg-[#f0f9ff] py-2 text-center text-[13px] text-[#0A0A0A] outline-none focus:border-[#0891b2]"
                  value={ex.durationSeconds ?? ''}
                  onChange={(e) => onUpdate({ durationSeconds: e.target.value })}
                  placeholder="60"
                  type="number"
                  min="1"
                  aria-label="Duración en segundos"
                />
              </label>
            ) : (
              <label className="shrink-0">
                <span className={ROW_LABEL_CLS}>Reps</span>
                <input
                  className="w-14 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] py-2 text-center text-[13px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
                  value={ex.reps}
                  onChange={(e) => onUpdate({ reps: e.target.value })}
                  placeholder="10"
                  aria-label="Repeticiones"
                />
              </label>
            )}

            {/* Carga */}
            {!isTimeMode && (
              <>
                {!isBw && (
                  <label className="shrink-0">
                    <span className={ROW_LABEL_CLS}>Carga</span>
                    <input
                      className="w-16 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] py-2 text-center text-[13px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
                      value={ex.weight}
                      onChange={(e) => onUpdate({ weight: e.target.value })}
                      placeholder="0"
                      aria-label="Carga"
                    />
                  </label>
                )}
                <label className="shrink-0">
                  <span className={ROW_LABEL_CLS}>Unidad</span>
                  <select
                    className="h-[38px] rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] text-[12px] text-[#525252] outline-none"
                    style={{ paddingLeft: 8, paddingRight: 8 }}
                    value={ex.weightType}
                    onChange={(e) => onUpdate({ weightType: e.target.value as WeightType, weight: e.target.value === 'bw' ? '' : ex.weight })}
                    aria-label="Tipo de carga"
                  >
                    {(Object.keys(WEIGHT_LABELS) as WeightType[]).map((t) => (
                      <option key={t} value={t}>{WEIGHT_LABELS[t]}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </>
        )}

        {/* Descanso — en ambos modos */}
        <label className="shrink-0">
          <span className={ROW_LABEL_CLS}>Descanso</span>
          <div className="flex items-center gap-1">
            <input
              className="w-14 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] py-2 text-center text-[13px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
              value={ex.rest}
              onChange={(e) => onUpdate({ rest: e.target.value })}
              placeholder="90"
              aria-label="Descanso en segundos"
            />
            <span className="text-[11px] text-[#525252]">s</span>
          </div>
        </label>

        {/* Toggles — alineados al pie de los inputs */}
        <div className="flex items-center gap-1 self-end pb-0.5">
          {!isFree && (
            <IconTooltip label={isTimeMode ? 'Cambiar a repeticiones' : 'Modo tiempo (isométrico)'}>
              <button
                type="button"
                onClick={toggleTimeMode}
                aria-label={isTimeMode ? 'Cambiar a repeticiones' : 'Activar modo tiempo para ejercicios isométricos'}
                className={`cursor-pointer rounded-lg p-2 transition-colors ${
                  isTimeMode
                    ? 'bg-[#e0f2fe] text-[#0891b2]'
                    : 'text-[#737373] hover:bg-[#F5F5F5] hover:text-[#525252]'
                }`}
              >
                <Timer className="size-4" />
              </button>
            </IconTooltip>
          )}
          <IconTooltip label={isFree ? 'Volver a series y reps' : 'Texto libre (HYROX/CrossFit)'}>
            <button
              type="button"
              onClick={toggleFreeMode}
              aria-label={isFree ? 'Volver a series y repeticiones' : 'Detalle en texto libre'}
              className={`cursor-pointer rounded-lg px-2.5 py-2 text-[11px] font-bold transition-colors ${
                isFree ? 'bg-[#fffbeb] text-[#a98a3a]' : 'text-[#737373] hover:bg-[#F5F5F5] hover:text-[#525252]'
              }`}
            >
              Libre
            </button>
          </IconTooltip>
        </div>
      </div>

      {/* ── URL de video (expandible) ── */}
      {showVideo && (
        <div className="flex items-center gap-1.5 border-t border-[#F5F5F5] bg-[#FAFAFA] px-3 py-2">
          <Link2 className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden="true" />
          <input
            className="min-w-0 flex-1 bg-transparent text-[12px] text-[#525252] outline-none placeholder:text-[#737373]"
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
          className="flex w-full items-center gap-1.5 border-t border-[#F5F5F5] bg-[#f0faf4] px-3 py-2.5 text-left"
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

/* ─── Fila de ejercicio v2 — prescripción adaptativa (gated superadmin) ─── */
// Todos los controles de la fila miden 38px de alto: inputs, selectores y cajas
// inertes. Así la fila no cambia de altura ni de línea base al cambiar de medida.
const INPUT_BASE_CLS =
  'h-[38px] rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] text-[13px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]'
const NUM_INPUT_CLS = INPUT_BASE_CLS + ' px-1 text-center'
const TEXT_INPUT_CLS = INPUT_BASE_CLS + ' px-2.5 text-left'

/**
 * Dropdown propio (estética Blox, no el nativo del SO). El menú se renderiza en
 * un portal con posición fija para no quedar recortado por el overflow de la
 * fila (que scrollea en horizontal). `variant='header'` = título verde; 'input' = campo.
 */
function MenuSelect<T extends string>({
  value, options, onChange, variant = 'input', minW = 120, ariaLabel, className = '',
}: {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (v: T) => void
  variant?: 'header' | 'input'
  minW?: number
  ariaLabel?: string
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const [pos, setPos] = React.useState<{ top?: number; bottom?: number; left: number; minWidth: number; maxHeight: number } | null>(null)
  const btnRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.value === value)

  // Ancla el menú al botón. Si abajo no entra, abre hacia arriba: la lista de
  // medidas tiene 8 ítems y en las filas de abajo quedaba cortada contra el borde.
  const place = React.useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const GAP = 4
    const below = window.innerHeight - r.bottom - GAP - 8
    const above = r.top - GAP - 8
    const up = below < 200 && above > below
    const minWidth = Math.max(minW, r.width)
    const maxHeight = Math.max(140, Math.min(300, up ? above : below))
    setPos(
      up
        ? { bottom: window.innerHeight - r.top + GAP, left: r.left, minWidth, maxHeight }
        : { top: r.bottom + GAP, left: r.left, minWidth, maxHeight },
    )
  }, [minW])

  function openMenu() {
    place()
    setOpen(true)
  }

  React.useEffect(() => {
    if (!open) return
    // Ojo: `capture: true` también atrapa el scroll DENTRO del menú. Cerrarlo acá
    // era el bug que hacía imposible scrollear la lista para ver las últimas opciones.
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && menuRef.current?.contains(e.target)) return
      place()
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', place)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', place)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, place])

  const btnCls =
    variant === 'header'
      ? 'flex h-4 w-full items-center gap-1 bg-transparent text-[9px] font-bold uppercase tracking-wide text-[#2a6b4a] outline-none'
      : 'flex h-[38px] items-center justify-between gap-1 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-2 text-[13px] font-semibold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]'

  return (
    <>
      <button ref={btnRef} type="button" onClick={() => (open ? setOpen(false) : openMenu())} className={`cursor-pointer ${btnCls} ${className}`} aria-label={ariaLabel} aria-haspopup="listbox">
        <span className="truncate">{current?.label ?? value}</span>
        <ChevronDown className={`size-3 shrink-0 ${variant === 'header' ? 'text-[#2a6b4a]' : 'text-[#737373]'}`} />
      </button>
      {open && pos && createPortal(
        <>
          <div className="fixed inset-0 z-[80]" onClick={() => setOpen(false)} />
          <div
            ref={menuRef}
            className="fixed z-[81] overflow-y-auto overscroll-contain rounded-xl border border-[#E5E5E5] bg-white py-1 shadow-lg"
            style={{ top: pos.top, bottom: pos.bottom, left: pos.left, minWidth: pos.minWidth, maxHeight: pos.maxHeight }}
          >
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => { onChange(o.value); setOpen(false) }}
                className={`flex w-full items-center px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#FAFBFA] ${
                  o.value === value ? 'bg-[#f0f9f4] font-bold text-[#2a6b4a]' : 'text-[#0A0A0A]'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}
    </>
  )
}

// Escala RPE 1..10 (entera) para el selector.
const RPE_OPTIONS = [{ value: '', label: '—' }, ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))] as const

function PrescriptionRow({
  ex, index, totalWeeks, onUpdate, onRemove, autoFocus,
}: {
  ex: RoutineExercise
  index: number
  totalWeeks: number
  onUpdate: (p: Partial<RoutineExercise>) => void
  onRemove: () => void
  autoFocus?: boolean
}) {
  const p: Prescription = ex.prescription ?? prescriptionFromLegacy(ex)
  const [showVideo, setShowVideo] = React.useState(!!ex.videoUrl)
  const [showProgression, setShowProgression] = React.useState(false)
  const hasProg = !!ex.progression?.weeks?.length
  const { plantillas: hasPlantillas } = useFeatures()

  // La prescripción es la fuente de verdad; espejamos el peso a ex.weight/weightType
  // para que el ProgressionEditor existente siga funcionando sin cambios.
  function updateP(patch: Partial<Prescription>) {
    const next: Prescription = { ...p, ...patch }
    const mirror: Partial<RoutineExercise> =
      next.load === 'weight'
        ? { weight: next.loadValue ?? '', weightType: weightTypeFromUnit(next.loadUnit) }
        : { weight: '', weightType: 'bw' }
    onUpdate({ prescription: next, ...mirror })
  }

  return (
    <div className="border-b border-[#f0efe9] last:border-0">
      {/* Fila 1: nombre + acciones */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-1">
        <span aria-hidden className="w-5 shrink-0 text-center text-[11px] font-bold text-[#737373]">{index + 1}</span>
        <input
          className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#0A0A0A] outline-none placeholder:text-[#737373]"
          value={ex.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre del ejercicio"
          aria-label={`Ejercicio ${index + 1} — nombre`}
          autoFocus={autoFocus}
        />
        <div className="flex shrink-0 items-center gap-1">
          {p.load === 'weight' && (
            <IconTooltip label={hasPlantillas ? (hasProg ? 'Progresión activa' : 'Progresión semanal') : 'Progresión · Plan Coach'}>
              <button
                type="button"
                onClick={() => { if (!hasPlantillas) { toast.error('Progresión semanal disponible en el plan Coach'); return } setShowProgression((v) => !v) }}
                aria-label="Progresión semanal"
                className={`cursor-pointer rounded-lg p-2 transition-colors ${!hasPlantillas ? 'text-[#737373]' : hasProg ? 'bg-[#f0faf4] text-[#2a6b4a]' : 'text-[#737373] hover:bg-[#F5F5F5]'}`}
              >
                {hasPlantillas ? <TrendingUp className="size-4" /> : <Lock className="size-4" />}
              </button>
            </IconTooltip>
          )}
          <ExerciseNotesButton ex={ex} onUpdate={onUpdate} />
          <IconTooltip label={ex.videoUrl ? 'Editar video' : 'Agregar video'}>
            <button type="button" onClick={() => setShowVideo((v) => !v)} aria-label="Video"
              className={`cursor-pointer rounded-lg p-2 transition-colors ${ex.videoUrl ? 'text-[#2a6b4a]' : 'text-[#737373] hover:bg-[#F5F5F5]'}`}>
              <Link2 className="size-4" />
            </button>
          </IconTooltip>
          <IconTooltip label="Quitar ejercicio">
            <button type="button" onClick={onRemove} aria-label="Quitar ejercicio"
              className="cursor-pointer rounded-lg p-2 text-[#d1d0cb] transition-colors hover:bg-[#fff5f5] hover:text-[#f87171]">
              <Trash2 className="size-4" />
            </button>
          </IconTooltip>
        </div>
      </div>

      {/* Fila 2: Series + medida (adaptativa) + carga (adaptativa) + descanso — una línea */}
      <div className="flex items-start gap-3 overflow-x-auto px-3 pb-3 pl-10">
        {/* Series */}
        <label className="shrink-0" style={{ width: SERIES_W }}>
          <span className={ROW_LABEL_CLS}>Series</span>
          <input className={NUM_INPUT_CLS + ' w-full'} value={p.series}
            onChange={(e) => updateP({ series: e.target.value })} placeholder="3" inputMode="numeric" aria-label="Series" />
        </label>

        {/* Medida */}
        <div className="shrink-0" style={{ width: COL_W }}>
          <div className="mb-1">
            <MenuSelect
              variant="header"
              value={p.measure}
              options={MEASURE_OPTIONS}
              onChange={(v) => updateP({ measure: v, value: '', valueTo: '' })}
              ariaLabel="Tipo de medida"
            />
          </div>
          {measureInput(p, updateP)}
        </div>

        {/* Carga */}
        <div className="shrink-0" style={{ width: COL_W }}>
          <div className="mb-1">
            <MenuSelect
              variant="header"
              value={p.load}
              options={LOAD_OPTIONS}
              onChange={(v) => updateP({ load: v, loadValue: '' })}
              ariaLabel="Tipo de carga"
            />
          </div>
          {loadInput(p, updateP)}
        </div>

        {/* Descanso */}
        <label className="shrink-0" style={{ width: VALUE_W }}>
          <span className={ROW_LABEL_CLS}>Descanso</span>
          <div className="flex h-[38px] items-center gap-1">
            <input className={NUM_INPUT_CLS + ' min-w-0 flex-1'} value={ex.rest}
              onChange={(e) => onUpdate({ rest: e.target.value })} placeholder="90" inputMode="numeric" aria-label="Descanso en segundos" />
            <span className="shrink-0 text-[11px] text-[#525252]">s</span>
          </div>
        </label>
      </div>

      {/* Video (expandible) */}
      {showVideo && (
        <div className="flex items-center gap-1.5 border-t border-[#F5F5F5] bg-[#FAFAFA] px-3 py-2">
          <Link2 className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden />
          <input className="min-w-0 flex-1 bg-transparent text-[12px] text-[#525252] outline-none placeholder:text-[#737373]"
            value={ex.videoUrl ?? ''} onChange={(e) => onUpdate({ videoUrl: e.target.value })} placeholder="https://youtu.be/…" aria-label="Link de video" />
        </div>
      )}

      {/* Progresión (expandible) — anidada bajo el ejercicio para que se lea como suya */}
      {showProgression && (
        <div className="pl-8">
          <ProgressionEditor ex={ex} totalWeeks={totalWeeks} onUpdate={onUpdate} onClose={() => setShowProgression(false)} />
        </div>
      )}

    </div>
  )
}

/**
 * Grilla fija de la fila de prescripción.
 *
 * Cambiar de medida (reps → RPE → duración…) o de carga (peso → ritmo → sin
 * carga) no puede mover un solo pixel: cada columna tiene ancho fijo y adentro
 * el valor y el sufijo (unidad) tienen su lugar reservado aunque estén vacíos.
 */
const SERIES_W = 56
const VALUE_W = 96
const SUFFIX_W = 68
const COL_W = VALUE_W + 4 + SUFFIX_W

/** Valor + sufijo con ancho reservado: el input siempre mide lo mismo. */
function Slot({ children, suffix }: { children: React.ReactNode; suffix?: React.ReactNode }) {
  return (
    <div className="flex h-[38px] items-center gap-1">
      <div className="flex h-[38px] shrink-0 items-center gap-1" style={{ width: VALUE_W }}>{children}</div>
      <div className="flex h-[38px] shrink-0 items-center" style={{ width: SUFFIX_W }}>{suffix}</div>
    </div>
  )
}

/** Caja inerte con la forma de un input (al fallo, sin carga): no cambia el peso visual de la fila. */
function InertBox() {
  return (
    <div className="flex h-[38px] w-full items-center justify-center rounded-lg border border-dashed border-[#E5E5E5] bg-[#FAFAFA] text-[13px] text-[#a3a3a3]" aria-hidden>
      —
    </div>
  )
}

const UNIT_CLS = 'text-[11px] text-[#525252]'

/** Input(s) adaptativos según la medida elegida. */
function measureInput(p: Prescription, updateP: (patch: Partial<Prescription>) => void) {
  switch (p.measure) {
    case 'to_failure':
      return <Slot><InertBox /></Slot>
    case 'rep_range':
      return (
        <Slot suffix={<span className={UNIT_CLS}>reps</span>}>
          <input className={NUM_INPUT_CLS + ' min-w-0 flex-1'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="8" inputMode="numeric" aria-label="Reps mínimas" />
          <span className="shrink-0 text-[12px] text-[#737373]">-</span>
          <input className={NUM_INPUT_CLS + ' min-w-0 flex-1'} value={p.valueTo ?? ''} onChange={(e) => updateP({ valueTo: e.target.value })} placeholder="12" inputMode="numeric" aria-label="Reps máximas" />
        </Slot>
      )
    case 'rpe':
      return (
        <Slot>
          <MenuSelect className="w-full" value={p.value ?? ''} options={RPE_OPTIONS} onChange={(v) => updateP({ value: v })} minW={VALUE_W} ariaLabel="RPE" />
        </Slot>
      )
    case 'rir':
      return (
        <Slot suffix={<span className={UNIT_CLS}>en reserva</span>}>
          <input className={NUM_INPUT_CLS + ' w-full'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="2" inputMode="numeric" aria-label="RIR" />
        </Slot>
      )
    case 'duration':
      return (
        <Slot suffix={<span className={UNIT_CLS}>seg</span>}>
          <input className={NUM_INPUT_CLS + ' w-full'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="30" inputMode="numeric" aria-label="Segundos" />
        </Slot>
      )
    case 'distance':
      return (
        <Slot suffix={<span className={UNIT_CLS}>m</span>}>
          <input className={NUM_INPUT_CLS + ' w-full'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="400" inputMode="numeric" aria-label="Metros" />
        </Slot>
      )
    case 'free':
      // Único caso que usa toda la columna: es texto, no un número con unidad.
      return (
        <div className="flex h-[38px] items-center" style={{ width: COL_W }}>
          <input className={TEXT_INPUT_CLS + ' w-full'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="Escribí el detalle…" aria-label="Texto libre" />
        </div>
      )
    default: // reps
      return (
        <Slot suffix={<span className={UNIT_CLS}>reps</span>}>
          <input className={NUM_INPUT_CLS + ' w-full'} value={p.value ?? ''} onChange={(e) => updateP({ value: e.target.value })} placeholder="10" inputMode="numeric" aria-label="Repeticiones" />
        </Slot>
      )
  }
}

/** Input adaptativo de la carga. */
function loadInput(p: Prescription, updateP: (patch: Partial<Prescription>) => void) {
  if (p.load === 'none') return <Slot><InertBox /></Slot>
  if (p.load === 'weight') {
    return (
      <Slot suffix={<MenuSelect className="w-full" value={p.loadUnit ?? 'kg'} options={WEIGHT_UNIT_OPTIONS} onChange={(v) => updateP({ loadUnit: v })} minW={SUFFIX_W} ariaLabel="Unidad de carga" />}>
        <input className={NUM_INPUT_CLS + ' w-full'} value={p.loadValue ?? ''} onChange={(e) => updateP({ loadValue: e.target.value })} placeholder="0" inputMode="decimal" aria-label="Carga" />
      </Slot>
    )
  }
  const unit = p.load === 'duration' ? 'seg' : p.load === 'pace' ? 'min/km' : p.load === 'speed' ? 'km/h' : '%'
  return (
    <Slot suffix={<span className={UNIT_CLS}>{unit}</span>}>
      <input className={NUM_INPUT_CLS + ' w-full'} value={p.loadValue ?? ''} onChange={(e) => updateP({ loadValue: e.target.value })} placeholder="0" inputMode="decimal" aria-label="Carga" />
    </Slot>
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
        <p className="text-[12px] text-[#525252]">Sin ejercicios de test todavía</p>
        <button
          type="button"
          onClick={onOpenPicker}
          className="flex items-center gap-1.5 rounded-lg bg-[#fffbeb] px-3 py-1.5 text-[12px] font-semibold text-[#8a6d00] transition-colors hover:bg-[#fef3c7]"
        >
          <Plus className="size-3.5" />
          Elegir ejercicios de test
        </button>
      </div>
    )
  }

  return (
    <div className="border-t border-[#f0efe9] p-3">
      <div className="flex flex-col gap-1.5">
        {tests.map((t) => (
          <div key={t.movementId} className="flex items-center gap-2 rounded-lg bg-[#FAFAFA] px-3 py-2">
            <span className="flex-1 text-[13px] font-medium text-[#0A0A0A]">{t.name}</span>
            <span className="text-[11px] text-[#737373]">{inputHint(t.measurement)}</span>
            <button
              type="button"
              onClick={() => removeTest(t.movementId)}
              className="rounded p-1 text-[#737373] transition-colors hover:text-red-500"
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
        className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-[#525252] transition-colors hover:text-[#8a6d00]"
      >
        <Plus className="size-3.5" />
        Editar ejercicios de test
      </button>
    </div>
  )
}

const CFG_INPUT = 'h-9 w-16 rounded-lg border border-[#E5E5E5] bg-white px-2 text-center text-[13px] font-bold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]'
const CFG_LABEL = 'text-[11px] font-semibold uppercase tracking-wide text-[#737373]'

// Config inline limpia (v2) para los bloques con formato: AMRAP (tiempo total),
// EMOM (rondas), Circuito (rondas + descanso al finalizar). El resto no ve nada.
function BlockConfigInlineV2({
  section, onUpdate,
}: {
  section: RoutineSection
  onUpdate: (patch: Partial<RoutineSection>) => void
}) {
  const cfg: BlockConfig = section.config ?? {}
  const fmt = cfg.format
  if (fmt !== 'amrap' && fmt !== 'emom' && fmt !== 'rft') return null
  const patch = (c: Partial<BlockConfig>) => onUpdate({ config: { ...cfg, ...c } })
  const numOrUndef = (v: string) => (v ? Math.max(0, parseInt(v, 10) || 0) : undefined)

  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-2 border-t border-[#f0efe9] bg-[#FAFAFA] px-4 py-2.5">
      {fmt === 'amrap' && (
        <label className="flex items-center gap-2">
          <span className={CFG_LABEL}>Tiempo total</span>
          <input inputMode="numeric" className={CFG_INPUT} value={cfg.timeCapSec ? Math.round(cfg.timeCapSec / 60) : ''}
            onChange={(e) => patch({ timeCapSec: e.target.value ? (parseInt(e.target.value, 10) || 0) * 60 : undefined })} />
          <span className="text-[12px] text-[#737373]">min</span>
        </label>
      )}
      {(fmt === 'emom' || fmt === 'rft') && (
        <label className="flex items-center gap-2">
          <span className={CFG_LABEL}>Rondas</span>
          <input inputMode="numeric" className={CFG_INPUT} value={cfg.rounds ?? ''}
            onChange={(e) => patch({ rounds: numOrUndef(e.target.value) })} />
        </label>
      )}
      {fmt === 'rft' && (
        <label className="flex items-center gap-2">
          <span className={CFG_LABEL}>Descanso</span>
          <input inputMode="numeric" className={CFG_INPUT} value={cfg.intervalRestSec ?? ''}
            onChange={(e) => patch({ intervalRestSec: numOrUndef(e.target.value) })} />
          <span className="text-[12px] text-[#737373]">s al finalizar</span>
        </label>
      )}
    </div>
  )
}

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
                className={`rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition-colors ${active ? 'bg-[#ea580c] text-white' : 'border border-[#E5E5E5] bg-white text-[#525252] hover:border-[#ea580c]'}`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
        {fmt && <p className="mt-2 text-[12px] text-[#737373]">{fmt.hint}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {fmt?.usesTimeCap && (
            <label className="flex items-center gap-2">
              <span className={CFG_LABEL}>Time cap</span>
              <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={capMin}
                onChange={(e) => patchCfg({ timeCapSec: e.target.value ? parseInt(e.target.value, 10) * 60 : undefined })} />
              <span className="text-[12px] text-[#737373]">min</span>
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
                <span className="text-[12px] text-[#737373]">s</span>
              </label>
              <label className="flex items-center gap-2">
                <span className={CFG_LABEL}>Descanso</span>
                <input type="number" inputMode="numeric" min={0} className={CFG_INPUT} value={cfg.intervalRestSec ?? ''}
                  onChange={(e) => patchCfg({ intervalRestSec: e.target.value ? parseInt(e.target.value, 10) : undefined })} />
                <span className="text-[12px] text-[#737373]">s</span>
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
            <span className="text-[12px] text-[#737373]">s entre rondas</span>
          </label>
        </div>
        <p className="mt-2 text-[12px] text-[#737373]">La distancia/tiempo de cada esfuerzo va en cada ejercicio.</p>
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
            className="h-9 rounded-lg border border-[#E5E5E5] bg-white px-2 text-[13px] font-semibold text-[#0A0A0A] outline-none focus:border-[#7c3aed]"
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
            className="h-9 rounded-lg border border-[#E5E5E5] bg-white px-2 text-[13px] font-semibold text-[#0A0A0A] outline-none focus:border-[#7c3aed]"
            value={cfg.division ?? 'open_male'}
            onChange={(e) => onPatch({ division: e.target.value as BlockConfig['division'] })}
          >
            {HYROX_DIVISIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="mt-3 text-[12px] text-[#737373]">Buscando estándar…</p>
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
        <p className="mt-3 text-[12px] text-[#737373]">Sin estándar cargado para esta estación/división.</p>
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
  // Builder v2 (primitivo de prescripción + circuito) — gated a superadmin.
  const { is_superadmin: v2 } = useCoach()
  const accent = sectionAccent(section)
  const cfgSummary = blockConfigSummary(section.type, section.config)
  // Tipo del bloque como badge no editable (viene de una plantilla o rutina guardada).
  // Los bloques manuales (sin tipo o 'strength') no muestran badge → simples.
  const typeMeta = section.type && section.type !== 'strength' ? blockTypeMeta(section.type) : null

  React.useEffect(() => { setMounted(true) }, [])

  function handleAddMany(libs: LibraryExercise[]) {
    libs.forEach((lib) => onAddExercise(exFromLibrary(lib)))
    setSearching(false)
  }

  function handleAddManual() {
    // v2: el ejercicio manual arranca en texto libre (escribís/pegás como quieras).
    onAddExercise(v2 ? { ...newExercise(), prescription: manualPrescription() } : newExercise())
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
      <div className="rounded-lg border border-[#E5E5E5] bg-white">
        {/* Header de sección */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2">
            {/* Tipo de bloque — badge no editable (viene de plantilla o rutina guardada) */}
            {typeMeta && (
              <span
                className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide"
                style={{ background: `${typeMeta.color}14`, color: typeMeta.color, border: `1px solid ${typeMeta.color}55` }}
              >
                <typeMeta.Icon className="size-3.5" stroke={2} />
                {blockKindLabel(section) ?? typeMeta.short}
              </span>
            )}

            <IconTooltip label={section.collapsed ? 'Expandir bloque' : 'Contraer bloque'}>
              <button
                type="button"
                onClick={onToggleCollapse}
                className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg p-1.5 text-[#737373] transition-colors hover:bg-[#f3f3f0]"
                aria-label={section.collapsed ? 'Expandir bloque' : 'Contraer bloque'}
              >
                {section.collapsed ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
                {section.collapsed && section.exercises.length > 0 && (
                  <span className="text-[11px] font-semibold">({section.exercises.length})</span>
                )}
              </button>
            </IconTooltip>

            {/* Editar nombre */}
            <input
              className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold text-[#0A0A0A] outline-none placeholder:text-[#737373] focus:text-[#0A0A0A]"
              value={section.name}
              onChange={(e) => onUpdate({ name: e.target.value })}
              placeholder="Nombre del bloque"
            />
            {section.collapsed && cfgSummary && (
              <span className="shrink-0 text-[11px] font-medium" style={{ color: accent.text }}>{cfgSummary}</span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <IconTooltip label="Duplicar bloque">
              <button
                type="button"
                onClick={handleDuplicateClick}
                className="cursor-pointer rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-[11px] font-medium text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
                aria-label="Duplicar bloque"
              >
                Duplicar
              </button>
            </IconTooltip>
            <IconTooltip label="Quitar bloque">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="cursor-pointer rounded-lg p-2 text-[#737373] transition-colors hover:bg-[#fff5f5] hover:text-red-500"
                aria-label="Quitar bloque"
              >
                <X className="size-4" />
              </button>
            </IconTooltip>
          </div>
        </div>

        {/* Config del bloque: v2 usa la config inline limpia; el resto el editor clásico */}
        {!section.collapsed && section.type !== 'test' && (
          v2
            ? <BlockConfigInlineV2 section={section} onUpdate={onUpdate} />
            : <BlockConfigEditor section={section} onUpdate={onUpdate} onAddExercise={onAddExercise} />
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
                <p className="text-[12px] text-[#525252]">Sin ejercicios todavía</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setSearching(true)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#f0faf4] px-3 py-1.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#e0f5eb]"
                  >
                    <Plus className="size-3.5" />
                    Buscar y agregar ejercicio
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManual}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2a6b4a]/40 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a] hover:bg-[#f0faf4]"
                  >
                    <Plus className="size-3.5" />
                    Agregar ejercicio manualmente
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Lista de ejercicios */}
                {section.exercises.length > 0 && (
                  <div className="border-t border-[#f0efe9]">
                    {section.exercises.map((ex, exIdx) =>
                      v2 ? (
                        <PrescriptionRow
                          key={ex.id}
                          ex={ex}
                          index={exIdx}
                          totalWeeks={totalWeeks}
                          onUpdate={(p) => onUpdateExercise(exIdx, p)}
                          onRemove={() => onRemoveExercise(exIdx)}
                          autoFocus={ex.name === '' && ex.prescription?.measure === 'free'}
                        />
                      ) : (
                        <ExerciseRow
                          key={ex.id}
                          ex={ex}
                          index={exIdx}
                          totalWeeks={totalWeeks}
                          onUpdate={(p) => onUpdateExercise(exIdx, p)}
                          onRemove={() => onRemoveExercise(exIdx)}
                        />
                      ),
                    )}
                  </div>
                )}

                {/* Botón agregar — abre el modal de selección múltiple */}
                <div className="flex flex-col gap-2 border-t border-[#f0efe9] px-3 py-2 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => setSearching(true)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#f0faf4] px-3 py-2 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#e0f5eb]"
                  >
                    <Plus className="size-3.5" />
                    Buscar y agregar ejercicio
                  </button>
                  <button
                    type="button"
                    onClick={handleAddManual}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#2a6b4a]/40 bg-white px-3 py-2 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a] hover:bg-[#f0faf4] sm:ml-auto"
                  >
                    <Plus className="size-3.5" />
                    Agregar ejercicio manualmente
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
            <h3 id="dlg-delete-title" className="text-[17px] font-bold text-[#0A0A0A]">
              ¿Eliminar &ldquo;{section.name}&rdquo;?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
              Se borran todos los ejercicios del bloque. Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="flex-1 rounded-xl border border-[#E5E5E5] py-3 text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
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
            <h3 id="dlg-dup-title" className="text-[17px] font-bold text-[#0A0A0A]">
              ¿Duplicar &ldquo;{section.name}&rdquo;?
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
              Se va a crear una copia del bloque con todos sus ejercicios.
            </p>
            <label className="mt-4 flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={neverAskDuplicate}
                onChange={(e) => setNeverAskDuplicate(e.target.checked)}
                className="size-4 rounded accent-[#2a6b4a]"
              />
              <span className="text-[13px] text-[#525252]">No volver a preguntar</span>
            </label>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDuplicate(false)}
                className="flex-1 rounded-xl border border-[#E5E5E5] py-3 text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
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
function DayEditor({
  day,
  dayIdx,
  exercises,
  totalWeeks,
  onUpdateDay,
  onRemoveDay,
  onDuplicateDay,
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
  onAddSection: (name: string, type?: BlockType, config?: BlockConfig) => void
  onUpdateSection: (secIdx: number, patch: Partial<RoutineSection>) => void
  onRemoveSection: (secIdx: number) => void
  onDuplicateSection: (secIdx: number) => void
  onToggleSectionCollapse: (secIdx: number) => void
  onAddExercise: (secIdx: number, ex: RoutineExercise) => void
  onUpdateExercise: (secIdx: number, exIdx: number, patch: Partial<RoutineExercise>) => void
  onRemoveExercise: (secIdx: number, exIdx: number) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Nombre del día */}
      <div className="flex items-center gap-2 border-b border-[#E5E5E5] pb-4">
        <input
          className="flex-1 bg-transparent text-[15px] font-semibold text-[#0A0A0A] outline-none placeholder:text-[#737373]"
          value={day.name}
          onChange={(e) => onUpdateDay({ name: e.target.value })}
          placeholder={`Día ${DAY_LABELS[dayIdx] ?? dayIdx + 1} — poné un nombre (ej. Empuje, Piernas…)`}
        />
        <button
          type="button"
          onClick={onDuplicateDay}
          className="shrink-0 rounded-lg border border-[#E5E5E5] px-2.5 py-1 text-[11px] font-medium text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          Duplicar
        </button>
        <button
          type="button"
          onClick={onRemoveDay}
          className="shrink-0 text-[#737373] transition-colors hover:text-red-500"
          aria-label="Eliminar día"
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      {/* Secciones */}
      {day.sections.length > 0 && (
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
      )}

      {/* Empty state: sin bloques todavía */}
      {day.sections.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#E5E5E5] bg-[#FAFAFA] px-4 py-8 text-center">
          <Dumbbell className="mx-auto size-7 text-[#d1d0cb]" />
          <p className="mt-2 text-[14px] font-bold text-[#0A0A0A]">Todavía no tenés bloques</p>
          <p className="mt-1 text-[12px] text-[#525252]">Agregá tu primer bloque para empezar a armar el entrenamiento.</p>
        </div>
      )}

      {/* Agregar bloque — elegís el tipo */}
      <div className="pt-1">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#737373]">Bloques recomendados</p>
        <div className="flex flex-wrap gap-2">
          {BLOCK_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onAddSection(p.label)}
              className="flex items-center gap-1.5 rounded-xl border border-dashed border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            >
              <p.icon className="size-3.5" stroke={1.75} />
              {p.label}
            </button>
          ))}
          {RECOMMENDED_TYPED.map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={() => onAddSection(b.label, b.type, b.config)}
              className="flex items-center gap-1.5 rounded-xl border border-dashed border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            >
              <b.icon className="size-3.5" stroke={1.75} />
              {b.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onAddSection('Bloque personalizado')}
            className="flex items-center gap-1.5 rounded-xl border border-dashed border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#525252] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
          >
            <Plus className="size-3.5" />
            Personalizado
          </button>
        </div>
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
  // Rutina ya asignada a ≥1 atleta: editar = ACTUALIZAR (silencioso), no reasignar.
  const hasAssignments = (initialData?.assignedClientIds?.length ?? 0) > 0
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
  const [confirmRemoveDay, setConfirmRemoveDay] = React.useState<number | null>(null)
  /* Rutina existente con el mismo nombre: bloquea el guardado y ofrece abrir esa. */
  const [duplicate, setDuplicate] = React.useState<RoutineRow | null>(null)
  const nameInputRef = React.useRef<HTMLInputElement>(null)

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
          toast.success(`${imported.length} día${imported.length > 1 ? 's' : ''} importado${imported.length > 1 ? 's' : ''}`)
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

  function removeDay(idx: number) {
    if (days.length <= 1) { toast.error('Necesitás al menos un día'); return }
    const d = days[idx]
    if (!d) return
    // Con contenido se pregunta, pero con un diálogo propio: el `window.confirm`
    // del navegador dice "coach.getblox.io dice…" y se ve como una alerta de
    // sistema, no como Blox.
    const hasContent = d.sections.some((s) => s.exercises.length > 0)
    if (hasContent) { setConfirmRemoveDay(idx); return }
    doRemoveDay(idx)
  }

  function doRemoveDay(idx: number) {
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
  function addSection(dayIdx: number, name: string, type?: BlockType, config?: BlockConfig) {
    setDays((p) => p.map((d, i) => i !== dayIdx ? d : { ...d, sections: [...d.sections, newSection(name, type, config)] }))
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

    // Dos sesiones parecidas son dos rutinas distintas y las dos tienen que
    // convivir — pero dos rutinas con el MISMO nombre no se distinguen en
    // ninguna lista. Si ya hay una, se lo decimos antes de crear la gemela y le
    // ofrecemos abrir esa. Si la consulta falla, no bloqueamos el guardado.
    try {
      const existing = await findRoutineByName(supabase, {
        name: n,
        trainerId,
        clubId: isClubMode ? clubId : null,
        excludeRoutineId: routineId ?? null,
      })
      if (existing) {
        setDuplicate(existing)
        setSaving(false)
        return
      }
    } catch { /* la verificación es una cortesía, no un requisito */ }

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

      // No mostramos toast cuando vamos a la vista de asignación (el flujo sigue ahí).
      const goingToAssign = redirectTo?.endsWith('/asignar') ?? false
      if (!goingToAssign) {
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

  /* ─── RENDER ─── */
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#FAFAFA]" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
      {/* ── Header ── */}
      <header className="sticky top-0 z-20 border-b border-[#E5E5E5] bg-white">
        <div className="flex items-center gap-3 px-4 py-3">
          <input
            ref={nameInputRef}
            className="min-w-0 flex-1 bg-transparent text-[15px] font-bold text-[#0A0A0A] outline-none placeholder:text-[#737373]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del programa de entrenamiento…"
          />

          {isEditMode && (
            <button
              type="button"
              onClick={() => void handleShowArchiveModal()}
              title="Archivar rutina"
              className="shrink-0 flex items-center justify-center rounded-xl border border-[#E5E5E5] p-2 text-[#525252] transition-colors hover:border-[#fecaca] hover:bg-[#fff8f8] hover:text-[#dc2626]"
            >
              <Archive className="size-4" />
            </button>
          )}
          {isEditMode && routineId && hasAssignments ? (
            // Rutina ya asignada: primario = actualizar contenido en silencio;
            // secundario = ir a gestionar quién la tiene (ahí se notifica solo a los nuevos).
            <>
              <button
                type="button"
                onClick={() => {
                  if (saving) return
                  if (!name.trim()) { toast.error('Escribí un nombre para el programa'); return }
                  void saveRoutine(`${basePath}/${routineId}/asignar`)
                }}
                disabled={saving}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5E5E5] px-4 py-2 text-[13px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FAFBFA] disabled:cursor-wait disabled:opacity-70"
              >
                Gestionar atletas
              </button>
              <button
                type="button"
                onClick={() => {
                  if (saving) return
                  if (!name.trim()) { toast.error('Escribí un nombre para el programa'); return }
                  void saveRoutine(basePath)
                }}
                disabled={saving}
                aria-busy={saving}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 py-2 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-all hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {saving ? 'Guardando…' : 'Actualizar rutina'}
              </button>
            </>
          ) : (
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
          )}
        </div>

        {/* Estadísticas */}
        <div className="flex items-center gap-4 border-t border-[#f0efe9] px-4 py-1.5">
          <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-[#525252]">
            <span>Duración</span>
            <input
              type="number"
              min={1}
              max={52}
              value={durAmt}
              onChange={(e) => {
                setDurUnit('weeks')
                setDurAmt(Math.max(1, Math.min(52, Number(e.target.value) || 1)))
              }}
              className="h-7 w-12 rounded-lg border border-[#E5E5E5] bg-white px-1.5 text-center text-[12px] font-bold text-[#0A0A0A] outline-none focus:border-[#2a6b4a]"
              aria-label="Duración en semanas"
            />
            <span>sem.</span>
          </label>
          <span className="text-[11px] text-[#525252]">
            <strong className="text-[#0A0A0A]">{days.length}</strong> días
          </span>
          <span className="text-[11px] text-[#525252]">
            <strong className="text-[#0A0A0A]">{countExercises(days)}</strong> ejercicios
          </span>
          <span className="text-[11px] text-[#525252]">
            <strong className="text-[#0A0A0A]">{countSets(days)}</strong> series totales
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
                  : 'bg-[#f0efe9] text-[#525252] hover:bg-[#D4D4D4]'
              }`}
            >
              {d.name ? (d.name.length > 12 ? d.name.slice(0, 12) + '…' : d.name) : `Día ${DAY_LABELS[idx] ?? idx + 1}`}
            </button>
          ))}
          <button
            type="button"
            onClick={addDay}
            className="shrink-0 flex items-center gap-1 rounded-lg bg-[#f0efe9] px-2.5 py-1.5 text-[12px] font-semibold text-[#525252] transition-colors hover:bg-[#D4D4D4]"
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
            onAddSection={(n, t, c) => addSection(activeDayIdx, n, t, c)}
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
            <p className="text-[14px] text-[#525252]">No hay días. Agregá el primero.</p>
            <button type="button" onClick={addDay} className="blox-btn-primary" style={{ borderRadius: 12 }}>
              <Plus className="size-4" /> Agregar día
            </button>
          </div>
        )}
      </div>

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
            <div className="flex items-center justify-between border-b border-[#E5E5E5] px-5 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-[16px] font-bold text-[#0A0A0A]">
                  <BarChart3 className="size-4 text-[#2a6b4a]" />
                  Periodización
                </h2>
                <p className="text-[12px] text-[#525252]">
                  La curva de carga de las {durWeeksApprox()} semanas del programa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPeriodization(false)}
                className="text-[#525252] hover:text-[#0A0A0A]"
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
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                      Detalle por semana
                    </p>
                    <div className="overflow-hidden rounded-lg border border-[#E5E5E5]">
                      {periodization.weeks.map((w, i) => (
                        <div
                          key={w.week}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] ${
                            i > 0 ? 'border-t border-[#f3f4f2]' : ''
                          } ${w.isDeload ? 'bg-[#fffbeb]' : 'bg-white'}`}
                        >
                          <span className="flex items-center gap-2 font-semibold text-[#0A0A0A]">
                            Semana {w.week}
                            {w.isDeload && (
                              <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-bold text-[#d97706]">
                                deload
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-3 text-[12px] text-[#525252]">
                            <span><strong className="text-[#0A0A0A]">{w.totalSets}</strong> series</span>
                            {w.tonnage > 0 && (
                              <span><strong className="text-[#0A0A0A]">{w.tonnage.toLocaleString('es-AR')}</strong> kg</span>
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
                  <p className="text-[13px] text-[#525252]">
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
            <h3 className="text-[17px] font-bold text-[#0A0A0A]">¿Archivar &ldquo;{name}&rdquo;?</h3>
            <div className="mt-2 space-y-1 text-[13px] leading-relaxed text-[#525252]">
              <p>Esta rutina dejará de estar disponible para todos los alumnos que la tienen asignada.</p>
              {archiveAffectedCount > 0 && (
                <p className="font-semibold text-[#d97706]">
                  Afecta a {archiveAffectedCount} alumno{archiveAffectedCount !== 1 ? 's' : ''}.
                </p>
              )}
            </div>
            <p className="mt-1.5 text-[12px] text-[#737373]">
              Podés restaurarla como borrador desde la sección de archivadas.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                disabled={archiving}
                className="flex-1 rounded-xl border border-[#E5E5E5] py-2.5 text-[14px] font-semibold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA] disabled:opacity-50"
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

      <ConfirmDialog
        open={confirmRemoveDay !== null}
        onOpenChange={(open) => { if (!open) setConfirmRemoveDay(null) }}
        title="¿Eliminar este día?"
        description="Se van también todos los ejercicios que cargaste en él."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => {
          const idx = confirmRemoveDay
          setConfirmRemoveDay(null)
          if (idx !== null) doRemoveDay(idx)
        }}
      />

      {/* Nombre repetido. Primero le ofrecemos la salida inteligente —abrir la
          que ya existe— y recién después le pedimos que renombre. */}
      <ConfirmDialog
        open={duplicate !== null}
        onOpenChange={(open) => {
          if (open) return
          setDuplicate(null)
          // Cerrar = "le cambio el nombre": lo dejamos escribiendo en el campo.
          nameInputRef.current?.focus()
          nameInputRef.current?.select()
        }}
        title="Ya tenés una rutina con este nombre"
        description={
          duplicate
            ? `"${duplicate.name}" ya está en ${isClubMode ? 'las rutinas del club' : 'tu biblioteca'} desde el ${new Date(duplicate.created_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}. Si es la misma sesión, abrí esa en vez de crear una igual. Si es una nueva, cambiale el nombre para poder distinguirlas.`
            : undefined
        }
        confirmLabel="Abrir la que existe"
        cancelLabel="Cambiar el nombre"
        onConfirm={() => {
          const id = duplicate?.id
          setDuplicate(null)
          if (id) router.push(`${basePath}/${id}`)
        }}
      />
    </div>
  )
}
