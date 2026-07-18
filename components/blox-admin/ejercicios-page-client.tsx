'use client'

import * as React from 'react'
import { IconChevronDown as ChevronDown, IconExternalLink as ExternalLink, IconDotsVertical as MoreVertical, IconPencil as Pencil, IconPlus as Plus, IconSearch as Search, IconTrash as Trash2, IconVideo as Video } from '@tabler/icons-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn, foldText } from '@/lib/utils'
import { NuevoEjercicioDrawer, type ExerciseOut } from '@/components/blox-admin/nuevo-ejercicio-drawer'
import { createBrowserSupabase } from '@/lib/supabase/browser'

// ── Tipos ─────────────────────────────────────────────────────────────────────

type ExerciseRow = {
  id: string
  name: string
  /** Siempre presente: se normaliza al cargar (grupo → disciplina → 'Sin grupo'). */
  muscleGroup: string
  videoUrl?: string
  description?: string
  measurementType: string
  equipment?: string
  discipline?: string
}

/** Lo que devuelve la API: muscle_group puede venir null (HYROX/CrossFit viven en `discipline`). */
type ExerciseApiRow = Omit<ExerciseRow, 'muscleGroup'> & { muscleGroup?: string }

// ── Paleta de colores por grupo muscular ──────────────────────────────────────

const MUSCLE_COLORS: Record<string, { bg: string; text: string }> = {
  Pecho:            { bg: '#fef2f2', text: '#dc2626' },
  Espalda:          { bg: '#eff6ff', text: '#2563eb' },
  Hombros:          { bg: '#f5f3ff', text: '#7c3aed' },
  Deltoides:        { bg: '#f5f3ff', text: '#7c3aed' },
  Bíceps:           { bg: '#f0fdf4', text: '#16a34a' },
  Tríceps:          { bg: '#fef9c3', text: '#a16207' },
  Cuádriceps:       { bg: '#fff7ed', text: '#ea580c' },
  Isquiotibiales:   { bg: '#fdf4ff', text: '#9333ea' },
  Glúteos:          { bg: '#fdf2f8', text: '#db2777' },
  Core:             { bg: '#fefce8', text: '#d97706' },
  Abdominales:      { bg: '#fefce8', text: '#d97706' },
  Gemelos:          { bg: '#f0fdfa', text: '#0d9488' },
  Trapecios:        { bg: '#f0f9ff', text: '#0891b2' },
  Aductores:        { bg: '#fdf4ff', text: '#a21caf' },
  Antebrazos:       { bg: '#f8fafc', text: '#64748b' },
  'Full body':      { bg: '#f0fdf4', text: '#2a6b4a' },
  'Flexores de cadera': { bg: '#fff7ed', text: '#c2410c' },
}
const MUSCLE_DEFAULT = { bg: '#f9fafb', text: '#6b7280' }

function muscleColor(group: string) {
  return MUSCLE_COLORS[group] ?? MUSCLE_DEFAULT
}

// ── Badge de tipo de medición ─────────────────────────────────────────────────

const MEASUREMENT_LABELS: Record<string, string> = {
  reps_weight: 'Reps',
  time:        'Tiempo',
  distance:    'Distancia',
}

// ── Componente principal ──────────────────────────────────────────────────────

export function EjerciciosPageClient() {
  const [rows, setRows] = React.useState<ExerciseRow[]>([])
  const [query, setQuery] = React.useState('')
  const [muscleFilter, setMuscleFilter] = React.useState('')
  const [filterOpen, setFilterOpen] = React.useState(false)
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [editingExercise, setEditingExercise] = React.useState<ExerciseRow | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  // ── Carga ──────────────────────────────────────────────────────────────────

  const load = React.useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
      const data = (await res.json()) as {
        ok?: boolean
        data?: ExerciseApiRow[]
        error?: string
        detail?: string
        hint?: string
      }
      // Normalizamos acá: tras separar disciplina de músculo, los ejercicios de
      // HYROX/CrossFit quedan sin muscle_group y caerían en un grupo vacío.
      setRows(
        data.ok && Array.isArray(data.data)
          ? data.data.map((r) => ({
              ...r,
              muscleGroup: r.muscleGroup?.trim() || r.discipline?.trim() || 'Sin grupo',
            }))
          : [],
      )
      if (!data.ok) {
        const msg = [data.detail, data.hint].filter(Boolean).join(' ')
        setLoadError(msg || data.error || 'Error desconocido')
        toast.error('No se pudieron cargar los ejercicios.')
      }
    } catch {
      setRows([])
      setLoadError('Error de red')
      toast.error('Error de red al cargar ejercicios.')
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void load()
  }, [load])

  // ── Filtros ────────────────────────────────────────────────────────────────

  const muscleGroups = React.useMemo(
    () => [...new Set(rows.map((r) => r.muscleGroup))].sort(),
    [rows],
  )

  const filtered = rows.filter((row) => {
    const matchesQuery = foldText(row.name).includes(foldText(query.trim()))
    const matchesMuscle = !muscleFilter || row.muscleGroup === muscleFilter
    return matchesQuery && matchesMuscle
  })

  // ── Acciones ───────────────────────────────────────────────────────────────

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar «${name}»? Esta acción no se puede deshacer.`)) return
    try {
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        toast.error('Sesión expirada. Volvé a iniciar sesión.')
        return
      }
      const res = await fetch(`/api/blox-admin/exercises/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${session.access_token}` },
      })
      const json = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !json.ok) {
        toast.error(json.error ?? 'No se pudo eliminar el ejercicio.')
        return
      }
      toast.success('Ejercicio eliminado.')
      setRows((prev) => prev.filter((r) => r.id !== id))
    } catch {
      toast.error('Error de red al eliminar.')
    }
  }

  function handleSaved(ex: ExerciseOut) {
    const updated: ExerciseRow = {
      id: ex.id,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      videoUrl: ex.videoUrl,
      description: ex.description,
      measurementType: ex.measurementType,
    }
    setRows((prev) => {
      const exists = prev.some((r) => r.id === ex.id)
      const next = exists
        ? prev.map((r) => r.id === ex.id ? updated : r)
        : [...prev, updated]
      return next.sort((a, b) => a.name.localeCompare(b.name))
    })
    setEditingExercise(null)
  }

  function openEdit(row: ExerciseRow) {
    setEditingExercise(row)
    setDrawerOpen(true)
  }

  function closeDrawer() {
    setDrawerOpen(false)
    setEditingExercise(null)
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="p-6" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>

      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold text-[#0C0E0C]">Ejercicios</h1>
          {!loading && (
            <p className="mt-0.5 text-[13px] text-[#667069]">
              {rows.length} ejercicios en el catálogo
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => { setEditingExercise(null); setDrawerOpen(true) }}
          className="flex items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
        >
          <Plus className="size-4" />
          Nuevo ejercicio
        </button>
      </div>

      {/* Error banner */}
      {loadError && (
        <div
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14px] text-amber-950"
          role="alert"
        >
          <p className="font-medium">No se pudo leer el catálogo</p>
          <p className="mt-1 text-amber-900/90">{loadError}</p>
        </div>
      )}

      {/* Búsqueda + Filtros */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-[400px]">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#667069]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ejercicio…"
            className="h-10 w-full rounded-xl border border-[#E7EAE6] bg-white pl-9 pr-4 text-[14px] text-[#0C0E0C] placeholder:text-[#667069] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>

        {/* Filtro por grupo muscular */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            className={cn(
              'flex h-10 items-center gap-2 rounded-xl border px-4 text-[14px] transition-colors',
              muscleFilter
                ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a] font-semibold'
                : 'border-[#E7EAE6] bg-white text-[#667069]',
            )}
          >
            {muscleFilter || 'Grupo muscular'}
            <ChevronDown className={cn('size-3.5 transition-transform', filterOpen && 'rotate-180')} />
          </button>

          {filterOpen && (
            <div className="absolute left-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-xl border border-[#E7EAE6] bg-white shadow-lg">
              <button
                type="button"
                onClick={() => { setMuscleFilter(''); setFilterOpen(false) }}
                className={cn(
                  'flex w-full items-center px-3 py-2 text-[13px] transition-colors hover:bg-[#FAFBF8]',
                  !muscleFilter ? 'font-semibold text-[#2a6b4a]' : 'text-[#667069]',
                )}
              >
                Todos los grupos
              </button>
              {muscleGroups.map((g) => {
                const { bg, text } = muscleColor(g)
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => { setMuscleFilter(g); setFilterOpen(false) }}
                    className={cn(
                      'flex w-full items-center gap-2 px-3 py-2 text-[13px] transition-colors hover:bg-[#FAFBF8]',
                      muscleFilter === g ? 'font-semibold' : 'text-[#667069]',
                    )}
                    style={muscleFilter === g ? { color: text } : {}}
                  >
                    <span className="size-2 rounded-full" style={{ background: text }} />
                    {g}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {muscleFilter && (
          <button
            type="button"
            onClick={() => setMuscleFilter('')}
            className="text-[13px] text-[#667069] hover:text-[#0C0E0C]"
          >
            Limpiar filtro
          </button>
        )}
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-xl border border-[#E7EAE6]">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[#E7EAE6] bg-[#FAFBF8]">
              <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-wide text-[#667069]">
                Ejercicio
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-wide text-[#667069]">
                Grupo muscular
              </th>
              <th className="px-4 py-3 text-left text-[12px] font-semibold uppercase tracking-wide text-[#667069]">
                Medición
              </th>
              <th className="w-16 px-4 py-3 text-right text-[12px] font-semibold uppercase tracking-wide text-[#667069]">
                Video
              </th>
              <th className="w-14 px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              /* Skeleton */
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-[#E7EAE6] last:border-0">
                  <td className="px-4 py-3">
                    <div className="h-4 w-48 animate-pulse rounded bg-[#f0efe9]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-5 w-24 animate-pulse rounded-full bg-[#f0efe9]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-5 w-16 animate-pulse rounded-full bg-[#f0efe9]" />
                  </td>
                  <td className="px-4 py-3" />
                  <td className="px-4 py-3" />
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-[14px] text-[#667069]">
                    {rows.length === 0
                      ? 'No hay ejercicios en el catálogo todavía.'
                      : 'Ningún ejercicio coincide con la búsqueda.'}
                  </p>
                  {rows.length === 0 && (
                    <button
                      type="button"
                      onClick={() => { setEditingExercise(null); setDrawerOpen(true) }}
                      className="mt-3 flex items-center gap-1.5 mx-auto rounded-xl bg-[var(--admin-btn)] px-4 py-2 text-[13px] font-semibold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
                    >
                      <Plus className="size-3.5" />
                      Agregar el primero
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const { bg, text } = muscleColor(row.muscleGroup)
                return (
                  <tr key={row.id} className="group border-b border-[#E7EAE6] last:border-0 hover:bg-[#FAFBF8]">
                    {/* Nombre + descripción */}
                    <td className="px-4 py-3">
                      <p className="text-[14px] font-medium text-[#0C0E0C]">{row.name}</p>
                      {row.description && (
                        <p className="mt-0.5 line-clamp-1 text-[12px] text-[#667069]">
                          {row.description}
                        </p>
                      )}
                    </td>

                    {/* Grupo muscular */}
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold"
                        style={{ background: bg, color: text }}
                      >
                        {row.muscleGroup}
                      </span>
                    </td>

                    {/* Medición */}
                    <td className="px-4 py-3">
                      <span className="text-[12px] text-[#667069]">
                        {MEASUREMENT_LABELS[row.measurementType] ?? row.measurementType}
                      </span>
                    </td>

                    {/* Video */}
                    <td className="px-4 py-3 text-right">
                      {row.videoUrl ? (
                        <a
                          href={row.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver video de ${row.name}`}
                          className="inline-flex size-7 items-center justify-center rounded-lg bg-[#f0fdf4] text-[#2a6b4a] transition-colors hover:bg-[#dcfce7]"
                        >
                          <Video className="size-3.5" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#d1d0cb]">—</span>
                      )}
                    </td>

                    {/* Acciones */}
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            className={cn(
                              'inline-flex size-8 items-center justify-center rounded-lg text-[#667069] outline-none',
                              'opacity-0 transition-all group-hover:opacity-100',
                              'hover:bg-[#f0efe9] hover:text-[#0C0E0C] focus-visible:opacity-100',
                            )}
                            aria-label={`Acciones: ${row.name}`}
                          >
                            <MoreVertical className="size-4" strokeWidth={2} />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          sideOffset={4}
                          className="min-w-[160px] rounded-xl border border-[#E7EAE6] bg-white p-1 shadow-lg"
                        >
                          {row.videoUrl && (
                            <DropdownMenuItem asChild>
                              <a
                                href={row.videoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-[14px] text-[#0C0E0C] hover:bg-[#FAFBF8]"
                              >
                                <ExternalLink className="size-4 shrink-0" />
                                Ver video
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[14px] text-[#0C0E0C] focus:bg-[#FAFBF8]"
                            onSelect={(e) => {
                              e.preventDefault()
                              openEdit(row)
                            }}
                          >
                            <Pencil className="size-4 shrink-0" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[14px] text-red-600 focus:bg-red-50 focus:text-red-700"
                            onSelect={(e) => {
                              e.preventDefault()
                              void handleDelete(row.id, row.name)
                            }}
                          >
                            <Trash2 className="size-4 shrink-0" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer contador */}
      {!loading && rows.length > 0 && (
        <div className="mt-3 flex items-center justify-between px-1 text-[13px] text-[#667069]">
          <span>
            Mostrando <strong className="text-[#0C0E0C]">{filtered.length}</strong> de{' '}
            <strong className="text-[#0C0E0C]">{rows.length}</strong> ejercicios
          </span>
          {muscleFilter && (
            <span>
              Filtrado por <strong className="text-[#0C0E0C]">{muscleFilter}</strong>
            </span>
          )}
        </div>
      )}

      {/* Drawer */}
      <NuevoEjercicioDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        onSaved={handleSaved}
        editingExercise={editingExercise}
      />
    </div>
  )
}
