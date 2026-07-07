'use client'

import * as React from 'react'
import { IconX as X } from '@tabler/icons-react'
import type { LibraryExercise } from '@/lib/blox-admin/types'
import { MUSCLE_GROUPS } from '@/lib/blox-admin/types'
import {
  loadExercises,
  peekExercisesDisk,
  persistCustomExercise,
  setCustomExercisesOnly,
} from '@/lib/blox-admin/storage'

type Props = {
  open: boolean
  onClose: () => void
  onPick: (ex: LibraryExercise) => void
}

export function ExerciseLibraryDrawer({ open, onClose, onPick }: Props) {
  const [query, setQuery] = React.useState('')
  const [list, setList] = React.useState<LibraryExercise[]>([])
  const [creating, setCreating] = React.useState(false)
  const [newName, setNewName] = React.useState('')
  const [newMuscle, setNewMuscle] = React.useState('')
  const [newNotes, setNewNotes] = React.useState('')

  React.useEffect(() => {
    if (!open) {
      setQuery('')
      setCreating(false)
      setNewName('')
      setNewMuscle('')
      setNewNotes('')
      return
    }
    void (async () => {
      try {
        const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
        const json = (await res.json()) as {
          ok?: boolean
          data?: LibraryExercise[]
        }
        if (json.ok && Array.isArray(json.data) && json.data.length > 0) {
          const fromApi = json.data
          const rawLocal = peekExercisesDisk()
          const apiIds = new Set(fromApi.map((x) => x.id))
          const customOnly = rawLocal.filter(
            (l) => !apiIds.has(l.id) && !l.id.startsWith('seed-'),
          )
          setCustomExercisesOnly(customOnly)
          setList([...fromApi, ...customOnly])
          return
        }
      } catch {
        /* usar local */
      }
      setList(loadExercises())
    })()
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        (e.muscleGroup && e.muscleGroup.toLowerCase().includes(q)),
    )
  }, [list, query])

  function createAndAdd(e: React.FormEvent) {
    e.preventDefault()
    const n = newName.trim()
    if (!n) return
    const item: LibraryExercise = {
      id: crypto.randomUUID(),
      name: n,
      muscleGroup: newMuscle || undefined,
      notes: newNotes.trim() || undefined,
    }
    const next = [item, ...list.filter((x) => x.id !== item.id)]
    setList(next)
    persistCustomExercise(item)
    onPick(item)
    onClose()
  }

  return (
    <div
      className={`exercise-drawer-overlay${open ? ' open' : ''}`}
      role="presentation"
      aria-hidden={!open}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose()
      }}
    >
      <div
        className="exercise-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ex-lib-title"
        onClick={(ev) => ev.stopPropagation()}
        style={{ fontFamily: 'var(--font)' }}
      >
        <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2 id="ex-lib-title" className="text-base font-semibold text-[var(--text-title)]">
              Biblioteca de ejercicios
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">Buscá o creá uno nuevo</p>
          </div>
          <button
            type="button"
            className="blox-btn-ghost !h-9 !w-9 !min-w-9 !p-0"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
          <input
            className="blox-input"
            placeholder="Buscar por nombre…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
            {filtered.map((ex) => (
              <button
                key={ex.id}
                type="button"
                className="flex w-full flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-left text-sm transition-colors hover:border-[var(--primary)] hover:bg-[var(--primary-light)]"
                onClick={() => {
                  onPick(ex)
                  onClose()
                }}
              >
                <span className="font-medium text-[var(--text-title)]">{ex.name}</span>
                {ex.muscleGroup ? (
                  <span className="text-xs text-[var(--text-muted)]">{ex.muscleGroup}</span>
                ) : null}
              </button>
            ))}
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No hay resultados. Creá un ejercicio nuevo abajo.
              </p>
            ) : null}
          </div>
          {creating ? (
            <form className="blox-card space-y-3 border-[var(--border)] p-4" onSubmit={createAndAdd}>
              <p className="text-sm font-semibold text-[var(--text-title)]">Nuevo ejercicio</p>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--text-muted)]">Nombre *</label>
                <input
                  className="blox-input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  placeholder="ej. Peso muerto convencional"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--text-muted)]">Grupo muscular</label>
                <select
                  className="blox-select"
                  value={newMuscle}
                  onChange={(e) => setNewMuscle(e.target.value)}
                >
                  <option value="">— Opcional —</option>
                  {MUSCLE_GROUPS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--text-muted)]">
                  Instrucciones / Notas
                </label>
                <textarea
                  className="blox-textarea !min-h-[72px]"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="blox-btn-ghost flex-1" onClick={() => setCreating(false)}>
                  Cancelar
                </button>
                <button type="submit" className="blox-btn-primary flex-1">
                  Crear y agregar
                </button>
              </div>
            </form>
          ) : (
            <button type="button" className="blox-btn-secondary w-full" onClick={() => setCreating(true)}>
              + Crear nuevo ejercicio
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
