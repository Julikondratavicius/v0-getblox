import Link from 'next/link'
import { RESULTADOS_BA2026, type Categoria } from '@/lib/rankings-data'

const MEDALLAS = ['🥇', '🥈', '🥉']

export function DivisionCard({ categoria }: { categoria: Categoria }) {
  const results = RESULTADOS_BA2026[categoria.id]
  const top3 = results.slice(0, 3)
  const hayDatos = top3.length > 0

  return (
    <Link
      href={`/rankings/${categoria.id}`}
      className="group flex flex-col rounded-[18px] border border-border bg-card p-5 transition-all duration-200 hover:border-primary/30 hover:shadow-[0_4px_24px_rgba(0,0,0,0.05)] active:scale-[0.99]"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[17px] font-bold leading-tight text-foreground transition-colors group-hover:text-primary">
            {categoria.label}
          </h3>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{categoria.descripcion}</p>
        </div>
        {categoria.participantes != null && (
          <span className="shrink-0 rounded-full bg-[var(--color-section-alt)] px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {categoria.participantes} atletas
          </span>
        )}
      </div>

      {hayDatos ? (
        <div className="mb-3 flex flex-col gap-1.5">
          {top3.map((r, i) => (
            <div key={r.puesto} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-5 shrink-0 text-center">{MEDALLAS[i]}</span>
              <span className="text-[14px]">{r.bandera}</span>
              <span className="min-w-0 flex-1 truncate font-medium text-foreground">{r.nombre}</span>
              <span className="font-mono text-[12px] font-semibold text-primary">{r.tiempo}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="mb-3 rounded-[10px] border border-dashed border-border bg-[var(--color-section-alt)] px-3 py-4 text-center">
          <p className="text-[12px] text-muted-foreground">Ranking completo en la fuente oficial</p>
        </div>
      )}

      <span className="mt-auto inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
        {hayDatos ? 'Ver ranking completo' : 'Ver categoría'}
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5">
          <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </Link>
  )
}
