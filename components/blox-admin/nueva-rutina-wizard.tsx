'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { addMonths, addWeeks, format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  CopyPlus,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react'
import { ExerciseLibraryDrawer } from '@/components/blox-admin/exercise-library-drawer'
import { moveDown, moveUp, reorder } from '@/lib/blox-admin/arrays'
import { loadClients, saveClients } from '@/lib/blox-admin/storage'
import { listClientsByTrainer } from '@/lib/supabase/clientsRepo'
import { saveRoutine as saveRoutineToSupabase } from '@/lib/supabase/routinesRepo'
import { getSupabaseBrowser } from '@/lib/supabaseClient'
import type {
  BloxClient,
  LibraryExercise,
  RoutineDay,
  RoutineExercise,
  RoutineSection,
} from '@/lib/blox-admin/types'

const WEEK = [
  { id: 'mon', label: 'L' },
  { id: 'tue', label: 'M' },
  { id: 'wed', label: 'X' },
  { id: 'thu', label: 'J' },
  { id: 'fri', label: 'V' },
  { id: 'sat', label: 'S' },
  { id: 'sun', label: 'D' },
] as const

function newSection(name = 'Sección'): RoutineSection {
  return {
    id: crypto.randomUUID(),
    name,
    collapsed: false,
    exercises: [],
  }
}

function newDay(i: number): RoutineDay {
  return {
    id: crypto.randomUUID(),
    name: `Día ${i + 1} — Entrenamiento`,
    collapsed: false,
    sections: [newSection('Bloque principal')],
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

function Stepper({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4">
      <div className="flex items-center gap-2">
        <span
          className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${
            step === 1 ? 'bg-[var(--primary)] text-white' : 'bg-[var(--border)] text-[var(--text-muted)]'
          }`}
        >
          1
        </span>
        <span
          className={`text-sm font-semibold ${
            step === 1 ? 'text-[var(--text-title)]' : 'text-[var(--text-muted)]'
          }`}
        >
          Información
        </span>
      </div>
      <span className="text-[var(--text-off)]" aria-hidden>
        →
      </span>
      <div className="flex items-center gap-2">
        <span
          className={`flex size-8 items-center justify-center rounded-full text-sm font-bold ${
            step === 2 ? 'bg-[var(--primary)] text-white' : 'bg-[var(--border)] text-[var(--text-muted)]'
          }`}
        >
          2
        </span>
        <span
          className={`text-sm font-semibold ${
            step === 2 ? 'text-[var(--text-title)]' : 'text-[var(--text-muted)]'
          }`}
        >
          Asignación
        </span>
      </div>
    </div>
  )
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

export function NuevaRutinaWizard() {
  const router = useRouter()
  const [step, setStep] = React.useState<1 | 2>(1)
  const [name, setName] = React.useState('')
  const [durAmt, setDurAmt] = React.useState(4)
  const [durUnit, setDurUnit] = React.useState<'weeks' | 'months'>('weeks')
  const [days, setDays] = React.useState<RoutineDay[]>(() => [newDay(0)])
  const [libraryOpen, setLibraryOpen] = React.useState(false)
  const [pickTarget, setPickTarget] = React.useState<{ dayId: string; sectionId: string } | null>(null)
  const [newSectionForDay, setNewSectionForDay] = React.useState<string | null>(null)
  const [newSectionName, setNewSectionName] = React.useState('')

  const [clients, setClients] = React.useState<BloxClient[]>([])
  const [clientQuery, setClientQuery] = React.useState('')
  const [selClients, setSelClients] = React.useState<Set<string>>(() => new Set())
  const [activateNow, setActivateNow] = React.useState(true)
  const [startDate, setStartDate] = React.useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [weekSel, setWeekSel] = React.useState<Set<string>>(() => new Set(['mon', 'wed', 'fri']))
  const [timeSuggest, setTimeSuggest] = React.useState('08:00')
  const [notify, setNotify] = React.useState(true)
  const [shareLink, setShareLink] = React.useState(false)
  const [shareUrl, setShareUrl] = React.useState('')

  const [dragDay, setDragDay] = React.useState<number | null>(null)
  const [dragSec, setDragSec] = React.useState<{ dayIdx: number; secIdx: number } | null>(null)
  const [dragEx, setDragEx] = React.useState<{
    dayIdx: number
    secIdx: number
    exIdx: number
  } | null>(null)

  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      const supabase = getSupabaseBrowser()
      if (!supabase) {
        // Sin Supabase (dev sin env): fallback a seeds de localStorage.
        if (!cancelled) setClients(loadClients())
        return
      }
      try {
        const rows = await listClientsByTrainer(supabase)
        if (cancelled) return
        // Convertimos ClientRow (Supabase) → BloxClient (tipo local del wizard)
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
      } catch (err) {
        console.error('[wizard] no se pudo listar clientes desde Supabase:', err)
        if (!cancelled) {
          toast.error('No se pudieron cargar los clientes. Usando lista local.')
          setClients(loadClients())
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  React.useEffect(() => {
    if (shareLink && !shareUrl) {
      const token = crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      const base = typeof window !== 'undefined' ? window.location.origin : 'https://getblox.io'
      setShareUrl(`${base}/blox/r/${token}`)
    }
    if (!shareLink) setShareUrl('')
  }, [shareLink, shareUrl])

  function durWeeksApprox() {
    return durUnit === 'weeks' ? durAmt : durAmt * 4
  }

  function startDt(): Date {
    return activateNow ? new Date() : new Date(`${startDate}T12:00:00`)
  }

  function endApprox() {
    const s = startDt()
    return durUnit === 'weeks' ? addWeeks(s, durAmt) : addMonths(s, durAmt)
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

  function confirmDelete(msg: string) {
    return typeof window !== 'undefined' ? window.confirm(msg) : true
  }

  function removeDay(idx: number) {
    const d = days[idx]
    if (!d) return
    const has =
      d.sections.some((s) => s.exercises.length > 0) || d.sections.length > 1 || d.name.trim() !== ''
    if (has && !confirmDelete('¿Eliminar este día y todo su contenido?')) return
    setDays((p) => p.filter((_, i) => i !== idx))
  }

  function removeSection(dayIdx: number, secIdx: number) {
    const s = days[dayIdx]?.sections[secIdx]
    if (!s) return
    if (s.exercises.length > 0 && !confirmDelete('Esta sección tiene ejercicios. ¿Eliminarla igual?')) return
    setDays((p) =>
      p.map((d, di) => {
        if (di !== dayIdx) return d
        return { ...d, sections: d.sections.filter((_, si) => si !== secIdx) }
      }),
    )
  }

  function addDay() {
    setDays((p) => [...p, newDay(p.length)])
  }

  function commitNewSection(e: React.FormEvent) {
    e.preventDefault()
    const label = newSectionName.trim() || 'Sección'
    if (!newSectionForDay) return
    setDays((p) =>
      p.map((d) =>
        d.id === newSectionForDay ? { ...d, sections: [...d.sections, newSection(label)] } : d,
      ),
    )
    setNewSectionForDay(null)
    setNewSectionName('')
  }

  function updateExercise(
    dayIdx: number,
    secIdx: number,
    exIdx: number,
    patch: Partial<RoutineExercise>,
  ) {
    setDays((p) =>
      p.map((d, di) => {
        if (di !== dayIdx) return d
        return {
          ...d,
          sections: d.sections.map((s, si) => {
            if (si !== secIdx) return s
            return {
              ...s,
              exercises: s.exercises.map((ex, ei) => (ei === exIdx ? { ...ex, ...patch } : ex)),
            }
          }),
        }
      }),
    )
  }

  function dupExercise(dayIdx: number, secIdx: number, exIdx: number) {
    const ex = days[dayIdx]?.sections[secIdx]?.exercises[exIdx]
    if (!ex) return
    const copy: RoutineExercise = { ...ex, id: crypto.randomUUID() }
    setDays((p) =>
      p.map((d, di) => {
        if (di !== dayIdx) return d
        return {
          ...d,
          sections: d.sections.map((s, si) => {
            if (si !== secIdx) return s
            const next = [...s.exercises]
            next.splice(exIdx + 1, 0, copy)
            return { ...s, exercises: next }
          }),
        }
      }),
    )
  }

  function delExercise(dayIdx: number, secIdx: number, exIdx: number) {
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

  const filteredClients = React.useMemo(() => {
    const q = clientQuery.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
  }, [clients, clientQuery])

  async function saveRoutine(assign: boolean) {
    if (saving) return
    const n = name.trim()
    if (!n) {
      toast.error('Escribí un nombre para la rutina')
      return
    }
    if (days.length === 0) {
      toast.error('Agregá al menos un día')
      return
    }

    const supabase = getSupabaseBrowser()
    if (!supabase) {
      toast.error('Supabase no está configurado. Revisá .env.local.')
      return
    }

    setSaving(true)
    const ids = assign ? [...selClients] : []
    const shareToken = shareLink && shareUrl ? (shareUrl.split('/').pop() ?? null) : null

    try {
      await saveRoutineToSupabase(supabase, {
        name: n,
        description: null,
        durationWeeks: durWeeksApprox(),
        startDateIso: activateNow
          ? new Date().toISOString()
          : new Date(`${startDate}T12:00:00`).toISOString(),
        days: structuredClone(days),
        assignedClientIds: ids,
        status: 'active',
        shareToken,
      })

      // Mantenemos el cache de localStorage para que `currentRoutineName` se vea
      // en /blox/admin/clientes (que todavía lee de localStorage — deuda técnica).
      if (ids.length) {
        const next = loadClients().map((c) =>
          ids.includes(c.id) ? { ...c, currentRoutineName: n } : c,
        )
        saveClients(next)
        const names = ids
          .map((id) => clients.find((c) => c.id === id)?.name)
          .filter(Boolean)
          .join(', ')
        toast.success(`Rutina "${n}" creada y asignada a ${names}`)
      } else {
        toast.success(`Rutina "${n}" guardada en tu biblioteca`)
      }

      router.push('/blox/admin/rutinas')
      router.refresh()
    } catch (err) {
      console.error('[wizard] error guardando rutina:', err)
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo guardar la rutina: ${msg}`)
      setSaving(false)
    }
  }

  const endStr = format(endApprox(), "d 'de' MMMM yyyy", { locale: es })
  const selNames = [...selClients]
    .map((id) => clients.find((c) => c.id === id)?.name)
    .filter(Boolean) as string[]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-white px-6 py-3">
        <button
          type="button"
          className="blox-btn-ghost mb-2"
          onClick={() => router.push('/blox/admin/rutinas')}
        >
          ← Volver a Rutinas
        </button>
        <h1 className="text-xl font-semibold text-[var(--text-title)]">Crear nueva rutina</h1>
      </header>
      <Stepper step={step} />

      {step === 1 ? (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto p-6 pb-32 md:p-8">
            <div className="mx-auto max-w-3xl space-y-6">
              <section className="blox-panel space-y-4 p-5">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">Datos generales</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-sm font-semibold text-[var(--text-title)]">
                      Nombre de la rutina <span className="text-red-600">*</span>
                    </label>
                    <input
                      className="blox-input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="ej. Upper-Lower Split — 4 días"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-[var(--text-title)]">Duración total</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        className="blox-input w-24"
                        value={durAmt}
                        onChange={(e) => setDurAmt(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      />
                      <select
                        className="blox-select max-w-[160px]"
                        value={durUnit}
                        onChange={(e) => setDurUnit(e.target.value as 'weeks' | 'months')}
                      >
                        <option value="weeks">semanas</option>
                        <option value="months">meses</option>
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">
                  Días, secciones y ejercicios
                </h2>
                {days.map((day, dayIdx) => (
                  <div
                    key={day.id}
                    className="blox-panel overflow-hidden"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragDay !== null) setDays((p) => reorder(p, dragDay, dayIdx))
                      setDragDay(null)
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                      <button
                        type="button"
                        className="blox-btn-ghost !h-8 !px-2"
                        onClick={() =>
                          setDays((p) =>
                            p.map((d, i) => (i === dayIdx ? { ...d, collapsed: !d.collapsed } : d)),
                          )
                        }
                        aria-expanded={!day.collapsed}
                      >
                        {day.collapsed ? (
                          <ChevronRight className="size-4" />
                        ) : (
                          <ChevronDown className="size-4" />
                        )}
                      </button>
                      <span
                        className="cursor-grab text-[var(--text-off)]"
                        draggable
                        onDragStart={() => setDragDay(dayIdx)}
                        onDragEnd={() => setDragDay(null)}
                      >
                        <GripVertical className="size-4" aria-hidden />
                      </span>
                      <input
                        className="blox-input min-w-[200px] flex-1 font-semibold"
                        value={day.name}
                        onChange={(e) =>
                          setDays((p) =>
                            p.map((d, i) => (i === dayIdx ? { ...d, name: e.target.value } : d)),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="blox-btn-ghost !h-8"
                        onClick={() => setDays((p) => moveUp(p, dayIdx))}
                        disabled={dayIdx === 0}
                      >
                        <ChevronUp className="size-4" />
                      </button>
                      <button
                        type="button"
                        className="blox-btn-ghost !h-8"
                        onClick={() => setDays((p) => moveDown(p, dayIdx))}
                        disabled={dayIdx === days.length - 1}
                      >
                        <ChevronDown className="size-4" />
                      </button>
                      <button
                        type="button"
                        className="blox-btn-ghost !h-8 text-red-600"
                        onClick={() => removeDay(dayIdx)}
                        aria-label="Eliminar día"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    {!day.collapsed ? (
                      <div className="space-y-3 p-3">
                        {day.sections.map((sec, secIdx) => (
                          <div
                            key={sec.id}
                            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (
                                dragSec &&
                                dragSec.dayIdx === dayIdx &&
                                dragSec.secIdx !== secIdx
                              ) {
                                setDays((p) =>
                                  p.map((d, di) => {
                                    if (di !== dayIdx) return d
                                    return {
                                      ...d,
                                      sections: reorder(d.sections, dragSec.secIdx, secIdx),
                                    }
                                  }),
                                )
                              }
                              setDragSec(null)
                            }}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                className="blox-btn-ghost !h-8 !px-2"
                                onClick={() =>
                                  setDays((p) =>
                                    p.map((d, di) => {
                                      if (di !== dayIdx) return d
                                      return {
                                        ...d,
                                        sections: d.sections.map((s, si) =>
                                          si === secIdx ? { ...s, collapsed: !s.collapsed } : s,
                                        ),
                                      }
                                    }),
                                  )
                                }
                              >
                                {sec.collapsed ? (
                                  <ChevronRight className="size-4" />
                                ) : (
                                  <ChevronDown className="size-4" />
                                )}
                              </button>
                              <span
                                className="cursor-grab text-[var(--text-off)]"
                                draggable
                                onDragStart={() => setDragSec({ dayIdx, secIdx })}
                                onDragEnd={() => setDragSec(null)}
                              >
                                <GripVertical className="size-4" aria-hidden />
                              </span>
                              <input
                                className="blox-input max-w-xs flex-1 font-medium"
                                value={sec.name}
                                onChange={(e) =>
                                  setDays((p) =>
                                    p.map((d, di) => {
                                      if (di !== dayIdx) return d
                                      return {
                                        ...d,
                                        sections: d.sections.map((s, si) =>
                                          si === secIdx ? { ...s, name: e.target.value } : s,
                                        ),
                                      }
                                    }),
                                  )
                                }
                              />
                              <button
                                type="button"
                                className="blox-btn-ghost !h-8"
                                onClick={() =>
                                  setDays((p) =>
                                    p.map((d, di) => {
                                      if (di !== dayIdx) return d
                                      return {
                                        ...d,
                                        sections: moveUp(d.sections, secIdx),
                                      }
                                    }),
                                  )
                                }
                                disabled={secIdx === 0}
                              >
                                <ChevronUp className="size-4" />
                              </button>
                              <button
                                type="button"
                                className="blox-btn-ghost !h-8"
                                onClick={() =>
                                  setDays((p) =>
                                    p.map((d, di) => {
                                      if (di !== dayIdx) return d
                                      return {
                                        ...d,
                                        sections: moveDown(d.sections, secIdx),
                                      }
                                    }),
                                  )
                                }
                                disabled={secIdx === day.sections.length - 1}
                              >
                                <ChevronDown className="size-4" />
                              </button>
                              <button
                                type="button"
                                className="blox-btn-ghost !h-8 text-red-600"
                                onClick={() => removeSection(dayIdx, secIdx)}
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>

                            {!sec.collapsed ? (
                              <div className="mt-3 space-y-3">
                                {sec.exercises.map((ex, exIdx) => (
                                  <div
                                    key={ex.id}
                                    className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3"
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={() => {
                                      if (
                                        dragEx &&
                                        dragEx.dayIdx === dayIdx &&
                                        dragEx.secIdx === secIdx &&
                                        dragEx.exIdx !== exIdx
                                      ) {
                                        setDays((p) =>
                                          p.map((d, di) => {
                                            if (di !== dayIdx) return d
                                            return {
                                              ...d,
                                              sections: d.sections.map((s, si) => {
                                                if (si !== secIdx) return s
                                                return {
                                                  ...s,
                                                  exercises: reorder(s.exercises, dragEx.exIdx, exIdx),
                                                }
                                              }),
                                            }
                                          }),
                                        )
                                      }
                                      setDragEx(null)
                                    }}
                                  >
                                    <div className="mb-2 flex items-center gap-2">
                                      <span
                                        className="cursor-grab text-[var(--text-off)]"
                                        draggable
                                        onDragStart={() =>
                                          setDragEx({ dayIdx, secIdx, exIdx })
                                        }
                                        onDragEnd={() => setDragEx(null)}
                                      >
                                        <GripVertical className="size-4" aria-hidden />
                                      </span>
                                      <input
                                        className="blox-input flex-1 font-medium"
                                        value={ex.name}
                                        onChange={(e) =>
                                          updateExercise(dayIdx, secIdx, exIdx, {
                                            name: e.target.value,
                                          })
                                        }
                                        placeholder="Nombre del ejercicio *"
                                        required
                                      />
                                      <button
                                        type="button"
                                        className="blox-btn-ghost !h-8"
                                        onClick={() => dupExercise(dayIdx, secIdx, exIdx)}
                                        title="Duplicar"
                                      >
                                        <CopyPlus className="size-4" aria-hidden />
                                      </button>
                                      <button
                                        type="button"
                                        className="blox-btn-ghost !h-8 text-red-600"
                                        onClick={() => delExercise(dayIdx, secIdx, exIdx)}
                                      >
                                        ×
                                      </button>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                      <input
                                        className="blox-input"
                                        placeholder="Series × Reps (ej. 4×12)"
                                        value={ex.setsReps}
                                        onChange={(e) =>
                                          updateExercise(dayIdx, secIdx, exIdx, {
                                            setsReps: e.target.value,
                                          })
                                        }
                                      />
                                      <input
                                        className="blox-input"
                                        placeholder="Descanso (ej. 90s)"
                                        value={ex.rest}
                                        onChange={(e) =>
                                          updateExercise(dayIdx, secIdx, exIdx, { rest: e.target.value })
                                        }
                                      />
                                    </div>
                                    <textarea
                                      className="blox-textarea mt-2 !min-h-[64px]"
                                      placeholder="Notas / instrucciones (opcional)"
                                      value={ex.notes}
                                      onChange={(e) =>
                                        updateExercise(dayIdx, secIdx, exIdx, {
                                          notes: e.target.value,
                                        })
                                      }
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  className="blox-btn-secondary w-full"
                                  onClick={() => openLibrary(day.id, sec.id)}
                                >
                                  <Plus className="size-4" aria-hidden />
                                  Agregar ejercicio
                                </button>
                              </div>
                            ) : null}
                          </div>
                        ))}

                        {newSectionForDay === day.id ? (
                          <form
                            className="flex flex-wrap items-end gap-2 rounded-xl border border-dashed border-[var(--primary)] p-3"
                            onSubmit={commitNewSection}
                          >
                            <div className="min-w-[200px] flex-1 space-y-1">
                              <label className="text-xs font-semibold text-[var(--text-muted)]">
                                Nombre de la sección
                              </label>
                              <input
                                className="blox-input"
                                placeholder="ej. Calentamiento"
                                value={newSectionName}
                                onChange={(e) => setNewSectionName(e.target.value)}
                                autoFocus
                              />
                            </div>
                            <button type="submit" className="blox-btn-primary">
                              Agregar
                            </button>
                            <button
                              type="button"
                              className="blox-btn-ghost"
                              onClick={() => {
                                setNewSectionForDay(null)
                                setNewSectionName('')
                              }}
                            >
                              Cancelar
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            className="blox-btn-ghost w-full"
                            onClick={() => setNewSectionForDay(day.id)}
                          >
                            <Plus className="size-4" aria-hidden />
                            Agregar sección
                          </button>
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}

                <button type="button" className="blox-btn-secondary" onClick={addDay}>
                  <Plus className="size-4" aria-hidden />
                  Agregar día
                </button>
              </section>
            </div>
          </div>

          <footer className="fixed bottom-0 left-0 right-0 z-30 flex justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:left-[276px]">
            <button
              type="button"
              className="blox-btn-ghost"
              onClick={() => router.push('/blox/admin/rutinas')}
            >
              Cancelar
            </button>
            <button type="button" className="blox-btn-primary" onClick={() => setStep(2)}>
              Continuar a asignación →
            </button>
          </footer>
        </>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto p-6 pb-40 md:p-8">
            <div className="mx-auto max-w-3xl space-y-8">
              <section className="blox-panel space-y-4 p-5">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">Asignar a clientes</h2>
                <input
                  className="blox-input"
                  placeholder="Buscar cliente…"
                  value={clientQuery}
                  onChange={(e) => setClientQuery(e.target.value)}
                />
                <ul className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {filteredClients.map((c) => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selClients.has(c.id)}
                          onChange={() => setSelClients((s) => toggleSet(s, c.id))}
                          className="size-4 rounded border-[var(--border)] text-[var(--primary)]"
                        />
                        <span
                          className="flex size-9 items-center justify-center rounded-full text-xs font-bold text-[var(--primary)]"
                          style={{ background: 'var(--primary-light)' }}
                        >
                          {initialsFromName(c.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-[var(--text-title)]">{c.name}</p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {c.currentRoutineName
                              ? `Rutina actual: ${c.currentRoutineName}`
                              : 'Sin rutina asignada'}
                          </p>
                        </div>
                      </label>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="blox-panel space-y-4 p-5">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">Programación</h2>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={activateNow}
                    onChange={(e) => setActivateNow(e.target.checked)}
                    className="size-4 rounded border-[var(--border)]"
                  />
                  Activar ahora
                </label>
                {!activateNow ? (
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-[var(--text-title)]">
                      Programar para
                    </label>
                    <input
                      type="date"
                      className="blox-input max-w-xs"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                ) : null}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-title)]">
                    Día y horario sugerido (recordatorio)
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {WEEK.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWeekSel((s) => toggleSet(s, w.id))}
                        className={`size-9 rounded-full text-xs font-bold transition-colors ${
                          weekSel.has(w.id)
                            ? 'bg-[var(--primary)] text-white'
                            : 'bg-[var(--bg)] text-[var(--text-muted)]'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="time"
                    className="blox-input max-w-[140px]"
                    value={timeSuggest}
                    onChange={(e) => setTimeSuggest(e.target.value)}
                  />
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  Duración: {durAmt} {durUnit === 'weeks' ? 'semanas' : 'meses'} → finaliza
                  aprox. el <strong className="text-[var(--text-title)]">{endStr}</strong>
                </p>
              </section>

              <section className="blox-panel space-y-4 p-5">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">Notificación al cliente</h2>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={notify}
                    onChange={(e) => setNotify(e.target.checked)}
                    className="size-4 rounded border-[var(--border)]"
                  />
                  Notificar al cliente sobre la nueva rutina
                </label>
                {notify ? (
                  <p className="rounded-xl bg-[var(--primary-light)] px-3 py-2 text-xs text-[var(--text-body)]">
                    {activateNow
                      ? 'Se enviará notificación push / in-app al guardar con clientes asignados.'
                      : 'Se enviará la notificación cuando la rutina se active en la fecha programada.'}
                  </p>
                ) : null}
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={shareLink}
                    onChange={(e) => setShareLink(e.target.checked)}
                    className="size-4 rounded border-[var(--border)]"
                  />
                  Compartir por link
                </label>
                {shareLink && shareUrl ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="max-w-full flex-1 truncate rounded-lg bg-[var(--bg)] px-2 py-1 text-xs">
                      {shareUrl}
                    </code>
                    <button
                      type="button"
                      className="blox-btn-secondary"
                      onClick={() => {
                        void navigator.clipboard.writeText(shareUrl)
                        toast.success('Link copiado')
                      }}
                    >
                      <Copy className="size-4" aria-hidden />
                      Copiar link
                    </button>
                  </div>
                ) : null}
              </section>

              <section className="blox-panel space-y-2 p-5">
                <h2 className="text-sm font-semibold text-[var(--text-title)]">Resumen</h2>
                <ul className="space-y-1 text-sm text-[var(--text-muted)]">
                  <li>
                    <span className="text-[var(--text-title)]">Rutina:</span> {name.trim() || '—'}
                  </li>
                  <li>
                    <span className="text-[var(--text-title)]">Duración:</span> {durAmt}{' '}
                    {durUnit === 'weeks' ? 'semanas' : 'meses'}
                  </li>
                  <li>
                    <span className="text-[var(--text-title)]">Contenido:</span> {days.length} días,{' '}
                    {countExercises(days)} ejercicios
                  </li>
                  <li>
                    <span className="text-[var(--text-title)]">Clientes:</span>{' '}
                    {selNames.length ? selNames.join(', ') : 'Sin asignar'}
                  </li>
                  <li>
                    <span className="text-[var(--text-title)]">Inicio:</span>{' '}
                    {activateNow ? 'Ahora' : startDate}
                  </li>
                  <li>
                    <span className="text-[var(--text-title)]">Notificación:</span>{' '}
                    {notify ? 'Activa' : 'No'}
                  </li>
                </ul>
              </section>
            </div>
          </div>

          <footer className="fixed bottom-0 left-0 right-0 z-30 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:left-[276px]">
            <button type="button" className="blox-btn-ghost" onClick={() => setStep(1)}>
              ← Volver a información
            </button>
            {selClients.size === 0 ? (
              <button
                type="button"
                className="blox-btn-secondary"
                onClick={() => saveRoutine(false)}
                disabled={saving}
              >
                {saving ? 'Guardando…' : 'Guardar sin asignar'}
              </button>
            ) : (
              <button
                type="button"
                className="blox-btn-primary"
                onClick={() => saveRoutine(true)}
                disabled={saving}
              >
                {saving ? 'Guardando…' : 'Asignar y guardar →'}
              </button>
            )}
          </footer>
        </>
      )}

      <ExerciseLibraryDrawer open={libraryOpen} onClose={() => setLibraryOpen(false)} onPick={onPickLibrary} />
    </div>
  )
}
