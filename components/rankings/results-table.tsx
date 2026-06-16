'use client'

import * as React from 'react'
import type { AthleteResult } from '@/lib/rankings-data'

const PAGE_SIZE = 25

function Medalla({ puesto }: { puesto: number }) {
  const medalla = puesto === 1 ? '🥇' : puesto === 2 ? '🥈' : puesto === 3 ? '🥉' : null
  if (medalla) return <span className="text-[15px]">{medalla}</span>
  return <span className="text-[12px] font-bold text-muted-foreground">{puesto}°</span>
}

export function ResultsTable({ results }: { results: AthleteResult[] }) {
  const [page, setPage] = React.useState(0)

  const totalPages = Math.ceil(results.length / PAGE_SIZE)
  const slice = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  return (
    <div>
      <div className="overflow-hidden rounded-[14px] border border-border">
        {slice.map((r, i) => (
          <div
            key={`${r.puesto}-${r.nombre}`}
            className={[
              'flex items-center gap-3 px-3.5 py-2.5 bg-card',
              i !== 0 ? 'border-t border-border/50' : '',
            ].join(' ')}
          >
            <span className="flex w-7 shrink-0 justify-center"><Medalla puesto={r.puesto} /></span>
            {r.bandera && <span className="text-[15px]">{r.bandera}</span>}
            <span className="min-w-0 flex-1 text-[14px] font-medium leading-snug text-foreground [overflow-wrap:anywhere] line-clamp-2">
              {r.nombre}
            </span>
            <span className="font-mono text-[13px] font-bold text-primary">{r.tiempo}</span>
          </div>
        ))}
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="rounded-lg border border-border bg-card px-4 py-2 text-[13px] font-medium text-foreground disabled:opacity-40 hover:bg-[var(--color-section-alt)] disabled:cursor-not-allowed"
          >
            ← Anterior
          </button>
          <span className="text-[12px] text-muted-foreground">
            {page + 1} / {totalPages} · {results.length} atletas
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page === totalPages - 1}
            className="rounded-lg border border-border bg-card px-4 py-2 text-[13px] font-medium text-foreground disabled:opacity-40 hover:bg-[var(--color-section-alt)] disabled:cursor-not-allowed"
          >
            Siguiente →
          </button>
        </div>
      )}

      <p className="mt-2.5 text-center text-[11px] text-muted-foreground/60">
        Top {results.length} · Fuente: Hyresult / Hyrox — el ranking completo está en la fuente oficial
      </p>
    </div>
  )
}
