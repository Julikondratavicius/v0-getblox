'use client'

import { useEffect, useMemo, useState } from 'react'
import { IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight } from '@tabler/icons-react'
export const PAGE_SIZE = 25

/**
 * Paginación client-side sobre un set ya filtrado.
 * `resetKey` debe cambiar cuando cambian búsqueda/filtros para volver a la pág. 1.
 */
export function usePaginated<T>(items: T[], resetKey: string, pageSize = PAGE_SIZE) {
  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))

  // Volver a la primera página cuando cambia el filtro/búsqueda.
  useEffect(() => { setPage(1) }, [resetKey])
  // Reencuadrar si la página quedó fuera de rango (ej. tras borrar jugadores).
  useEffect(() => { if (page > pageCount) setPage(pageCount) }, [page, pageCount])

  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  )

  return { page, setPage, pageCount, pageItems, pageSize, total: items.length }
}

/** Footer "Mostrando X–Y de N" con flechas ‹ ›. Se oculta si no hay resultados. */
export function ListPagination({
  page,
  pageCount,
  total,
  pageSize = PAGE_SIZE,
  noun = 'resultados',
  onPageChange,
}: {
  page: number
  pageCount: number
  total: number
  pageSize?: number
  noun?: string
  onPageChange: (page: number) => void
}) {
  if (total === 0) return null
  const start = (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <p className="text-[13px] text-[#525252]">
        Mostrando <span className="font-semibold text-[#0A0A0A]">{start}–{end}</span> de {total} {noun}
      </p>
      {pageCount > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Página anterior"
            className="flex size-9 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:bg-[#F5F5F5] disabled:opacity-40 disabled:hover:bg-white"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[62px] text-center text-[13px] font-semibold tabular-nums text-[#0A0A0A]">
            {page} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Página siguiente"
            className="flex size-9 items-center justify-center rounded-lg border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:bg-[#F5F5F5] disabled:opacity-40 disabled:hover:bg-white"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
