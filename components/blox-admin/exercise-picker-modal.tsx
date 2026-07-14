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
 * Búsqueda por nombre + chips de filtro por disciplina y grupo muscular
 * (combinan con la búsqueda) + multiselect + bandeja + crear-inline. Al tocar
 * un chip se listan TODOS los ejercicios de ese grupo (sin cap), para recorrerlo
 * entero.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import {
  IconSearch as Search,
  IconX as X,
  IconPlus as Plus,
  IconCheck as Check,
  IconBarbell as Dumbbell,
} from '@tabler/icons-react'
import type { LibraryExercise } from '@/lib/blox-admin/types'

const RENDER_LIMIT = 80
const DISCIPLINE_GROUPS = ['HYROX', 'CrossFit'] as const
const groupCollator = new Intl.Collator('es', { sensitivity: 'base' })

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
  const [picked, setPicked] = React.useState<LibraryExercise[]>([])
  const [activeGroups, setActiveGroups] = React.useState<Set<string>>(new Set())
  const [mounted, setMounted] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // El portal solo existe en cliente (document no está en SSR). Mismo patrón
  // que el resto de los modales del wizard.
  React.useEffect(() => { setMounted(true) }, [])

  // Reset al abrir/cerrar; focus a la búsqueda.
  React.useEffect(() => {
    if (!open) { setQuery(''); setPicked([]); setActiveGroups(new Set()); return }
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

  // Grupos musculares + disciplinas presentes, con conteo.
  const groups = React.useMemo(() => {
    const counts = new Map<string, number>()
    for (const e of exercises) {
      const g = e.muscleGroup?.trim() || 'Sin grupo'
      counts.set(g, (counts.get(g) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => {
      if (a[0] === 'Sin grupo') return 1
      if (b[0] === 'Sin grupo') return -1
      return groupCollator.compare(a[0], b[0])
    })
  }, [exercises])

  const disciplineGroups = React.useMemo(() => {
    return DISCIPLINE_GROUPS
      .map((label) => groups.find(([g]) => g === label))
      .filter((g): g is [string, number] => Boolean(g))
  }, [groups])

  const muscleGroups = React.useMemo(() => {
    return groups.filter(([g]) => !DISCIPLINE_GROUPS.includes(g as (typeof DISCIPLINE_GROUPS)[number]))
  }, [groups])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((e) => {
      const g = e.muscleGroup?.trim() || 'Sin grupo'
      if (activeGroups.size > 0 && !activeGroups.has(g)) return false
      if (!q) return true
      return e.name.toLowerCase().includes(q) || g.toLowerCase().includes(q)
    })
  }, [exercises, query, activeGroups])

  // Con un chip activo mostramos TODO el grupo (acotado, ~cientos) para poder
  // recorrerlo. Sin chip, tope inicial para no montar 3000+ nodos de una.
  const shown = activeGroups.size > 0 ? filtered : filtered.slice(0, RENDER_LIMIT)
  const overflow = filtered.length - shown.length
  const hasFilter = query.trim() !== '' || activeGroups.size > 0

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

  function confirm() {
    if (picked.length === 0) return
    onAdd(picked)
  }

  function toggleGroup(group: string) {
    setActiveGroups((prev) => {
      const next = new Set(prev)
      if (next.has(group)) next.delete(group)
      else next.add(group)
      return next
    })
  }

  function FilterChip({ group, count }: { group: string; count: number }) {
    const active = activeGroups.has(group)
    return (
      <button
        type="button"
        onClick={() => toggleGroup(group)}
        aria-pressed={active}
        className={`inline-flex h-8 max-w-full min-w-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold leading-none transition-[background-color,border-color,color,transform] active:scale-[0.98] ${
          active
            ? 'border-[#2a6b4a] bg-[#f0faf4] text-[#2a6b4a]'
            : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
        }`}
      >
        <span className="truncate">{group}</span>
        <span className={active ? 'text-[#2a6b4a]/60' : 'text-[#A8B0AA]'}>
          {count.toLocaleString('es-AR')}
        </span>
      </button>
    )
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
        className="flex h-full w-full max-w-full flex-col overflow-hidden bg-white sm:h-auto sm:max-h-[85vh] sm:max-w-[640px] sm:rounded-2xl sm:shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E7EAE6] px-5 pb-3 pt-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-bold text-[#0C0E0C]">Agregar ejercicios</h2>
            <p className="truncate text-[12px] text-[#667069]">
              {sectionName ? <>a <span className="font-semibold text-[#2a6b4a]">{sectionName}</span></> : 'Elegí uno o varios'}
              {' · '}{exercises.length.toLocaleString('es-AR')} en tu biblioteca
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-1 shrink-0 rounded-lg p-1.5 text-[#667069] transition-colors hover:bg-[#f3f4f6] hover:text-[#0C0E0C]"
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
              className="flex-1 bg-transparent text-[15px] text-[#0C0E0C] outline-none placeholder:text-[#667069]"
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
                className="shrink-0 rounded-full p-1 text-[#667069] transition-colors hover:text-[#0C0E0C]"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#667069]">
            {hasFilter ? `${filtered.length.toLocaleString('es-AR')} resultado${filtered.length === 1 ? '' : 's'}` : 'Biblioteca'}
          </p>
        </div>

        {/* Chips de filtro por disciplina y grupo muscular. Sin scroll horizontal:
            envuelven en filas para que todos los filtros visibles se puedan tocar. */}
        {groups.length > 1 && (
          <div className="min-w-0 shrink-0 overflow-x-hidden border-b border-[#F0F2EE] px-5 pb-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveGroups(new Set())}
                aria-pressed={activeGroups.size === 0}
                className={`inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[12px] font-semibold leading-none transition-[background-color,border-color,color,transform] active:scale-[0.98] ${
                  activeGroups.size === 0
                    ? 'border-[#2a6b4a] bg-[#f0faf4] text-[#2a6b4a]'
                    : 'border-[#E7EAE6] bg-white text-[#667069] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                }`}
              >
                Todos
              </button>

              {disciplineGroups.length > 0 && (
                <span className="ml-1 w-full pt-1 text-[10px] font-bold uppercase tracking-wider text-[#8A928C] sm:ml-2 sm:w-auto sm:pt-0">
                  Disciplina
                </span>
              )}
              {disciplineGroups.map(([g, count]) => (
                <FilterChip key={g} group={g} count={count} />
              ))}
            </div>

            {muscleGroups.length > 0 && (
              <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
                <span className="w-full text-[10px] font-bold uppercase tracking-wider text-[#8A928C] sm:w-auto">
                  Grupo muscular
                </span>
                {muscleGroups.map(([g, count]) => (
                  <FilterChip key={g} group={g} count={count} />
                ))}
              </div>
            )}

            {activeGroups.size > 0 && (
              <button
                type="button"
                onClick={() => setActiveGroups(new Set())}
                className="mt-2 text-[11px] font-semibold text-[#2a6b4a] transition-colors hover:text-[#1f5139]"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}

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
              <p className="text-[13px] text-[#667069]">
                Crear <span className="font-semibold text-[#0C0E0C]">"{query.trim()}"</span> como ejercicio nuevo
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
                  isSel ? 'bg-[#f0faf4]' : 'hover:bg-[#FAFBF8]'
                }`}
              >
                <Thumb />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-[#0C0E0C]">{ex.name}</p>
                  <p className="text-[12px] text-[#667069]">
                    {ex.muscleGroup ?? 'Sin grupo'}
                  </p>
                </div>
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    isSel ? 'border-[#2a6b4a] bg-[var(--admin-btn)]' : 'border-[#D9DED9] bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {isSel ? <Check className="size-3.5 text-white" stroke={3} /> : <Plus className="size-3.5 text-[#667069]" />}
                </span>
              </button>
            )
          })}

          {overflow > 0 && (
            <p className="px-3 py-3 text-center text-[12px] text-[#8A928C]">
              Mostrando {shown.length} de {filtered.length.toLocaleString('es-AR')} · buscá o tocá un grupo para filtrar
            </p>
          )}
          {filtered.length === 0 && !query.trim() && (
            <p className="px-4 py-10 text-center text-[14px] text-[#8A928C]">Sin ejercicios en la biblioteca</p>
          )}
        </div>

        {/* Bandeja de seleccionados */}
        {picked.length > 0 && (
          <div className="border-t border-[#E7EAE6] bg-[#FAFBF8] px-4 py-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2a6b4a]">
                Seleccionados · {picked.length}
              </p>
              <button
                type="button"
                onClick={() => setPicked([])}
                className="text-[11px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
              >
                Limpiar
              </button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {picked.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E7EAE6] bg-white py-1 pl-3 pr-1.5 text-[12px] font-medium text-[#0C0E0C]"
                >
                  <span className="max-w-[140px] truncate">{p.name}</span>
                  <button
                    type="button"
                    onClick={() => toggle(p)}
                    aria-label={`Quitar ${p.name}`}
                    className="flex size-4 items-center justify-center rounded-full text-[#667069] transition-colors hover:bg-[#f3f4f6] hover:text-[#0C0E0C]"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-[#E7EAE6] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[14px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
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
