'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { addMonths, addWeeks, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Dumbbell,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { ExerciseLibraryDrawer } from '@/components/blox-admin/exercise-library-drawer'
import { loadClients, saveClients } from '@/lib/blox-admin/storage'
import { listClientsByTrainer } from '@/lib/supabase/clientsRepo'
import { saveRoutine as saveRoutineToSupabase, updateRoutine } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import type {
  BloxClient,
  LibraryExercise,
  RoutineDay,
  RoutineExercise,
  RoutineSection,
  SavedRoutine,
} from '@/lib/blox-admin/types'
import { MUSCLE_GROUPS } from '@/lib/blox-admin/types'

/* ─── Presets de bloques ─── */
const BLOCK_PRESETS = [
  { label: 'Entrada en calor', emoji: '\uD83D\uDD25', color: '#e85d2a' },
  { label: 'Bloque principal', emoji: '\uD83D\uDCAA', color: '#2a6b4a' },
  { label: 'Bloque estiramiento', emoji: '\uD83E\uDDD8', color: '#6b5ce7' },
] as const

/* ─── Helpers ─── */
function newSection(name = 'Bloque principal', emoji = '\uD83D\uDCAA', color = '#2a6b4a'): RoutineSection {
  return {
    id: crypto.randomUUID(),
    name,
    collapsed: false,
    exercises: [],
    // Guardamos emoji y color como metadata en el nombre con un separador
    // Para simplificar, usamos el nombre tal cual y guardamos metadata aparte
  }
}

// Metadata adicional por sección (emoji + color)
type SectionMeta = { emoji: string; color: string }

function newDay(label: string): RoutineDay {
  return {
    id: crypto.randomUUID(),
    name: '',
    collapsed: false,
    sections: [
      { id: crypto.randomUUID(), name: 'Entrada en calor', collapsed: false, exercises: [] },
      { id: crypto.randomUUID(), name: 'Bloque principal', collapsed: false, exercises: [] },
    ],
  }
}

function newExercise(): RoutineExercise {
  return {
    id: crypto.randomUUID(),
    name: '',
    setsReps: '',
    rest: '',
    notes: '',
  }
}

function exFromLibrary(lib: LibraryExercise): RoutineExercise {
  return {
    id: crypto.randomUUID(),
    name: lib.name,
    setsReps: '',
    rest: '',
    notes: lib.notes ?? '',
    libraryId: lib.id,
  }
}

function countExercises(days: RoutineDay[]) {
  return days.reduce((n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0), 0)
}

function getSectionMeta(name: string): SectionMeta {
  const lower = name.toLowerCase()
  if (lower.includes('calor') || lower.includes('warm')) return { emoji: '\uD83D\uDD25', color: '#e85d2a' }
  if (lower.includes('principal') || lower.includes('fuerza')) return { emoji: '\uD83D\uDCAA', color: '#2a6b4a' }
  if (lower.includes('estiramiento') || lower.includes('cool') || lower.includes('flex')) return { emoji: '\uD83E\uDDD8', color: '#6b5ce7' }
  if (lower.includes('cardio') || lower.includes('aerob')) return { emoji: '\u2764\uFE0F', color: '#e04a6b' }
  if (lower.includes('core') || lower.includes('abdom')) return { emoji: '\uD83C\uDFAF', color: '#d4a024' }
  return { emoji: '\uD83D\uDCAA', color: '#2a6b4a' }
}

function toggleSet<T>(set: Set<T>, v: T): Set<T> {
  const n = new Set(set)
  if (n.has(v)) n.delete(v)
  else n.add(v)
  return n
}

function initialsFromName(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  const a = p[0]?.[0] ?? ''
  const b = p.length > 1 ? (p[p.length - 1]?.[0] ?? '') : ''
  return (a + b).toUpperCase() || '?'
}

const DAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
const WEEK = [
  { id: 'mon', label: 'L' },
  { id: 'tue', label: 'M' },
  { id: 'wed', label: 'X' },
  { id: 'thu', label: 'J' },
  { id: 'fri', label: 'V' },
  { id: 'sat', label: 'S' },
  { id: 'sun', label: 'D' },
] as const

/* ─── Stepper con círculos (Figma) ─── */
function Stepper({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex items-center justify-center gap-20 py-8">
      {/* Step 1 */}
      <div className="flex flex-col items-center gap-2">
        <div
          className={`flex size-10 items-center justify-center rounded-full border-2 text-[17px] ${
            step === 1
              ? 'border-[#5dba84] bg-[#fcfcfc] text-[#5dba84]'
              : 'border-[#5dba84] bg-[#5dba84] text-white'
          }`}
        >
          {step > 1 ? '\u2713' : '1'}
        </div>
        <span className="text-[15px] text-[#6e7374]">Configurar rutina</span>
      </div>
      {/* Connector */}
      <div className="h-px w-16 bg-[#edeeee]" />
      {/* Step 2 */}
      <div className="flex flex-col items-center gap-2">
        <div
          className={`flex size-10 items-center justify-center rounded-full border-2 text-[17px] ${
            step === 2
              ? 'border-[#5dba84] bg-[#fcfcfc] text-[#5dba84]'
              : 'border-[#edeeee] bg-white text-[#b7b9b9]'
          }`}
        >
          2
        </div>
        <span className="text-[15px] text-[#6e7374]">Asigná y enviá la rutina</span>
      </div>
    </div>
  )
}

/* ─── Fila de ejercicio (tipo tabla) ─── */
function ExerciseRow({
  ex,
  onUpdate,
  onRemove,
}: {
  ex: RoutineExercise
  onUpdate: (patch: Partial<RoutineExercise>) => void
  onRemove: () => void
}) {
  // Parseamos setsReps "3x10" → sets=3, reps=10
  const parts = ex.setsReps.split(/[x×]/i)
  const sets = parts[0] ?? ''
  const reps = parts[1] ?? ''

  function updateSetsReps(s: string, r: string) {
    onUpdate({ setsReps: s && r ? `${s}x${r}` : s || r })
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <input
          className="blox-input flex-1"
          style={{ height: 33, fontSize: 13, borderRadius: 8 }}
          value={ex.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre de ejercicio"
        />
        <input
          className="blox-input w-16 text-center"
          style={{ height: 33, fontSize: 13, borderRadius: 8 }}
          value={sets}
          onChange={(e) => updateSetsReps(e.target.value, reps)}
          placeholder="3"
        />
        <input
          className="blox-input w-16 text-center"
          style={{ height: 33, fontSize: 13, borderRadius: 8 }}
          value={reps}
          onChange={(e) => updateSetsReps(sets, e.target.value)}
          placeholder="10"
        />
        <input
          className="blox-input w-16 text-center"
          style={{ height: 33, fontSize: 13, borderRadius: 8 }}
          value={ex.rest}
          onChange={(e) => onUpdate({ rest: e.target.value })}
          placeholder="60s"
        />
        <button
          type="button"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8] hover:text-red-500"
          onClick={onRemove}
          aria-label="Quitar ejercicio"
        >
          <X className="size-4" />
        </button>
      </div>
      <input
        className="blox-input w-full text-[#8f8e8b]"
        style={{ height: 30, fontSize: 12, borderRadius: 8, border: 'none', background: 'transparent', paddingLeft: 0 }}
        value={ex.notes}
        onChange={(e) => onUpdate({ notes: e.target.value })}
        placeholder="Nota (opcional)"
      />
    </div>
  )
}

/* ─── Componente principal ─── */

type Props = {
  initialData?: SavedRoutine
  routineId?: string
}

export function NuevaRutinaWizard({ initialData, routineId }: Props = {}) {
  const router = useRouter()
  const { trainerId, supabase } = useCoach()
  const isEditMode = !!routineId
  const [step, setStep] = React.useState<1 | 2>(1)

  // Step 1 state
  const [name, setName] = React.useState(() => initialData?.name ?? '')
  const [durAmt, setDurAmt] = React.useState(() => {
    if (!initialData) return 4
    // Intentamos reconocer si son semanas o meses
    return initialData.durationWeeks
  })
  const [durUnit, setDurUnit] = React.useState<'weeks' | 'months'>('weeks')
  const [days, setDays] = React.useState<RoutineDay[]>(() =>
    initialData?.days.length ? structuredClone(initialData.days) : [newDay('A')],
  )

  // Exercise library
  const [libraryOpen, setLibraryOpen] = React.useState(false)
  const [pickTarget, setPickTarget] = React.useState<{ dayId: string; sectionId: string } | null>(null)

  // Bloque activo para la biblioteca inline del panel derecho
  const [activeBlock, setActiveBlock] = React.useState<{ dayId: string; sectionId: string } | null>(null)

  const resolvedActive = React.useMemo(() => {
    if (activeBlock) {
      const d = days.find((d) => d.id === activeBlock.dayId)
      const s = d?.sections.find((s) => s.id === activeBlock.sectionId)
      if (d && s) return activeBlock
    }
    const d = days[0]
    const s = d?.sections[0]
    if (!d || !s) return null
    return { dayId: d.id, sectionId: s.id }
  }, [activeBlock, days])

  const activeLabel = React.useMemo(() => {
    if (!resolvedActive) return null
    const dayIdx = days.findIndex((d) => d.id === resolvedActive.dayId)
    const day = days[dayIdx]
    const sec = day?.sections.find((s) => s.id === resolvedActive.sectionId)
    if (!day || !sec) return null
    const meta = getSectionMeta(sec.name)
    return `Día ${DAY_LABELS[dayIdx] ?? dayIdx + 1} · ${meta.emoji} ${sec.name}`
  }, [resolvedActive, days])

  // Step 2 state
  const [clients, setClients] = React.useState<BloxClient[]>([])
  const [clientQuery, setClientQuery] = React.useState('')
  const [selClients, setSelClients] = React.useState<Set<string>>(
    () => new Set(initialData?.assignedClientIds ?? []),
  )
  const [activateNow, setActivateNow] = React.useState(true)
  const [startDate, setStartDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [weekSel, setWeekSel] = React.useState<Set<string>>(() => new Set(['mon', 'wed', 'fri']))
  const [timeSuggest, setTimeSuggest] = React.useState('08:00')
  const [notify, setNotify] = React.useState(true)
  const [shareLink, setShareLink] = React.useState(() => !!initialData?.shareToken)
  const [shareUrl, setShareUrl] = React.useState(() => {
    if (!initialData?.shareToken) return ''
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://getblox.io'
    return `${base}/blox/r/${initialData.shareToken}`
  })
  const [saving, setSaving] = React.useState(false)

  // Cargar días importados desde Excel (sessionStorage)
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

  // Cargar clientes
  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await listClientsByTrainer(supabase, trainerId)
        if (cancelled) return
        const mapped: BloxClient[] = rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email ?? '',
          trainingDaysPerWeek: r.training_days_per_week ?? null,
          whatsapp: r.whatsapp ?? '',
          notes: r.notes ?? '',
          avatarUrl: r.avatar_url ?? undefined,
          currentRoutineName: r.current_routine_name,
        }))
        setClients(mapped)
      } catch {
        if (!cancelled) setClients(loadClients())
      }
    })()
    return () => { cancelled = true }
  }, [trainerId, supabase])

  // Share link
  React.useEffect(() => {
    if (shareLink && !shareUrl) {
      const token = crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      const base = typeof window !== 'undefined' ? window.location.origin : 'https://getblox.io'
      setShareUrl(`${base}/blox/r/${token}`)
    }
    if (!shareLink) setShareUrl('')
  }, [shareLink, shareUrl])

  /* ─── Day operations ─── */
  function addDay() {
    setDays((p) => [...p, newDay(DAY_LABELS[p.length] ?? `${p.length + 1}`)])
  }

  function duplicateDay(dayIdx: number) {
    const source = days[dayIdx]
    if (!source) return
    const dup: RoutineDay = {
      ...structuredClone(source),
      id: crypto.randomUUID(),
      name: source.name ? `${source.name} (copia)` : '',
      sections: source.sections.map((s) => ({
        ...structuredClone(s),
        id: crypto.randomUUID(),
        exercises: s.exercises.map((ex) => ({ ...structuredClone(ex), id: crypto.randomUUID() })),
      })),
    }
    setDays((p) => [...p.slice(0, dayIdx + 1), dup, ...p.slice(dayIdx + 1)])
  }

  function removeDay(idx: number) {
    if (days.length <= 1) {
      toast.error('Necesitás al menos un día')
      return
    }
    const d = days[idx]
    if (!d) return
    const hasContent = d.sections.some((s) => s.exercises.length > 0)
    if (hasContent && !window.confirm('¿Eliminar este día y todo su contenido?')) return
    setDays((p) => p.filter((_, i) => i !== idx))
  }

  /* ─── Section/block operations ─── */
  function addSection(dayId: string, preset?: typeof BLOCK_PRESETS[number]) {
    const label = preset?.label ?? 'Bloque personalizado'
    setDays((p) =>
      p.map((d) =>
        d.id === dayId
          ? { ...d, sections: [...d.sections, { id: crypto.randomUUID(), name: label, collapsed: false, exercises: [] }] }
          : d,
      ),
    )
  }

  function removeSection(dayIdx: number, secIdx: number) {
    const s = days[dayIdx]?.sections[secIdx]
    if (!s) return
    if (s.exercises.length > 0 && !window.confirm('Esta sección tiene ejercicios. ¿Eliminarla igual?')) return
    setDays((p) =>
      p.map((d, di) =>
        di !== dayIdx ? d : { ...d, sections: d.sections.filter((_, si) => si !== secIdx) },
      ),
    )
  }

  function toggleSectionCollapsed(dayIdx: number, secIdx: number) {
    setDays((p) =>
      p.map((d, di) =>
        di !== dayIdx
          ? d
          : {
              ...d,
              sections: d.sections.map((s, si) =>
                si === secIdx ? { ...s, collapsed: !s.collapsed } : s,
              ),
            },
      ),
    )
  }

  /* ─── Exercise operations ─── */
  function addExercise(dayId: string, sectionId: string) {
    setDays((p) =>
      p.map((d) => {
        if (d.id !== dayId) return d
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === sectionId ? { ...s, exercises: [...s.exercises, newExercise()] } : s,
          ),
        }
      }),
    )
  }

  function updateExercise(dayIdx: number, secIdx: number, exIdx: number, patch: Partial<RoutineExercise>) {
    setDays((p) =>
      p.map((d, di) => {
        if (di !== dayIdx) return d
        return {
          ...d,
          sections: d.sections.map((s, si) => {
            if (si !== secIdx) return s
            return { ...s, exercises: s.exercises.map((ex, ei) => (ei === exIdx ? { ...ex, ...patch } : ex)) }
          }),
        }
      }),
    )
  }

  function removeExercise(dayIdx: number, secIdx: number, exIdx: number) {
    setDays((p) =>
      p.map((d, di) => {
        if (di !== dayIdx) return d
        return {
          ...d,
          sections: d.sections.map((s, si) => {
            if (si !== secIdx) return s
            return { ...s, exercises: s.exercises.filter((_, ei) => ei !== exIdx) }
          }),
        }
      }),
    )
  }

  function openLibrary(dayId: string, sectionId: string) {
    setPickTarget({ dayId, sectionId })
    setLibraryOpen(true)
  }

  function onPickLibrary(lib: LibraryExercise) {
    if (!pickTarget) return
    setDays((prev) =>
      prev.map((d) => {
        if (d.id !== pickTarget.dayId) return d
        return {
          ...d,
          sections: d.sections.map((s) =>
            s.id === pickTarget.sectionId ? { ...s, exercises: [...s.exercises, exFromLibrary(lib)] } : s,
          ),
        }
      }),
    )
  }

  /* ─── Save ─── */
  function durWeeksApprox() {
    return durUnit === 'weeks' ? durAmt : durAmt * 4
  }

  const filteredClients = React.useMemo(() => {
    const q = clientQuery.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
  }, [clients, clientQuery])

  async function saveRoutine(assign: boolean) {
    if (saving) return
    const n = name.trim()
    if (!n) { toast.error('Escribí un nombre para la rutina'); return }
    if (days.length === 0) { toast.error('Agregá al menos un día'); return }

    setSaving(true)
    const ids = assign ? [...selClients] : []
    const shareToken = shareLink && shareUrl ? (shareUrl.split('/').pop() ?? null) : null

    const routineInput = {
      trainerId,
      name: n,
      description: null,
      durationWeeks: durWeeksApprox(),
      startDateIso: activateNow ? new Date().toISOString() : new Date(`${startDate}T12:00:00`).toISOString(),
      days: structuredClone(days),
      assignedClientIds: ids,
      status: 'active' as const,
      shareToken,
    }

    try {
      if (isEditMode && routineId) {
        await updateRoutine(supabase, routineId, routineInput)
      } else {
        await saveRoutineToSupabase(supabase, routineInput)
      }

      if (ids.length) {
        const next = loadClients().map((c) => ids.includes(c.id) ? { ...c, currentRoutineName: n } : c)
        saveClients(next)
        const names = ids.map((id) => clients.find((c) => c.id === id)?.name).filter(Boolean).join(', ')
        toast.success(
          isEditMode
            ? `Rutina "${n}" actualizada y asignada a ${names}`
            : `Rutina "${n}" creada y asignada a ${names}`,
        )
      } else {
        toast.success(
          isEditMode
            ? `Rutina "${n}" actualizada correctamente`
            : `Rutina "${n}" guardada en tu biblioteca`,
        )
      }
      router.push('/blox/admin/rutinas')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo ${isEditMode ? 'actualizar' : 'guardar'}: ${msg}`)
      setSaving(false)
    }
  }

  const endStr = format(
    durUnit === 'weeks' ? addWeeks(activateNow ? new Date() : new Date(`${startDate}T12:00:00`), durAmt) : addMonths(activateNow ? new Date() : new Date(`${startDate}T12:00:00`), durAmt),
    "d 'de' MMMM yyyy",
    { locale: es },
  )
  const selNames = [...selClients].map((id) => clients.find((c) => c.id === id)?.name).filter(Boolean) as string[]

  /* ─── RENDER ─── */
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#edece7] bg-white px-5 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => step === 2 ? setStep(1) : router.push('/blox/admin/rutinas')}
            className="flex items-center gap-1.5 text-[15px] font-medium text-[#5e5d5c] transition-colors hover:text-[#302f2b]"
          >
            <ChevronLeft className="size-5" />
            {isEditMode ? 'Editar rutina' : 'Crear rutina'}
          </button>
        </div>

        {/* Paso indicador */}
        <div className="flex items-center gap-1.5 text-[13px] text-[#8f8e8b]">
          <span className={step === 1 ? 'font-semibold text-[#302f2b]' : ''}>1. Estructura</span>
          <ChevronRight className="size-3.5" />
          <span className={step === 2 ? 'font-semibold text-[#302f2b]' : ''}>2. Asignación</span>
        </div>

        <button
          type="button"
          onClick={() => step === 1 ? setStep(2) : saveRoutine(selClients.size > 0)}
          disabled={!name.trim() || saving}
          className="inline-flex h-9 items-center justify-center rounded-xl bg-[#2a6b4a] px-5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? 'Guardando...' : step === 1 ? 'Siguiente →' : (isEditMode ? 'Actualizar rutina' : 'Guardar rutina')}
        </button>
      </header>

      {step === 1 ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-32">
          {/* Nombre de la rutina — en la parte superior, prominente */}
          <div className="border-b border-[#edece7] py-4">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8f8e8b]">
              Título de la rutina
            </p>
            <input
              className="w-full bg-transparent text-[17px] font-semibold text-[#302f2b] outline-none placeholder:text-[#c1c0bb]"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Título de la rutina de entrenamiento"
            />
          </div>

          {/* Duración */}
          <div className="flex items-center gap-3 py-4 border-b border-[#edece7]">
            <span className="text-[13px] font-semibold text-[#5e5d5c]">Duración:</span>
            <input
              type="number"
              min={1}
              className="blox-input w-20 text-center"
              style={{ borderRadius: 10, height: 34 }}
              value={durAmt}
              onChange={(e) => setDurAmt(Math.max(1, parseInt(e.target.value, 10) || 1))}
            />
            <div className="relative">
              <select
                className="blox-select appearance-none pr-7 text-[13px]"
                style={{ borderRadius: 10, height: 34 }}
                value={durUnit}
                onChange={(e) => setDurUnit(e.target.value as 'weeks' | 'months')}
              >
                <option value="weeks">Semanas</option>
                <option value="months">Meses</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-[#8f8e8b]" />
            </div>
          </div>

          {/* Días, secciones y ejercicios */}
          <div className="flex flex-col gap-10 lg:flex-row">
            {/* Columna izquierda: Builder */}
            <div className="flex-1">
              <h3 className="mb-3 text-sm font-bold text-[#5e5d5c]">Días, secciones y ejercicios</h3>

              <div className="space-y-6">
                {days.map((day, dayIdx) => (
                  <div key={day.id} className="rounded-2xl border border-[#edece7] bg-[#fafaf8] p-5">
                    {/* Day header */}
                    <div className="mb-4 flex items-center gap-3">
                      <span className="text-lg font-bold text-[#302f2b]">
                        Día {DAY_LABELS[dayIdx] ?? dayIdx + 1}
                      </span>
                      <input
                        className="blox-input flex-1"
                        style={{ borderRadius: 12, background: 'white' }}
                        value={day.name}
                        onChange={(e) =>
                          setDays((p) => p.map((d, i) => (i === dayIdx ? { ...d, name: e.target.value } : d)))
                        }
                        placeholder="Nombre del día (ej: Empuje)"
                      />
                      <button
                        type="button"
                        className="blox-btn-ghost"
                        style={{ borderRadius: 8 }}
                        onClick={() => duplicateDay(dayIdx)}
                      >
                        Duplicar día
                      </button>
                      <button
                        type="button"
                        className="blox-btn-ghost text-red-600"
                        style={{ borderRadius: 8, color: '#e85d2a', borderColor: '#e85d2a' }}
                        onClick={() => removeDay(dayIdx)}
                      >
                        Eliminar
                      </button>
                    </div>

                    {/* Sections/blocks */}
                    <div className="space-y-4">
                      {day.sections.map((sec, secIdx) => {
                        const meta = getSectionMeta(sec.name)
                        const isActive = resolvedActive?.dayId === day.id && resolvedActive?.sectionId === sec.id
                        return (
                          <div
                            key={sec.id}
                            className="space-y-2"
                            onClick={() => setActiveBlock({ dayId: day.id, sectionId: sec.id })}
                          >
                            {/* Section header */}
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition-opacity hover:opacity-80"
                                style={{ background: `${meta.color}15`, color: meta.color }}
                                onClick={(e) => { e.stopPropagation(); toggleSectionCollapsed(dayIdx, secIdx) }}
                              >
                                {meta.emoji} {sec.name}
                                {sec.collapsed
                                  ? <ChevronDown className="size-3.5 ml-0.5" />
                                  : <ChevronUp className="size-3.5 ml-0.5" />}
                                {sec.collapsed && sec.exercises.length > 0 && (
                                  <span className="ml-1 opacity-70">({sec.exercises.length})</span>
                                )}
                              </button>
                              <button
                                type="button"
                                className="text-xs font-medium text-[#8f8e8b] transition-colors hover:text-red-500"
                                onClick={(e) => { e.stopPropagation(); removeSection(dayIdx, secIdx) }}
                              >
                                Quitar bloque
                              </button>
                            </div>

                            {/* Exercise table — oculto cuando sec.collapsed */}
                            {!sec.collapsed && (
                              <div className={`rounded-xl border bg-white transition-all ${isActive ? 'border-[#5dba84] ring-2 ring-[#5dba84]/20' : 'border-[#edece7]'}`}>
                                {/* Table header */}
                                {sec.exercises.length > 0 && (
                                  <div className="flex items-center gap-2 border-b border-[#edece7] px-3 py-1.5">
                                    <span className="flex-1 text-xs text-[#8f8e8b]">Ejercicio</span>
                                    <span className="w-16 text-center text-xs text-[#8f8e8b]">Series</span>
                                    <span className="w-16 text-center text-xs text-[#8f8e8b]">Reps.</span>
                                    <span className="w-16 text-center text-xs text-[#8f8e8b]">Descanso</span>
                                    <span className="w-8" />
                                  </div>
                                )}

                                {/* Exercises / empty state */}
                                {sec.exercises.length === 0 ? (
                                  <div className="flex flex-col items-center justify-center gap-2 py-7 text-center">
                                    <Dumbbell className="size-7 text-[#d1d0cb]" />
                                    <p className="text-[13px] text-[#8f8e8b]">No hay ejercicios</p>
                                    <button
                                      type="button"
                                      className="flex items-center gap-1.5 rounded-lg bg-[#f0faf4] px-3 py-1.5 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#e0f5eb]"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setActiveBlock({ dayId: day.id, sectionId: sec.id })
                                        addExercise(day.id, sec.id)
                                      }}
                                    >
                                      <Plus className="size-3.5" />
                                      Agregar ejercicio
                                    </button>
                                  </div>
                                ) : (
                                  <>
                                    <div className="divide-y divide-[#edece7]">
                                      {sec.exercises.map((ex, exIdx) => (
                                        <div key={ex.id} className="px-3 py-2">
                                          <ExerciseRow
                                            ex={ex}
                                            onUpdate={(patch) => updateExercise(dayIdx, secIdx, exIdx, patch)}
                                            onRemove={() => removeExercise(dayIdx, secIdx, exIdx)}
                                          />
                                        </div>
                                      ))}
                                    </div>
                                    {/* Add exercise */}
                                    <div className="border-t border-[#edece7] px-3 py-2">
                                      <button
                                        type="button"
                                        className="flex items-center gap-1.5 text-sm font-medium text-[#302f2b] transition-colors hover:text-[#2a6b4a]"
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setActiveBlock({ dayId: day.id, sectionId: sec.id })
                                          addExercise(day.id, sec.id)
                                        }}
                                      >
                                        <Plus className="size-4" />
                                        Ejercicio
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Add block buttons */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="blox-btn-ghost text-sm"
                        style={{ borderRadius: 8 }}
                        onClick={() => addSection(day.id, BLOCK_PRESETS[2])}
                      >
                        + Bloque estiramiento
                      </button>
                      <button
                        type="button"
                        className="blox-btn-ghost text-sm"
                        style={{ borderRadius: 8 }}
                        onClick={() => addSection(day.id)}
                      >
                        + Bloque personalizado
                      </button>
                    </div>
                  </div>
                ))}

                {/* Add day */}
                <button
                  type="button"
                  className="blox-btn-ghost w-full"
                  style={{ borderRadius: 8 }}
                  onClick={addDay}
                >
                  <Plus className="size-4" />
                  Agregar día
                </button>
              </div>
            </div>

            {/* Columna derecha: Resumen + Biblioteca */}
            <div className="w-full lg:w-[400px]">

              {/* Panel de resumen */}
              <div className="mb-4 rounded-2xl border border-[#edece7] bg-white p-4">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#8f8e8b]">Resumen</p>
                <div className="flex gap-6">
                  <div>
                    <p className="text-[22px] font-bold text-[#302f2b]">{countExercises(days)}</p>
                    <p className="text-[12px] text-[#8f8e8b]">Ejercicios</p>
                  </div>
                  <div>
                    <p className="text-[22px] font-bold text-[#302f2b]">
                      {days.reduce((n, d) => n + d.sections.reduce((m, s) => m + s.exercises.reduce((k, ex) => {
                        const sets = parseInt(ex.setsReps.split(/[x×]/i)[0] ?? '0', 10)
                        return k + (isNaN(sets) ? 0 : sets)
                      }, 0), 0), 0)}
                    </p>
                    <p className="text-[12px] text-[#8f8e8b]">Series totales</p>
                  </div>
                  <div>
                    <p className="text-[22px] font-bold text-[#302f2b]">{days.length}</p>
                    <p className="text-[12px] text-[#8f8e8b]">Días</p>
                  </div>
                </div>
              </div>

              {/* Biblioteca */}
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#5e5d5c]">Biblioteca de ejercicios</h3>
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-[13px] font-bold text-[#2a6b4a]"
                  onClick={() => {
                    setPickTarget(null)
                    setLibraryOpen(true)
                  }}
                >
                  <Plus className="size-3.5" />
                  Crear ejercicio
                </button>
              </div>
              <div>
                <ExerciseLibraryInline
                  activeLabel={activeLabel}
                  onPick={(lib) => {
                    if (!resolvedActive) return
                    setDays((prev) =>
                      prev.map((d) => {
                        if (d.id !== resolvedActive.dayId) return d
                        return {
                          ...d,
                          sections: d.sections.map((s) =>
                            s.id === resolvedActive.sectionId
                              ? { ...s, exercises: [...s.exercises, exFromLibrary(lib)] }
                              : s,
                          ),
                        }
                      }),
                    )
                    const dayIdx = days.findIndex((d) => d.id === resolvedActive.dayId)
                    const sec = days[dayIdx]?.sections.find((s) => s.id === resolvedActive.sectionId)
                    toast.success(
                      sec
                        ? `"${lib.name}" → Día ${DAY_LABELS[dayIdx] ?? dayIdx + 1} · ${sec.name}`
                        : `"${lib.name}" agregado`,
                    )
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (

        /* ─── Step 2: Asignación ─── */
        <div className="min-h-0 flex-1 overflow-y-auto p-6 pb-40 md:px-20">
          <h2 className="mb-8 text-[27px] font-medium text-[#4a5051]">
            Asigná la rutina a tus clientes
          </h2>

          <div className="mx-auto max-w-3xl space-y-8">
            <section className="blox-panel space-y-4 p-5">
              <h3 className="text-sm font-bold text-[#5e5d5c]">Asignar a clientes</h3>
              <input
                className="blox-input"
                style={{ borderRadius: 12 }}
                placeholder="Buscar cliente..."
                value={clientQuery}
                onChange={(e) => setClientQuery(e.target.value)}
              />
              <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {filteredClients.map((c) => (
                  <li key={c.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selClients.has(c.id)}
                        onChange={() => setSelClients((s) => toggleSet(s, c.id))}
                        className="size-4 rounded border-[#edece7] text-[#2a6b4a]"
                      />
                      <span className="flex size-9 items-center justify-center rounded-full bg-[#f4f9f4] text-xs font-bold text-[#2a6b4a]">
                        {initialsFromName(c.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-[#302f2b]">{c.name}</p>
                        <p className="truncate text-xs text-[#8f8e8b]">
                          {c.currentRoutineName ? `Rutina actual: ${c.currentRoutineName}` : 'Sin rutina asignada'}
                        </p>
                      </div>
                    </label>
                  </li>
                ))}
                {filteredClients.length === 0 && (
                  <li className="py-6 text-center text-sm text-[#8f8e8b]">
                    No hay clientes. Crealos primero en la sección de clientes.
                  </li>
                )}
              </ul>
            </section>

            <section className="blox-panel space-y-4 p-5">
              <h3 className="text-sm font-bold text-[#5e5d5c]">Programación</h3>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={activateNow} onChange={(e) => setActivateNow(e.target.checked)} className="size-4 rounded" />
                Activar ahora
              </label>
              {!activateNow && (
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#5e5d5c]">Programar para</label>
                  <input type="date" className="blox-input max-w-xs" style={{ borderRadius: 12 }} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
              )}
              <div className="space-y-2">
                <p className="text-sm font-bold text-[#5e5d5c]">Día y horario sugerido</p>
                <div className="flex flex-wrap gap-1">
                  {WEEK.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWeekSel((s) => toggleSet(s, w.id))}
                      className={`size-9 rounded-full text-xs font-bold transition-colors ${
                        weekSel.has(w.id) ? 'bg-[#2a6b4a] text-white' : 'bg-[#fafaf8] text-[#8f8e8b]'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
                <input type="time" className="blox-input max-w-[140px]" style={{ borderRadius: 12 }} value={timeSuggest} onChange={(e) => setTimeSuggest(e.target.value)} />
              </div>
              <p className="text-sm text-[#8f8e8b]">
                Duración: {durAmt} {durUnit === 'weeks' ? 'semanas' : 'meses'} — finaliza aprox. el{' '}
                <strong className="text-[#302f2b]">{endStr}</strong>
              </p>
            </section>

            <section className="blox-panel space-y-4 p-5">
              <h3 className="text-sm font-bold text-[#5e5d5c]">Notificación al cliente</h3>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="size-4 rounded" />
                Notificar al cliente sobre la nueva rutina
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={shareLink} onChange={(e) => setShareLink(e.target.checked)} className="size-4 rounded" />
                Compartir por link
              </label>
              {shareLink && shareUrl && (
                <div className="flex flex-wrap items-center gap-2">
                  <code className="max-w-full flex-1 truncate rounded-lg bg-[#fafaf8] px-2 py-1 text-xs">{shareUrl}</code>
                  <button type="button" className="blox-btn-secondary" onClick={() => { void navigator.clipboard.writeText(shareUrl); toast.success('Link copiado') }}>
                    <Copy className="size-4" /> Copiar
                  </button>
                </div>
              )}
            </section>

            <section className="blox-panel space-y-2 p-5">
              <h3 className="text-sm font-bold text-[#5e5d5c]">Resumen</h3>
              <ul className="space-y-1 text-sm text-[#8f8e8b]">
                <li><span className="text-[#302f2b]">Rutina:</span> {name.trim() || '—'}</li>
                <li><span className="text-[#302f2b]">Duración:</span> {durAmt} {durUnit === 'weeks' ? 'semanas' : 'meses'}</li>
                <li><span className="text-[#302f2b]">Contenido:</span> {days.length} días, {countExercises(days)} ejercicios</li>
                <li><span className="text-[#302f2b]">Clientes:</span> {selNames.length ? selNames.join(', ') : 'Sin asignar'}</li>
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="sticky bottom-0 z-30 flex items-center justify-end gap-2 border-t border-[#edece7] bg-white px-6 py-3">
        {step === 1 ? (
          <>
            <button type="button" className="blox-btn-ghost" onClick={() => router.push('/blox/admin/rutinas')}>
              Cancelar
            </button>
            <button type="button" className="blox-btn-primary" style={{ borderRadius: 12 }} onClick={() => setStep(2)}>
              Continuar a asignación →
            </button>
          </>
        ) : (
          <>
            <button type="button" className="blox-btn-ghost" onClick={() => setStep(1)}>
              ← Volver
            </button>
            {selClients.size === 0 ? (
              <button type="button" className="blox-btn-secondary" onClick={() => saveRoutine(false)} disabled={saving}>
                {saving ? (isEditMode ? 'Actualizando...' : 'Guardando...') : (isEditMode ? 'Actualizar sin asignar' : 'Guardar sin asignar')}
              </button>
            ) : (
              <button type="button" className="blox-btn-primary" style={{ borderRadius: 12 }} onClick={() => saveRoutine(true)} disabled={saving}>
                {saving ? (isEditMode ? 'Actualizando...' : 'Guardando...') : (isEditMode ? 'Actualizar rutina →' : 'Asignar y guardar →')}
              </button>
            )}
          </>
        )}
      </footer>

      <ExerciseLibraryDrawer open={libraryOpen} onClose={() => setLibraryOpen(false)} onPick={onPickLibrary} />
    </div>
  )
}

/* ─── Thumbnail de ejercicio (color según grupo muscular) ─── */
const GROUP_THUMB_COLORS: Record<string, string> = {
  'Pecho': '#f59e0b',
  'Espalda': '#3b82f6',
  'Hombros': '#8b5cf6',
  'Bíceps': '#10b981',
  'Tríceps': '#ef4444',
  'Piernas': '#f97316',
  'Glúteos': '#ec4899',
  'Core': '#d97706',
  'Cardio': '#dc2626',
  'Movilidad': '#0891b2',
  'Full Body': '#2a6b4a',
}
function ExerciseThumb({ muscleGroup }: { muscleGroup?: string }) {
  const initial = muscleGroup ? muscleGroup[0]?.toUpperCase() ?? '?' : '?'
  const bg = (muscleGroup && GROUP_THUMB_COLORS[muscleGroup]) ?? '#8f8e8b'
  return (
    <div
      className="flex shrink-0 size-10 items-center justify-center rounded-xl text-[13px] font-bold text-white"
      style={{ background: bg }}
    >
      {initial}
    </div>
  )
}

/* ─── Biblioteca de ejercicios inline (columna derecha, step 1) ─── */
function ExerciseLibraryInline({
  onPick,
  activeLabel,
}: {
  onPick: (ex: LibraryExercise) => void
  activeLabel?: string | null
}) {
  const [list, setList] = React.useState<LibraryExercise[]>([])
  const [query, setQuery] = React.useState('')
  const [muscleFilter, setMuscleFilter] = React.useState<string>('Todos')

  React.useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
        const json = (await res.json()) as { ok?: boolean; data?: LibraryExercise[] }
        if (json.ok && Array.isArray(json.data)) {
          setList(json.data)
          return
        }
      } catch { /* fallback */ }
    })()
  }, [])

  // Grupos musculares presentes en la biblioteca
  const presentGroups = React.useMemo(() => {
    const groups = new Set<string>()
    list.forEach((e) => { if (e.muscleGroup) groups.add(e.muscleGroup) })
    return ['Todos', ...MUSCLE_GROUPS.filter((g) => groups.has(g))]
  }, [list])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return list.filter((e) => {
      const matchGroup = muscleFilter === 'Todos' || e.muscleGroup === muscleFilter
      const matchQuery = !q || e.name.toLowerCase().includes(q) || (e.muscleGroup && e.muscleGroup.toLowerCase().includes(q))
      return matchGroup && matchQuery
    })
  }, [list, query, muscleFilter])

  return (
    <div className="rounded-2xl border border-[#edece7] bg-white p-4 space-y-3">
      {activeLabel && (
        <div className="flex items-center gap-2 rounded-lg bg-[#f0faf4] px-3 py-2 text-xs font-medium text-[#2a6b4a]">
          <span className="text-[#8f8e8b]">Agregar a:</span>
          <span className="truncate">{activeLabel}</span>
        </div>
      )}

      {/* Buscador */}
      <input
        className="blox-input"
        style={{ borderRadius: 10 }}
        placeholder="Buscar ejercicio..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {/* Filtros en dropdowns */}
      <div className="flex gap-2">
        {/* Equipamiento (cosmético) */}
        <div className="relative flex-1">
          <select
            className="blox-select w-full appearance-none pr-7 text-[12px]"
            style={{ borderRadius: 10, height: 34 }}
          >
            <option>Todo el equipamiento</option>
            <option>Barra</option>
            <option>Mancuernas</option>
            <option>Máquina</option>
            <option>Sin equipamiento</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-[#8f8e8b]" />
        </div>

        {/* Grupo muscular (funcional) */}
        <div className="relative flex-1">
          <select
            className="blox-select w-full appearance-none pr-7 text-[12px]"
            style={{ borderRadius: 10, height: 34 }}
            value={muscleFilter}
            onChange={(e) => setMuscleFilter(e.target.value)}
          >
            {presentGroups.map((g) => (
              <option key={g} value={g}>
                {g === 'Todos' ? 'Todos los músculos' : g}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-[#8f8e8b]" />
        </div>
      </div>

      {/* Lista de ejercicios */}
      <div className="max-h-[420px] space-y-1 overflow-y-auto -mx-1 px-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <Dumbbell className="size-7 text-[#d1d0cb]" />
            <p className="text-[13px] text-[#8f8e8b]">
              {list.length === 0 ? 'Cargando ejercicios...' : 'Sin resultados para esta búsqueda.'}
            </p>
          </div>
        ) : (
          filtered.map((ex) => (
            <div
              key={ex.id}
              className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-[#fafaf8]"
            >
              <ExerciseThumb muscleGroup={ex.muscleGroup} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#302f2b]">{ex.name}</p>
                {ex.muscleGroup && (
                  <p className="text-[11px] text-[#8f8e8b]">{ex.muscleGroup}</p>
                )}
              </div>
              <button
                type="button"
                aria-label={`Agregar ${ex.name}`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#1d6df0] text-white transition-colors hover:bg-[#1558c0]"
                onClick={() => onPick(ex)}
              >
                <Plus className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
