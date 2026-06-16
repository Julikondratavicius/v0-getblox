import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, Info } from 'lucide-react'
import {
  CATEGORIAS,
  RESULTADOS_BA2026,
  getCategoria,
  tieneResultados,
  FUENTE_OFICIAL_URL,
  FUENTE_HYRESULT_URL,
  type CategoriaId,
} from '@/lib/rankings-data'
import { Podium } from '@/components/rankings/podium'
import { ResultsTable } from '@/components/rankings/results-table'

export function generateStaticParams() {
  return CATEGORIAS.map((c) => ({ division: c.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ division: string }>
}): Promise<Metadata> {
  const { division } = await params
  const cat = getCategoria(division)
  if (!cat) return {}
  return {
    title: `Ranking ${cat.label} — Hyrox Buenos Aires 2026 | Blox`,
    description: `Resultados de ${cat.label} en Hyrox Buenos Aires 2026: posiciones, atletas y tiempos del debut argentino. ${cat.descripcion}`,
    keywords: [
      `ranking hyrox ${cat.label.toLowerCase()}`,
      'resultados hyrox buenos aires 2026',
      'tiempos hyrox argentina',
      `hyrox ${cat.short.toLowerCase()} buenos aires`,
    ],
    alternates: { canonical: `https://www.getblox.io/rankings/${cat.id}` },
    openGraph: {
      title: `Ranking ${cat.label} — Hyrox Buenos Aires 2026`,
      description: cat.descripcion,
      locale: 'es_AR',
    },
  }
}

function Stat({ valor, label }: { valor: string | number; label: string }) {
  return (
    <div className="rounded-[12px] bg-[var(--color-section-alt)] px-3 py-3 text-center">
      <div className="text-[18px] font-extrabold text-primary">{valor}</div>
      <div className="mt-0.5 text-[11px] uppercase tracking-[0.04em] text-muted-foreground">{label}</div>
    </div>
  )
}

export default async function DivisionRankingPage({
  params,
}: {
  params: Promise<{ division: string }>
}) {
  const { division } = await params
  const cat = getCategoria(division)
  if (!cat) notFound()

  const results = RESULTADOS_BA2026[cat.id as CategoriaId]
  const hayDatos = tieneResultados(cat.id)

  // Stats simples del extracto
  const paises = new Set(results.map((r) => r.pais).filter(Boolean))
  const argentinos = results.filter((r) => r.esArgentino).length
  const masRapido = results[0]?.tiempo ?? '—'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Ranking ${cat.label} — Hyrox Buenos Aires 2026`,
    itemListElement: results.slice(0, 50).map((r) => ({
      '@type': 'ListItem',
      position: r.puesto,
      name: r.nombre,
      ...(r.tiempo !== '—' ? { description: `${r.pais} — ${r.tiempo}` } : {}),
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-[760px] px-4 pb-24 sm:px-6">
        {/* Back */}
        <div className="pt-2 sm:pt-4">
          <Link
            href="/rankings"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Todos los rankings
          </Link>
        </div>

        {/* Header */}
        <header className="pb-6 pt-5">
          <span className="mb-3 inline-block rounded-lg bg-[var(--color-avatar-bg)] px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-primary">
            Hyrox Buenos Aires 2026
          </span>
          <h1 className="mb-2 text-[clamp(26px,5vw,38px)] font-bold leading-tight text-foreground">
            Ranking {cat.label}
          </h1>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            {cat.descripcion}
            {cat.participantes != null && cat.participantes > 0 && ` · ${cat.participantes} atletas inscriptos.`}
          </p>
        </header>

        {hayDatos ? (
          <>
            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Stat valor={masRapido} label="Mejor tiempo" />
              <Stat valor={results.length} label="En el ranking" />
              <Stat valor={paises.size || '—'} label="Países" />
              <Stat valor={argentinos} label="Argentinos" />
            </div>

            {/* Podio visual */}
            <section className="mb-9">
              <h2 className="mb-5 text-[18px] font-bold text-foreground">Podio</h2>
              <Podium entries={results} />
            </section>

            {/* Tabla completa con buscador */}
            <section className="mb-9">
              <h2 className="mb-4 text-[18px] font-bold text-foreground">Clasificación completa</h2>
              <ResultsTable results={results} />
            </section>
          </>
        ) : (
          <section className="mb-9 rounded-[18px] border border-primary/20 bg-[var(--color-avatar-bg)] px-5 py-6">
            <div className="mb-2 flex items-center gap-2">
              <Info className="size-5 text-primary" />
              <h2 className="text-[16px] font-bold text-foreground">Sobre esta categoría</h2>
            </div>
            <p className="text-[14px] leading-relaxed text-foreground/80">
              {cat.nota ??
                `Todavía no cargamos los resultados de ${cat.label}. Mientras tanto, el ranking completo está en el sistema oficial de Hyrox.`}
            </p>
          </section>
        )}

        {/* CTA fuente oficial */}
        <section className="rounded-[18px] border border-border bg-[var(--color-section-alt)] p-5 sm:p-6">
          <h2 className="text-[16px] font-bold text-foreground">Ranking completo y splits oficiales</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            Mostramos un extracto con datos públicos del evento (fuente: Hyresult / Hyrox). El listado
            completo de todos los atletas, con el tiempo de cada estación, está en las fuentes oficiales.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <a
              href={FUENTE_OFICIAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
            >
              results.hyrox.com <ExternalLink className="size-3.5" />
            </a>
            <a
              href={FUENTE_HYRESULT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-[13px] font-medium text-foreground hover:bg-[var(--color-section-alt)]"
            >
              Hyresult (con analytics) <ExternalLink className="size-3.5" />
            </a>
          </div>
        </section>

        {/* Otras categorías */}
        <section className="mt-9">
          <h2 className="mb-4 text-[18px] font-bold text-foreground">Otras categorías</h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIAS.filter((c) => c.id !== cat.id).map((c) => (
              <Link
                key={c.id}
                href={`/rankings/${c.id}`}
                className="rounded-full border border-border bg-card px-3.5 py-2 text-[13px] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Links relacionados */}
        <section className="mt-9 flex flex-col gap-2.5">
          <Link
            href="/blog/resultados-hyrox-buenos-aires-2026"
            className="group flex items-center justify-between rounded-[14px] border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/30 hover:bg-[var(--color-section-alt)]"
          >
            <div>
              <p className="text-[14px] font-semibold text-foreground group-hover:text-primary">
                Análisis completo del evento
              </p>
              <p className="text-[12px] text-muted-foreground">Resultados, contexto y lo que dejó el debut</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-primary">
              <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link
            href="/ciudades/buenos-aires"
            className="group flex items-center justify-between rounded-[14px] border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/30 hover:bg-[var(--color-section-alt)]"
          >
            <div>
              <p className="text-[14px] font-semibold text-foreground group-hover:text-primary">
                Hyrox Buenos Aires 2026
              </p>
              <p className="text-[12px] text-muted-foreground">Guía completa del evento</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-primary">
              <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </section>
      </div>
    </>
  )
}
