import type { Metadata } from 'next'
import Link from 'next/link'
import { ciudades, getStatusLabel, getStatusColor } from '@/lib/ciudades-data'

export const metadata: Metadata = {
  title: 'Hyrox en LATAM 2026 — Todas las ciudades',
  description:
    'Todos los eventos Hyrox en América Latina 2026: Argentina, Brasil y México. Fechas, venues e inscripciones para Buenos Aires, São Paulo, Ciudad de México y más.',
  keywords: [
    'hyrox latam 2026',
    'hyrox argentina',
    'hyrox buenos aires 2026',
    'hyrox méxico',
    'hyrox brasil',
    'eventos hyrox latinoamérica',
    'calendario hyrox latam',
  ],
  alternates: { canonical: 'https://www.getblox.io/ciudades' },
  openGraph: {
    title: 'Hyrox en LATAM 2026 — Todas las ciudades | Blox',
    description:
      'Encontrá tu evento Hyrox más cercano en LATAM. Argentina, Brasil, México — fechas, venues e inscripciones.',
    locale: 'es_AR',
  },
}

const porPais = [
  { pais: 'Argentina', bandera: '\u{1F1E6}\u{1F1F7}' },
  { pais: 'Brasil', bandera: '\u{1F1E7}\u{1F1F7}' },
  { pais: 'México', bandera: '\u{1F1F2}\u{1F1FD}' },
]

export default function CiudadesIndex() {
  const proximosCount = ciudades.filter(
    (c) => c.status === 'on-sale' || c.status === 'upcoming'
  ).length

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-12">
      {/* Header */}
      <div className="pb-10 pt-4">
        <Link
          href="/"
          className="mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
            <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Volver al inicio
        </Link>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-primary">
          Eventos
        </p>
        <h1 className="mb-4 max-w-[640px] text-[clamp(28px,5vw,48px)] font-medium leading-[1.15] text-foreground">
          Hyrox en LATAM 2026
        </h1>
        <p className="max-w-[560px] text-lg leading-relaxed text-muted-foreground">
          Todos los eventos de Hyrox en Argentina, Brasil y México. Fechas, venues, inscripciones y
          guías locales para cada ciudad.
        </p>

        {/* Stats */}
        <div className="mt-8 flex gap-10">
          {[
            { num: ciudades.length, label: 'ciudades' },
            { num: proximosCount, label: 'próximos' },
            { num: 3, label: 'países' },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-[28px] font-bold text-foreground">{s.num}</div>
              <div className="text-[13px] text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Divider */}
      <hr className="mb-10 border-border" />

      {/* Cities by country */}
      <div className="pb-20">
        {porPais.map(({ pais, bandera }) => {
          const ciudadesPais = ciudades.filter((c) => c.pais === pais)
          return (
            <div key={pais} className="mb-14">
              <div className="mb-5 flex items-center gap-2.5">
                <span className="text-2xl">{bandera}</span>
                <h2 className="text-xl font-bold text-foreground">{pais}</h2>
                <span className="rounded-full bg-[var(--color-section-alt)] px-2.5 py-0.5 text-[12px] font-medium text-muted-foreground">
                  {ciudadesPais.length} evento{ciudadesPais.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ciudadesPais.map((ciudad) => {
                  const sc = getStatusColor(ciudad.status)
                  const sl = getStatusLabel(ciudad.status)
                  return (
                    <Link
                      key={ciudad.slug}
                      href={`/ciudades/${ciudad.slug}`}
                      className="group no-underline"
                    >
                      <div className="flex h-full flex-col rounded-[20px] border border-border bg-card p-6 transition-all duration-200 hover:shadow-[0_4px_24px_rgba(0,0,0,0.06)] hover:border-primary/20 active:scale-[0.98]">
                        <div className="mb-3 flex items-center justify-between">
                          <span
                            className="rounded-full px-3 py-1 text-[11px] font-semibold"
                            style={{ backgroundColor: sc.bg, color: sc.text }}
                          >
                            {sl}
                          </span>
                          <span className="text-[12px] text-muted-foreground">
                            {ciudad.temperatura.split('(')[0].trim()}
                          </span>
                        </div>
                        <h3 className="mb-1 text-[18px] font-bold text-foreground group-hover:text-primary transition-colors">
                          {ciudad.nombre}
                        </h3>
                        <p className="mb-1 text-[14px] text-muted-foreground">{ciudad.fecha}</p>
                        <p className="mb-4 text-[13px] text-muted-foreground/70">{ciudad.venue}</p>
                        <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary">
                          Ver guía completa
                          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5">
                            <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Nota resultados */}
        <div className="mt-4 rounded-[16px] border border-border bg-card px-6 py-5">
          <p className="m-0 text-sm leading-relaxed text-muted-foreground">
            <strong className="text-foreground">¿Buscás resultados?</strong> Los resultados
            oficiales de cada carrera están disponibles en{' '}
            <a
              href="https://results.hyrox.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary hover:underline"
            >
              results.hyrox.com
            </a>{' '}
            entre 2 y 4 horas después del evento.
          </p>
        </div>
      </div>
    </div>
  )
}
