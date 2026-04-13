'use client'

import * as React from 'react'
import { Filter, MoreVertical, Pencil, Plus, Trash2, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { NuevoEjercicioDrawer } from '@/components/blox-admin/nuevo-ejercicio-drawer'

type ExerciseRow = {
  id: string
  name: string
  muscleGroup: string
}

export function EjerciciosPageClient() {
  const [rows, setRows] = React.useState<ExerciseRow[]>([])
  const [query, setQuery] = React.useState('')
  const [muscleFilter, setMuscleFilter] = React.useState('')
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const load = React.useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
      const data = (await res.json()) as {
        ok?: boolean
        data?: ExerciseRow[]
        error?: string
        detail?: string
        hint?: string
      }
      setRows(data.ok && Array.isArray(data.data) ? data.data : [])
      if (!data.ok) {
        const msg = [data.detail, data.hint].filter(Boolean).join(' ')
        setLoadError(msg || data.error || 'Error desconocido')
        toast.error('No se pudieron cargar los ejercicios desde Supabase.')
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

  const filtered = rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))

  async function handleDelete(id: string, name: string) {
    if (!confirm(`¿Eliminar «${name}»? Esta acción no se puede deshacer.`)) return
    try {
      const res = await fetch(`/api/blox-admin/exercises/${encodeURIComponent(id)}`, { method: 'DELETE' })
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

  function handleEdit(_row: ExerciseRow) {
    toast.message('Edición de ejercicio', {
      description: 'Disponible próximamente.',
    })
  }

  return (
    <div className="p-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-[24px] font-medium text-[#302f2b]">Ejercicios</h1>
        <button type="button" className="blox-btn-primary !h-10 !rounded-xl !px-6 !text-[15px]">
          <Plus className="size-5" />
          Nuevo ejercicio
        </button>
      </div>

      {loadError ? (
        <div
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-[14px] text-amber-950"
          role="alert"
        >
          <p className="font-medium">No se pudo leer el catálogo</p>
          <p className="mt-1 text-amber-900/90">{loadError}</p>
        </div>
      ) : null}

      <div className="mb-4 flex items-center gap-6">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre"
          className="h-10 w-[416px] max-w-full rounded-xl border border-[#edece7] bg-white px-4 text-base text-[#302f2b] placeholder:text-[#8f8e8b] focus:outline-none focus:ring-0"
        />
        <button
          type="button"
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#edece7] px-3 text-base text-[#8f8e8b]"
        >
          <Filter className="size-5" />
          Filtros
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#edece7]">
        <table className="w-full border-collapse">
          <thead>
            <tr className="h-10 border-b border-[#edece7] bg-white text-left">
              <th className="px-4 text-[15px] font-medium text-[#4a5051]">Ejercicio</th>
              <th className="px-4 text-[15px] font-medium text-[#4a5051]">Grupo muscular</th>
              <th className="w-20 px-4 text-right text-[15px] font-medium text-[#4a5051]">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[#8f8e8b]">
                  Cargando ejercicios…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[#8f8e8b]">
                  <p>
                    {rows.length === 0
                      ? 'No hay ejercicios para mostrar. Si en Table Editor sí ves filas: suele ser RLS (anon sin SELECT) o variables .env de otro proyecto. En SQL Editor podés ejecutar la migración 20260412120100_exercises_disable_rls.sql, o 20260409120000_exercises_rls_anon.sql para permitir SELECT a anon.'
                      : 'Ningún ejercicio coincide con la búsqueda.'}
                  </p>
                  {rows.length === 0 ? (
                    <p className="mx-auto mt-3 max-w-xl text-[13px] text-[#8f8e8b]">
                      También verificá que <code className="text-[#5e5d5c]">NEXT_PUBLIC_SUPABASE_URL</code> y la clave anónima en{' '}
                      <code className="text-[#5e5d5c]">.env.local</code> sean del mismo proyecto donde importaste datos; en Vercel hay que
                      definir esas variables y redeployar.
                    </p>
                  ) : null}
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} className="h-[66px] border-b border-[#edece7] last:border-b-0">
                  <td className="px-4">
                    <p className="truncate text-base font-medium text-[#6e7374]">{row.name}</p>
                  </td>
                  <td className="px-4">
                    <span className="inline-flex rounded-md bg-[#faf9f6] px-2 py-1 text-sm font-medium text-[#5e5d5c]">
                      {row.muscleGroup}
                    </span>
                  </td>
                  <td className="px-4 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            'inline-flex size-9 items-center justify-center rounded-lg text-[#8f8e8b] outline-none',
                            'transition-colors hover:bg-[#fafaf8] hover:text-[#5e5d5c] focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/25',
                          )}
                          aria-label={`Acciones: ${row.name}`}
                        >
                          <MoreVertical className="size-5" strokeWidth={2} aria-hidden />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        sideOffset={6}
                        className="min-w-[160px] rounded-xl border border-[#edece7] bg-white p-1 shadow-lg"
                      >
                        <DropdownMenuItem
                          className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] text-[#302f2b] focus:bg-[#fafaf8]"
                          onSelect={(e) => {
                            e.preventDefault()
                            handleEdit(row)
                          }}
                        >
                          <Pencil className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer gap-2 rounded-lg px-3 py-2.5 text-[15px] text-red-600 focus:bg-red-50 focus:text-red-700"
                          onSelect={(e) => {
                            e.preventDefault()
                            void handleDelete(row.id, row.name)
                          }}
                        >
                          <Trash2 className="size-4 shrink-0" strokeWidth={2} aria-hidden />
                          Eliminar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3 px-3 text-[15px]">
        <span className="text-[#929697]">Mostrando</span>
        <span className="text-[#4a5051]">{filtered.length}</span>
        <span className="text-[#929697]">de</span>
        <span className="text-[#4a5051]">{rows.length}</span>
      </div>
    </div>
  )
}
