import type { Metadata } from 'next'
import { RankingsClient } from '@/components/rankings/rankings-client'
import { DIVISIONS, PODIOS_BA2026, getDivision, type Division } from '@/lib/rankings-data'

export const metadata: Metadata = {
  title: 'Rankings Hyrox — ¿Dónde quedás vos? Tiempos y percentiles | Blox',
  description:
    'Descubrí tu percentil en Hyrox según tu tiempo y división. Podios de Buenos Aires 2026, tiempos de referencia por nivel y una herramienta interactiva para saber dónde quedás. En español.',
  keywords: [
    'rankings hyrox',
    'tiempos hyrox argentina',
    'percentil hyrox',
    'ranking hyrox buenos aires 2026',
    'donde quedo en hyrox',
    'tiempos hyrox por nivel',
    'hyrox argentina resultados',
    'pelayo menendez hyrox',
    'agustina monopoli hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/rankings' },
  openGraph: {
    title: 'Rankings Hyrox — ¿Dónde quedás vos? | Blox',
    description:
      'Ingresá tu tiempo y descubrí tu percentil, tu nivel y cómo te comparás con el podio de Hyrox Buenos Aires 2026.',
    locale: 'es_AR',
    type: 'website',
  },
}

function buildJsonLd() {
  // ItemList con los podios Pro de BA 2026
  const items = (['pro-h', 'pro-m'] as Division[]).flatMap((div) =>
    PODIOS_BA2026[div].slice(0, 3).map((e) => ({
      '@type': 'ListItem',
      position: e.puesto,
      name: `${e.nombre} — ${getDivision(div)?.label}`,
      ...(e.tiempo !== '—' && e.tiempo.startsWith('~') === false ? { description: `Tiempo: ${e.tiempo}` } : {}),
    })),
  )
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Rankings Hyrox Buenos Aires 2026',
    description: 'Podios y tiempos de referencia de Hyrox en español.',
    itemListElement: items,
  }
}

export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; div?: string }>
}) {
  const sp = await searchParams
  const initialTime = typeof sp.t === 'string' ? sp.t : ''
  const initialDivision: Division =
    typeof sp.div === 'string' && DIVISIONS.some((d) => d.id === sp.div)
      ? (sp.div as Division)
      : 'open-h'

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }}
      />

      <div className="mx-auto max-w-[760px] px-4 pb-24 sm:px-6">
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
            Rankings Hyrox
          </span>
          <h1 className="mb-4 max-w-[600px] text-[clamp(30px,6vw,48px)] font-bold leading-[1.1] tracking-[-0.02em] text-foreground">
            ¿Qué tan rápido sos en Hyrox?
          </h1>
          <p className="max-w-[520px] text-[16px] leading-[1.65] text-muted-foreground sm:text-lg">
            Ingresá tu tiempo y descubrí tu percentil, tu nivel y cómo te comparás con los mejores
            del debut argentino. Compartí tu resultado en un toque.
          </p>
          <div className="mt-5 flex flex-wrap gap-4">
            <Stat valor="3.500" label="finishers en BA 2026" />
            <Stat valor="4" label="divisiones" />
            <Stat valor="57:01" label="mejor tiempo (Pro H)" />
          </div>
        </div>

        <hr className="mb-8 border-border" />

        <RankingsClient initialDivision={initialDivision} initialTime={initialTime} />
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
