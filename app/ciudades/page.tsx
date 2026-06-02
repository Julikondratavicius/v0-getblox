import type { Metadata } from 'next'
import Link from 'next/link'
import { ciudades, getStatusLabel, getStatusColor } from '@/lib/ciudades-data'

export const metadata: Metadata = {
  title: 'Hyrox en LATAM 2026 — Todas las ciudades',
  description:
    'Todos los eventos Hyrox en América Latina 2026: Argentina, Brasil y México. Fechas, venues e inscripciones para Buenos Aires, São Paulo, Ciudad de México y más.',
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
    <>
      {/* Header */}
      <div className="mx-auto max-w-[760px] px-6 pb-8 pt-14">
        <span className="mb-3.5 inline-block text-xs font-semibold uppercase tracking-[0.08em] text-primary">
          Eventos
        </span>
        <h1 className="mb-3.5 text-[clamp(28px,5vw,40px)] font-bold leading-tight text-foreground">
          Hyrox en LATAM 2026
        </h1>
        <p className="max-w-[560px] text-[17px] leading-relaxed text-muted-foreground">
          Todos los eventos de Hyrox en Argentina, Brasil y México. Fechas, venues, inscripciones y
          guías locales para cada ciudad.
        </p>

        {/* Stats */}
        <div className="mt-7 flex gap-7">
          {[
            { num: ciudades.length, label: 'ciudades' },
            { num: proximosCount, label: 'próximos eventos' },
            { num: 3, label: 'países' },
          ].map((s) => (
            <div key={s.label}>
              <div className="text-[22px] font-bold text-foreground">{s.num}</div>
              <div className="text-[13px] text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Lista por país */}
      <div className="mx-auto max-w-[760px] px-6 pb-20">
        {porPais.map(({ pais, bandera }) => {
          const ciudadesPais = ciudades.filter((c) => c.pais === pais)
          return (
            <div key={pais} className="mb-12">
              <div className="mb-4 flex items-center gap-2.5 border-b border-border/40 pb-3">
                <span className="text-xl">{bandera}</span>
                <h2 className="text-lg font-bold text-foreground">{pais}</h2>
                <span className="text-[13px] text-muted-foreground">
                  {ciudadesPais.length} evento{ciudadesPais.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="flex flex-col">
                {ciudadesPais.map((ciudad) => {
                  const sc = getStatusColor(ciudad.status)
                  const sl = getStatusLabel(ciudad.status)
                  return (
                    <Link
                      key={ciudad.slug}
                      href={`/ciudades/${ciudad.slug}`}
                      className="group no-underline"
                    >
                      <div className="flex items-center justify-between gap-4 border-b border-border/20 py-4">
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center gap-2.5">
                            <span className="text-[15px] font-semibold text-foreground group-hover:text-primary">
                              {ciudad.nombre}
                            </span>
                            <span
                              className="rounded px-[7px] py-[2px] text-[11px] font-semibold"
                              style={{ backgroundColor: sc.bg, color: sc.text }}
                            >
                              {sl}
                            </span>
                          </div>
                          <div className="text-[13px] text-muted-foreground">
                            {ciudad.fecha} · {ciudad.venue}
                          </div>
                        </div>
                        <span className="shrink-0 text-[13px] font-medium text-primary">
                          Ver guía →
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
        <div className="rounded-[10px] border border-border/40 bg-[var(--color-section-alt)] px-6 py-5">
          <p className="m-0 text-sm leading-relaxed text-muted-foreground">
            <strong className="text-foreground">¿Buscás resultados?</strong> Los resultados
            oficiales de cada carrera están disponibles en{' '}
            <a
              href="https://results.hyrox.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary"
            >
              results.hyrox.com
            </a>{' '}
            entre 2 y 4 horas después del evento.
          </p>
        </div>
      </div>
    </>
  )
}
