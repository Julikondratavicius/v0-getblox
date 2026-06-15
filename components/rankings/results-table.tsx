'use client'

import * as React from 'react'
import { ChevronDown, ExternalLink } from 'lucide-react'
import {
  FUENTE_OFICIAL_URL,
  type AthleteResult,
} from '@/lib/rankings-data'

function Medalla({ puesto }: { puesto: number }) {
  const medalla = puesto === 1 ? '🥇' : puesto === 2 ? '🥈' : puesto === 3 ? '🥉' : null
  if (medalla) return <span className="text-[16px]">{medalla}</span>
  return <span className="text-[13px] font-bold text-muted-foreground">{puesto}°</span>
}

function Fila({ r }: { r: AthleteResult }) {
  const [open, setOpen] = React.useState(false)
  const tieneSplits = (r.splits?.length ?? 0) > 0

  return (
    <div
      className={`overflow-hidden rounded-[12px] border ${
        r.esArgentino ? 'border-primary/40 bg-[var(--color-avatar-bg)]' : 'border-border bg-card'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors hover:bg-[var(--color-section-alt)]"
      >
        <span className="flex w-7 shrink-0 justify-center"><Medalla puesto={r.puesto} /></span>
        <span className="text-[16px]">{r.bandera}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-foreground">{r.nombre}</span>
          <span className="text-[11px] text-muted-foreground">{r.pais}</span>
        </span>
        {r.esArgentino && (
          <span className="hidden rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary sm:inline">
            ARG
          </span>
        )}
        <span className="font-mono text-[14px] font-bold text-primary">{r.tiempo}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="border-t border-border/60 px-3.5 py-3">
          {tieneSplits ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {r.splits!.map((s) => (
                <div key={s.estacion} className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] text-muted-foreground">{s.estacion}</span>
                  <span className="font-mono text-[12px] font-semibold text-foreground">{s.tiempo}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Los splits por estación de cada atleta están en el sistema oficial de Hyrox.
              </p>
              <a
                href={FUENTE_OFICIAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-primary hover:underline"
              >
                Ver splits oficiales <ExternalLink className="size-3.5" />
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function ResultsTable({ results }: { results: AthleteResult[] }) {
  return (
    <div className="flex flex-col gap-2">
      {results.map((r) => (
        <Fila key={`${r.puesto}-${r.nombre}`} r={r} />
      ))}
      <p className="mt-1 text-center text-[11px] text-muted-foreground/60">
        Tocá un atleta para ver el detalle. Extracto curado con datos públicos — el ranking completo
        está en la fuente oficial.
      </p>
    </div>
  )
}
