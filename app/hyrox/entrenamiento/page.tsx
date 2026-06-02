import type { Metadata } from 'next'
import Link from 'next/link'
import { stations } from '@/lib/hyrox-stations-data'

export const metadata: Metadata = {
  title: 'Las 8 estaciones de Hyrox — Guía técnica de entrenamiento',
  description:
    'Técnica, pesos por división, errores más comunes y cómo entrenar cada una de las 8 estaciones de Hyrox. Guía completa en español.',
  alternates: { canonical: 'https://www.getblox.io/hyrox/entrenamiento' },
}

export default function EntrenamientoIndex() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-12">
      {/* Back */}
      <div className="pt-4">
        <Link
          href="/hyrox"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Hyrox
        </Link>
      </div>

      {/* Header */}
      <div className="pb-10 pt-8">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-primary">
          Entrenamiento
        </p>
        <h1 className="mb-4 max-w-[640px] text-[clamp(28px,5vw,48px)] font-medium leading-[1.15] text-foreground">
          Las 8 estaciones
        </h1>
        <p className="max-w-[520px] text-lg leading-relaxed text-muted-foreground">
          Dominá cada estación antes del día de carrera. Técnica, pesos, errores y cómo entrenarlas.
        </p>
      </div>

      <hr className="mb-10 border-border" />

      {/* Grid de estaciones */}
      <div className="grid grid-cols-2 gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {stations.map((station) => (
          <Link
            key={station.slug}
            href={`/hyrox/entrenamiento/${station.slug}`}
            className="group no-underline"
          >
            <div className="flex h-full flex-col rounded-[20px] border border-border bg-card p-5 text-center transition-all duration-200 hover:border-primary/30 hover:shadow-[0_4px_24px_rgba(0,0,0,0.07)] active:scale-[0.97] sm:p-7">
              {/* Número */}
              <span className="mb-3 block text-[40px] font-bold leading-none text-primary sm:text-[52px]">
                {station.numero}
              </span>
              {/* Nombre */}
              <h2 className="mb-1.5 text-[14px] font-bold uppercase tracking-wide text-foreground group-hover:text-primary transition-colors sm:text-[15px]">
                {station.nombre}
              </h2>
              {/* Distancia */}
              <p className="mb-4 text-[12px] text-muted-foreground sm:text-[13px]">
                {station.distancia}
              </p>
              {/* CTA */}
              <span className="mt-auto text-[12px] font-semibold text-primary sm:text-[13px]">
                Ver guía →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
