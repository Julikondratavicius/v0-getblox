'use client'

import * as React from 'react'
import { Search } from 'lucide-react'
import type { AthleteResult } from '@/lib/rankings-data'

function Medalla({ puesto }: { puesto: number }) {
  const medalla = puesto === 1 ? '🥇' : puesto === 2 ? '🥈' : puesto === 3 ? '🥉' : null
  if (medalla) return <span className="text-[15px]">{medalla}</span>
  return <span className="text-[12px] font-bold text-muted-foreground">{puesto}°</span>
}

export function ResultsTable({ results }: { results: AthleteResult[] }) {
  const [q, setQ] = React.useState('')

  const filtered = React.useMemo(() => {
    const term = q.trim().toLowerCase()
    if (!term) return results
    return results.filter(
      (r) => r.nombre.toLowerCase().includes(term) || r.pais.toLowerCase().includes(term),
    )
  }, [q, results])

  return (
    <div>
      {/* Buscador */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar atleta o país…"
          className="h-11 w-full rounded-[12px] border border-border bg-card pl-10 pr-4 text-[14px] text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-muted-foreground">
          No encontramos atletas que coincidan con “{q}”.
        </p>
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-border">
          {filtered.map((r, i) => (
            <div
              key={`${r.puesto}-${r.nombre}`}
              className={[
                'flex items-center gap-3 px-3.5 py-2.5',
                i !== 0 ? 'border-t border-border/50' : '',
                r.esArgentino ? 'bg-[var(--color-avatar-bg)]' : 'bg-card',
              ].join(' ')}
            >
              <span className="flex w-7 shrink-0 justify-center"><Medalla puesto={r.puesto} /></span>
              {r.bandera && <span className="text-[15px]">{r.bandera}</span>}
              <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">
                {r.nombre}
              </span>
              {r.esArgentino && (
                <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary sm:inline">
                  ARG
                </span>
              )}
              <span className="font-mono text-[13px] font-bold text-primary">{r.tiempo}</span>
            </div>
          ))}
        </div>
      )}

      <p className="mt-2.5 text-center text-[11px] text-muted-foreground/60">
        {q.trim()
          ? `${filtered.length} de ${results.length} mostrados`
          : `Top ${results.length} · Fuente: Hyresult / Hyrox — el ranking completo está en la fuente oficial`}
      </p>
    </div>
  )
}
