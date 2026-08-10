'use client'

/**
 * ExercisePickerModal — selección de ejercicios para una sección de rutina.
 *
 * Reemplaza el picker de-a-uno por un modal contextual con MULTISELECCIÓN:
 * buscás, tocás varios (se van a una bandeja), y los cargás todos juntos con
 * el CTA principal. Sin límite artificial de resultados, con crear-inline.
 *
 * Core del producto: idéntico para todos los admines y todos los planes.
 * Sin gating. Mobile-first (sheet full-screen) · Desktop (modal centrado).
 *
 * Búsqueda por nombre o grupo muscular + multiselect + bandeja + crear-inline.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import {
  IconSearch as Search,
  IconX as X,
  IconPlus as Plus,
  IconCheck as Check,
  IconBarbell as Dumbbell,
  IconChevronDown as ChevronDown,
} from '@tabler/icons-react'
import type { LibraryExercise } from '@/lib/blox-admin/types'

const RENDER_LIMIT = 80

/**
 * Filtro desplegable con SELECCIÓN MÚLTIPLE (checkboxes).
 * Pill que abre un panel: podés marcar varias zonas/equipos a la vez.
 * Sin selección = no filtra. El pill muestra "Glúteos +2" cuando hay varias.
 */
function MultiFilter({
  label,
  selected,
  options,
  onChange,
}: {
  label: string
  selected: string[]
  options: string[]
  onChange: (next: string[]) => void
}) {
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  const active = selected.length > 0

  React.useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  function toggle(o: string) {
    onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o])
  }

  const text =
    selected.length === 0 ? label
    : selected.length === 1 ? selected[0]
    : `${selected[0]} +${selected.length - 1}`

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 transition-colors ${
          active ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#E5E5E5] bg-white hover:border-[#cfd8cf]'
        }`}
      >
        <span
          className={`max-w-[140px] truncate text-[13px] font-semibold ${
            active ? 'text-[#2a6b4a]' : 'text-[#525252]'
          }`}
        >
          {text}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 transition-transform ${active ? 'text-[#2a6b4a]' : 'text-[#525252]'} ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-1.5 max-h-[260px] w-[230px] overflow-y-auto overscroll-contain rounded-xl border border-[#E5E5E5] bg-white py-1 shadow-xl">
          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#737373]">{label}</span>
            {active && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-[11px] font-semibold text-[#2a6b4a] hover:underline"
              >
                Limpiar
              </button>
            )}
          </div>
          {options.map((o) => {
            const on = selected.includes(o)
            return (
              <button
                key={o}
                type="button"
                onClick={() => toggle(o)}
                aria-pressed={on}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#FAFAFA]"
              >
                <span
                  className={`flex size-[18px] shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                    on ? 'border-[#2a6b4a] bg-[var(--admin-btn)]' : 'border-[#D4D4D4] bg-white'
                  }`}
                >
                  {on && <Check className="size-3 text-white" stroke={3} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#0A0A0A]">{o}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

type Props = {
  open: boolean
  exercises: LibraryExercise[]
  /** Nombre de la sección a la que se agrega (contexto en el header). */
  sectionName?: string
  onClose: () => void
  /** Se llama con TODOS los seleccionados, en orden de selección. */
  onAdd: (picked: LibraryExercise[]) => void
}

/** Miniatura neutra (sin rainbow por grupo — DS: evitar muchos colores). */
function Thumb() {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f0faf4]">
      <Dumbbell className="size-4 text-[#2a6b4a]" aria-hidden="true" />
    </span>
  )
}

export function ExercisePickerModal({ open, exercises, sectionName, onClose, onAdd }: Props) {
  const [query, setQuery] = React.useState('')
  const [muscleFilter, setMuscleFilter] = React.useState<string[]>([])
  const [equipFilter, setEquipFilter] = React.useState<string[]>([])
  const [picked, setPicked] = React.useState<LibraryExercise[]>([])
  const [mounted, setMounted] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // El portal solo existe en cliente (document no está en SSR). Mismo patrón
  // que el resto de los modales del wizard.
  React.useEffect(() => { setMounted(true) }, [])

  // Reset al abrir/cerrar; focus a la búsqueda.
  React.useEffect(() => {
    if (!open) { setQuery(''); setPicked([]); setMuscleFilter([]); setEquipFilter([]); return }
    const t = setTimeout(() => inputRef.current?.focus(), 60)
    return () => clearTimeout(t)
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const pickedIds = React.useMemo(() => new Set(picked.map((p) => p.id)), [picked])

  // Las opciones salen de la biblioteca real, no de una lista hardcodeada: si
  // la migración de equipment/discipline todavía no corrió, el filtro no tiene
  // valores y directamente no se muestra.
  const muscleOptions = React.useMemo(() => {
    const set = new Set<string>()
    for (const e of exercises) {
      const g = e.muscleGroup?.trim()
      if (g) set.add(g)
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'es'))
  }, [exercises])

  const equipOptions = React.useMemo(() => {
    const set = new Set<string>()
    for (const e of exercises) {
      const eq = e.equipment?.trim()
      if (eq) set.add(eq)
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'es'))
  }, [exercises])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((e) => {
      // Sin selección = no filtra. Con varias = OR dentro del filtro, AND entre filtros.
      if (muscleFilter.length > 0 && !muscleFilter.includes(e.muscleGroup?.trim() ?? '')) return false
      if (equipFilter.length > 0 && !equipFilter.includes(e.equipment?.trim() ?? '')) return false
      if (!q) return true
      const g = e.muscleGroup?.trim() || e.discipline?.trim() || 'Sin grupo'
      return e.name.toLowerCase().includes(q) || g.toLowerCase().includes(q)
    })
  }, [exercises, query, muscleFilter, equipFilter])

  const hasFilters = muscleFilter.length > 0 || equipFilter.length > 0

  function clearFilters() {
    setMuscleFilter([])
    setEquipFilter([])
  }

  const shown = filtered.slice(0, RENDER_LIMIT)
  const overflow = filtered.length - shown.length
  const hasQuery = query.trim() !== ''

  // ¿La búsqueda coincide exacto con algún ejercicio? Si no, ofrecemos crearlo.
  const exactMatch = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? exercises.some((e) => e.name.toLowerCase() === q) : true
  }, [exercises, query])

  function toggle(ex: LibraryExercise) {
    setPicked((prev) =>
      prev.some((p) => p.id === ex.id) ? prev.filter((p) => p.id !== ex.id) : [...prev, ex],
    )
  }

  function createFromQuery() {
    const name = query.trim()
    if (!name) return
    const custom: LibraryExercise = { id: `custom-${Date.now()}`, name }
    setPicked((prev) => [...prev, custom])
    setQuery('')
    inputRef.current?.focus()
  }

  function addManual() {
    onAdd([{ id: `manual-${Date.now()}`, name: '' }])
  }

  function confirm() {
    if (picked.length === 0) return
    onAdd(picked)
  }

  if (!open || !mounted) return null

  return createPortal(
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex bg-black/45 sm:items-center sm:justify-center sm:p-4"
      style={{ fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Agregar ejercicios"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-h-[92vh] sm:min-h-[620px] sm:max-w-[680px] sm:rounded-2xl sm:shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E5E5] px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-[#0A0A0A]">Agregar ejercicios</h2>
            <p className="truncate text-[12px] text-[#525252]">
              {sectionName ? <>a <span className="font-semibold text-[#2a6b4a]">{sectionName}</span></> : 'Elegí uno o varios'}
              {' · '}{exercises.length.toLocaleString('es-AR')} en tu biblioteca
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 shrink-0 rounded-lg p-1.5 text-[#525252] transition-colors hover:bg-[#f3f4f6] hover:text-[#0A0A0A]"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Búsqueda */}
        <div className="px-5 pb-2 pt-3">
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#2a6b4a] bg-[#f0faf4] px-4 py-2.5">
            <Search className="size-4 shrink-0 text-[#2a6b4a]" aria-hidden="true" />
            <input
              ref={inputRef}
              className="flex-1 bg-transparent text-[15px] text-[#0A0A0A] outline-none placeholder:text-[#525252]"
              placeholder="Buscar por nombre o grupo muscular…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-label="Buscar ejercicio"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); inputRef.current?.focus() }}
                aria-label="Borrar búsqueda"
                className="shrink-0 rounded-full p-1 text-[#525252] transition-colors hover:text-[#0A0A0A]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          {/* Filtros con selección múltiple. flex-wrap y NO overflow-x-auto:
              el scroll horizontal recortaría el panel desplegable. */}
          {(muscleOptions.length > 0 || equipOptions.length > 0) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {muscleOptions.length > 0 && (
                <MultiFilter
                  label="Zona muscular"
                  selected={muscleFilter}
                  options={muscleOptions}
                  onChange={setMuscleFilter}
                />
              )}
              {equipOptions.length > 0 && (
                <MultiFilter
                  label="Equipamiento"
                  selected={equipFilter}
                  options={equipOptions}
                  onChange={setEquipFilter}
                />
              )}
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="shrink-0 whitespace-nowrap px-1 text-[12px] font-semibold text-[#525252] underline-offset-2 transition-colors hover:text-[#0A0A0A] hover:underline"
                >
                  Limpiar
                </button>
              )}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#525252]">
              {hasQuery || hasFilters
                ? `${filtered.length.toLocaleString('es-AR')} resultado${filtered.length === 1 ? '' : 's'}`
                : 'Biblioteca'}
            </p>
            <button
              type="button"
              onClick={addManual}
              className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#2a6b4a] underline-offset-2 transition-colors hover:underline"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Escribir manualmente
            </button>
          </div>
        </div>

        {/* Resultados */}
        <div className="min-h-0 flex-1 overflow-y-auto px-2">
          {/* Crear desde la búsqueda si no hay match exacto */}
          {query.trim() && !exactMatch && (
            <button
              type="button"
              onClick={createFromQuery}
              className="mb-1 flex w-full items-center gap-3 rounded-xl border border-dashed border-[#2a6b4a]/40 bg-[#f0faf4] px-3 py-3 text-left transition-colors hover:border-[#2a6b4a]"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white">
                <Plus className="size-4 text-[#2a6b4a]" aria-hidden="true" />
              </span>
              <p className="text-[13px] text-[#525252]">
                Crear <span className="font-semibold text-[#0A0A0A]">"{query.trim()}"</span> como ejercicio nuevo
              </p>
            </button>
          )}

          {shown.map((ex) => {
            const isSel = pickedIds.has(ex.id)
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => toggle(ex)}
                aria-pressed={isSel}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                  isSel ? 'bg-[#f0faf4]' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                <Thumb />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#0A0A0A]">{ex.name}</p>
                  <p className="truncate text-[12px] text-[#525252]">
                    {[ex.muscleGroup ?? ex.discipline ?? 'Sin grupo', ex.equipment]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    isSel ? 'border-[#2a6b4a] bg-[var(--admin-btn)]' : 'border-[#D4D4D4] bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {isSel ? <Check className="size-3.5 text-white" stroke={3} /> : <Plus className="size-3.5 text-[#525252]" />}
                </span>
              </button>
            )
          })}

          {overflow > 0 && (
            <p className="px-3 py-3 text-center text-[12px] text-[#737373]">
              Mostrando {shown.length} de {filtered.length.toLocaleString('es-AR')} · afiná con los filtros o la búsqueda
            </p>
          )}
          {filtered.length === 0 && hasFilters && (
            <div className="px-4 py-10 text-center">
              <p className="text-[14px] text-[#737373]">Ningún ejercicio con esos filtros</p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 text-[13px] font-semibold text-[#2a6b4a] underline-offset-2 hover:underline"
              >
                Limpiar filtros
              </button>
            </div>
          )}
          {filtered.length === 0 && !query.trim() && !hasFilters && (
            <p className="px-4 py-10 text-center text-[14px] text-[#737373]">Sin ejercicios en la biblioteca</p>
          )}
        </div>

        {/* Bandeja de seleccionados */}
        {picked.length > 0 && (
          <div className="border-t border-[#E5E5E5] bg-[#FAFAFA] px-4 py-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2a6b4a]">
                Seleccionados · {picked.length}
              </p>
              <button
                type="button"
                onClick={() => setPicked([])}
                className="text-[11px] font-semibold text-[#525252] transition-colors hover:text-[#0A0A0A]"
              >
                Limpiar
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {picked.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E5E5E5] bg-white py-1 pl-3 pr-1.5 text-[12px] font-medium text-[#0A0A0A]"
                >
                  <span className="max-w-[140px] truncate">{p.name}</span>
                  <button
                    type="button"
                    onClick={() => toggle(p)}
                    aria-label={`Quitar ${p.name}`}
                    className="flex size-4 items-center justify-center rounded-full text-[#525252] transition-colors hover:bg-[#f3f4f6] hover:text-[#0A0A0A]"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-[#E5E5E5] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[14px] font-semibold text-[#525252] transition-colors hover:text-[#0A0A0A]"
          >
            Volver
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={picked.length === 0}
            className="ml-auto flex h-12 min-w-0 max-w-[70%] items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 sm:max-w-none sm:px-6"
          >
            <Plus className="size-4" stroke={2.5} />
            {picked.length === 0 ? (
              <span className="truncate">Agregar ejercicios</span>
            ) : (
              <span className="truncate">Agregar {picked.length} ejercicio{picked.length === 1 ? '' : 's'}</span>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
