import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { stations, getStationBySlug } from '@/lib/hyrox-stations-data'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

export function generateStaticParams() {
  return stations.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const station = getStationBySlug(slug)
  if (!station) return {}
  return {
    title: `${station.nombre} — Guía técnica Hyrox`,
    description: `Cómo ejecutar bien el ${station.nombre} en Hyrox. Técnica correcta, pesos por división, error más común y cómo entrenarlo antes de la carrera.`,
    alternates: { canonical: `https://www.getblox.io/hyrox/entrenamiento/${slug}` },
  }
}

export default async function StationPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const station = getStationBySlug(slug)
  if (!station) notFound()

  // Estación anterior y siguiente para navegación
  const idx = stations.findIndex((s) => s.slug === slug)
  const prev = idx > 0 ? stations[idx - 1] : null
  const next = idx < stations.length - 1 ? stations[idx + 1] : null

  return (
    <>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        {/* Back */}
        <div className="pt-4">
          <Link
            href="/hyrox/entrenamiento"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Las 8 estaciones
          </Link>
        </div>

        {/* Header */}
        <header className="pb-8 pt-8">
          <div className="mb-4 flex items-center gap-3 sm:gap-4">
            <span className="text-[48px] font-bold leading-none text-primary sm:text-[64px]">
              {station.numero}
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Estación {station.numero} de 8
              </p>
              <h1 className="text-[clamp(22px,4vw,44px)] font-bold leading-tight text-foreground">
                {station.nombre}
              </h1>
            </div>
          </div>
          <p className="mb-8 max-w-[600px] text-base leading-relaxed text-muted-foreground sm:text-lg">
            {station.descripcion}
          </p>

          {/* Pesos por división */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {station.pesos.map((p) => (
              <div
                key={p.division}
                className="rounded-[14px] border border-border bg-card px-4 py-3"
              >
                <p className="mb-1 text-[11px] uppercase tracking-[0.05em] text-muted-foreground">
                  {p.division}
                </p>
                <p className="text-[15px] font-bold text-foreground">{p.valor}</p>
              </div>
            ))}
          </div>
        </header>

        <hr className="mb-10 border-border" />

        {/* Contenido */}
        <div className="grid grid-cols-1 gap-8 pb-20 lg:grid-cols-2">
          {/* Técnica */}
          <section className="rounded-[20px] border border-border bg-card p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--color-avatar-bg)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <polyline points="9 11 12 14 22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
              </div>
              <h2 className="text-[18px] font-bold text-foreground">Técnica correcta</h2>
            </div>
            <ul className="flex flex-col gap-3">
              {station.tecnica.map((punto, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-muted-foreground">
                  <span className="mt-0.5 shrink-0 size-5 flex items-center justify-center rounded-full bg-[var(--color-avatar-bg)] text-[11px] font-bold text-primary">
                    {i + 1}
                  </span>
                  {punto}
                </li>
              ))}
            </ul>
          </section>

          {/* Error más común */}
          <section className="rounded-[20px] border border-border bg-card p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-[10px] bg-[#fef2f2] dark:bg-[#2a1515]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#dc2626]">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h2 className="text-[18px] font-bold text-foreground">Error más común</h2>
            </div>
            <p className="text-[14px] leading-relaxed text-muted-foreground">{station.errorComun}</p>

            <div className="mt-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--color-avatar-bg)]">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </div>
                <h3 className="text-[16px] font-bold text-foreground">Tip de carrera</h3>
              </div>
              <p className="text-[14px] leading-relaxed text-muted-foreground">{station.tipCarrera}</p>
            </div>
          </section>

          {/* Cómo entrenarlo */}
          <section className="rounded-[20px] border border-border bg-card p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--color-avatar-bg)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </div>
              <h2 className="text-[18px] font-bold text-foreground">Cómo entrenarlo</h2>
            </div>
            <ul className="flex flex-col gap-3">
              {station.comoEntrenar.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[14px] leading-relaxed text-muted-foreground">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="mt-0.5 shrink-0 text-primary">
                    <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  {tip}
                </li>
              ))}
            </ul>
          </section>

          {/* Músculos */}
          <section className="rounded-[20px] border border-border bg-card p-5 sm:p-7">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--color-avatar-bg)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                  <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                  <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                  <line x1="6" y1="1" x2="6" y2="4" />
                  <line x1="10" y1="1" x2="10" y2="4" />
                  <line x1="14" y1="1" x2="14" y2="4" />
                </svg>
              </div>
              <h2 className="text-[18px] font-bold text-foreground">Músculos involucrados</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {station.musculos.map((m) => (
                <span
                  key={m}
                  className="rounded-full bg-[var(--color-avatar-bg)] px-3 py-1.5 text-[13px] font-medium text-primary"
                >
                  {m}
                </span>
              ))}
            </div>
          </section>
        </div>

        {/* Navegación entre estaciones */}
        <div className="mb-20 flex items-center justify-between gap-4 border-t border-border pt-8">
          {prev ? (
            <Link
              href={`/hyrox/entrenamiento/${prev.slug}`}
              className="group flex min-h-[44px] items-center gap-2 text-[14px] font-medium text-muted-foreground hover:text-foreground"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 transition-transform group-hover:-translate-x-0.5">
                <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>
                <span className="block text-[11px] uppercase tracking-wider text-muted-foreground/60">Anterior</span>
                {prev.nombre}
              </span>
            </Link>
          ) : <div />}

          {next ? (
            <Link
              href={`/hyrox/entrenamiento/${next.slug}`}
              className="group flex min-h-[44px] items-center gap-2 text-right text-[14px] font-medium text-muted-foreground hover:text-foreground"
            >
              <span>
                <span className="block text-[11px] uppercase tracking-wider text-muted-foreground/60">Siguiente</span>
                {next.nombre}
              </span>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 transition-transform group-hover:translate-x-0.5">
                <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </Link>
          ) : <div />}
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-[#c6e8d6] bg-[#f0faf5] px-6 py-12 dark:border-[rgba(42,107,74,0.25)] dark:bg-[#141814]">
        <div className="mx-auto max-w-[540px] text-center">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-primary">
            ¿Sos entrenador de Hyrox?
          </p>
          <h2 className="mb-3 text-[26px] font-bold text-foreground">
            Gestioná tus atletas con Blox
          </h2>
          <p className="mb-7 text-[15px] leading-relaxed text-muted-foreground">
            Rutinas, seguimiento de progresión y cobros en un solo lugar. Hecho para entrenadores de LATAM.
          </p>
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block rounded-lg bg-primary px-7 py-3.5 text-[15px] font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
          >
            Agendar una charla →
          </a>
        </div>
      </div>
    </>
  )
}
