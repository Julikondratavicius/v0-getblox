'use client'

import * as React from 'react'
import { Filter, MoreVertical, Plus } from 'lucide-react'

type ExerciseRow = {
  id: string
  name: string
  muscleGroup: string
}

export function EjerciciosPageClient() {
  const [rows, setRows] = React.useState<ExerciseRow[]>([])
  const [query, setQuery] = React.useState('')

  React.useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
        const data = (await res.json()) as { ok?: boolean; data?: ExerciseRow[] }
        setRows(data.ok && Array.isArray(data.data) ? data.data : [])
      } catch {
        setRows([])
      }
    }
    void load()
  }, [])

  const filtered = rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <div className="p-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-[24px] font-medium text-[#302f2b]">Ejercicios</h1>
        <button type="button" className="blox-btn-primary !h-10 !rounded-xl !px-6 !text-[15px]">
          <Plus className="size-5" />
          Nuevo ejercicio
        </button>
      </div>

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
              <th className="px-2 text-[15px] font-medium text-[#4a5051]">Ejercicio</th>
              <th className="px-2 text-[15px] font-medium text-[#4a5051]">Grupo Muscular</th>
              <th className="w-24 px-2 text-right text-[15px] font-medium text-[#4a5051]">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.id} className="h-[66px] border-b border-[#edece7] last:border-b-0">
                <td className="px-2">
                  <div className="flex items-center gap-2">
                    <div className="size-10 rounded-lg bg-[#f0f0ee]" />
                    <p className="truncate text-base font-medium text-[#6e7374]">{row.name}</p>
                  </div>
                </td>
                <td className="px-2">
                  <span className="inline-flex rounded-md bg-[#faf9f6] px-2 py-1 text-sm font-medium text-[#5e5d5c]">
                    {row.muscleGroup}
                  </span>
                </td>
                <td className="px-2 text-right">
                  <button type="button" className="text-[#8f8e8b]">
                    <MoreVertical className="ml-auto size-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3 px-3 text-[15px]">
        <span className="text-[#929697]">Mostrando</span>
        <span className="text-[#4a5051]">25</span>
        <span className="text-[#929697]">de</span>
        <span className="text-[#4a5051]">250</span>
        <span className="text-[#8f8e8b]">‹</span>
        <span className="text-[#8f8e8b]">›</span>
      </div>
    </div>
  )
}
