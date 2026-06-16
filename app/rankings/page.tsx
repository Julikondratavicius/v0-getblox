import type { Metadata } from 'next'
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import {
  CATEGORIAS,
  RESULTADOS_BA2026,
  RECORDS_ARG,
  getCategoria,
  FUENTE_OFICIAL_URL,
  type CategoriaGrupo,
} from '@/lib/rankings-data'
import { DivisionCard } from '@/components/rankings/division-card'

export const metadata: Metadata = {
  title: 'Rankings Hyrox Buenos Aires 2026 — Resultados por división | Blox',
  description:
    'Resultados de Hyrox Buenos Aires 2026 por división: Pro, Open, Doubles y Relay. Ganadores, tiempos y posiciones del debut argentino. En español.',
  keywords: [
    'rankings hyrox',
    'resultados hyrox buenos aires 2026',
    'hyrox argentina ganadores',
    'tiempos hyrox argentina',
    'ranking hyrox pro hombres',
    'ranking hyrox open',
    'pelayo menendez hyrox',
    'agustina monopoli hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/rankings' },
  openGraph: {
    title: 'Rankings Hyrox Buenos Aires 2026 — Resultados por división | Blox',
    description:
      'Resultados de Hyrox Buenos Aires 2026 por división. Ganadores, tiempos y posiciones del debut argentino.',
    locale: 'es_AR',
    type: 'website',
  },
}

const GRUPOS: { id: CategoriaGrupo; label: string }[] = [
  { id: 'pro', label: 'Pro' },
  { id: 'open', label: 'Open' },
  { id: 'doubles', label: 'Doubles' },
  { id: 'pro-doubles', label: 'Pro Doubles' },
  { id: 'relay', label: 'Relay' },
  { id: 'adaptive', label: 'Adaptive' },
]

function buildJsonLd() {
  const items = (['pro-h', 'pro-m'] as const).flatMap((div) =>
    RESULTADOS_BA2026[div].slice(0, 3).map((e) => ({
      '@type': 'ListItem',
      position: e.puesto,
      name: `${e.nombre} — ${getCategoria(div)?.label}`,
      ...(e.tiempo !== '—' ? { description: `Tiempo: ${e.tiempo}` } : {}),
    })),
  )
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Rankings Hyrox Buenos Aires 2026',
    description: 'Resultados por división del debut de Hyrox en Argentina.',
    itemListElement: items,
  }
}

export default function RankingsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />

      <div className="mx-auto max-w-[960px] px-4 pb-24 sm:px-6">
        {/* Hero */}
        <div className="pb-8 pt-2 sm:pt-4">
          <span
            className="mb-4 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
            style={{
              color: 'var(--color-primary)',
              background: 'var(--color-avatar-bg)',
              border: '1px solid rgba(42,107,74,0.20)',
            }}
          >
            Rankings · Buenos Aires 2026
          </span>
          <h1 className="mb-4 max-w-[620px] text-[clamp(30px,6vw,48px)] font-bold leading-[1.1] tracking-[-0.02em] text-foreground">
            Resultados de Hyrox Buenos Aires 2026
          </h1>
          <p className="max-w-[560px] text-[16px] leading-[1.65] text-muted-foreground sm:text-lg">
            Ganadores, tiempos y posiciones del debut argentino, división por división. Elegí tu
            categoría y mirá el ranking completo.
          </p>
          <div className="mt-5 flex flex-wrap gap-5">
            <Stat valor="3.500" label="finishers" />
            <Stat valor={`${CATEGORIAS.length}`} label="categorías" />
            <Stat valor="57:01" label="mejor tiempo (Pro H)" />
          </div>
        </div>

        <hr className="mb-8 border-border" />

        {/* Cards por grupo */}
        {GRUPOS.map((g) => {
          const cats = CATEGORIAS.filter((c) => c.grupo === g.id)
          if (cats.length === 0) return null
          return (
            <section key={g.id} className="mb-9">
              <h2 className="mb-4 text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                {g.label}
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {cats.map((c) => (
                  <DivisionCard key={c.id} categoria={c} />
                ))}
              </div>
            </section>
          )
        })}

        {/* Récords argentinos */}
        <section className="mb-9">
          <h2 className="mb-1 text-[22px] font-bold text-foreground">Lo que dejó Argentina</h2>
          <p className="mb-4 text-[14px] text-muted-foreground">
            Los mejores resultados locales del primer Hyrox en el país.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {RECORDS_ARG.map((r) => (
              <div key={r.nombre} className="rounded-[16px] border border-primary/25 bg-[var(--color-avatar-bg)] p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[12px] font-bold uppercase tracking-wide text-primary">
                    {getCategoria(r.division)?.label}
                  </span>
                  <span className="text-[18px]">🇦🇷</span>
                </div>
                <p className="text-[18px] font-bold text-foreground">{r.nombre}</p>
                <p className="my-1 font-mono text-[24px] font-extrabold text-primary">{r.tiempo}</p>
                <p className="text-[13px] leading-relaxed text-muted-foreground">{r.detalle}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fuente oficial */}
        <section className="rounded-[18px] border border-border bg-[var(--color-section-alt)] p-5 text-center sm:p-6">
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            Mostramos un extracto curado con datos públicos del evento. El ranking completo de todos
            los atletas, con splits por estación, está en el sistema oficial de Hyrox.
          </p>
          <a
            href={FUENTE_OFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
          >
            Ver resultados oficiales completos <ExternalLink className="size-3.5" />
          </a>
        </section>
      </div>
    </>
  )
}

function Stat({ valor, label }: { valor: string; label: string }) {
  return (
    <div>
      <p className="font-mono text-[22px] font-extrabold leading-none text-primary">{valor}</p>
      <p className="mt-1 text-[12px] text-muted-foreground">{label}</p>
    </div>
  )
}
