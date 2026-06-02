import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Hyrox en español — Blog, Ciudades y Entrenamiento',
  description:
    'El hub de Hyrox en español. Guías de entrenamiento, eventos en LATAM y análisis técnico de las 8 estaciones. Todo en español, sin barreras de idioma.',
  alternates: { canonical: 'https://www.getblox.io/hyrox' },
}

const secciones = [
  {
    href: '/ciudades',
    label: 'Ciudades',
    titulo: 'Eventos en LATAM',
    descripcion:
      'Todos los eventos Hyrox en Argentina, Brasil y México. Fechas, venues, inscripciones y guías locales para cada ciudad.',
    meta: '10 ciudades',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
        <circle cx="12" cy="9" r="2.5" />
      </svg>
    ),
  },
  {
    href: '/blog',
    label: 'Blog',
    titulo: 'Guías en español',
    descripcion:
      'Artículos sobre Hyrox: qué es, cómo prepararte, diferencias con CrossFit y todo lo que necesitás saber antes de tu primera carrera.',
    meta: '5 artículos',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <line x1="10" y1="9" x2="8" y2="9" />
      </svg>
    ),
  },
  {
    href: '/hyrox/entrenamiento',
    label: 'Entrenamiento',
    titulo: 'Las 8 estaciones',
    descripcion:
      'Guía técnica completa de cada estación: cómo ejecutarla bien, errores más comunes, pesos por división y cómo entrenarla antes de tu carrera.',
    meta: '8 estaciones',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 6.5h11M6.5 12h11M6.5 17.5h11" />
        <circle cx="3" cy="6.5" r="1" fill="currentColor" stroke="none" />
        <circle cx="3" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="3" cy="17.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
]

export default function HyroxHub() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-12">
      {/* Header */}
      <div className="pb-12 pt-4">
        <Link
          href="/"
          className="mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Volver al inicio
        </Link>

        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-primary">
          Hyrox en español
        </p>
        <h1 className="mb-4 max-w-[640px] text-[clamp(32px,5vw,52px)] font-medium leading-[1.1] text-foreground">
          Todo lo que necesitás saber sobre Hyrox
        </h1>
        <p className="max-w-[520px] text-lg leading-relaxed text-muted-foreground">
          Entrenamiento, eventos en LATAM y guías en español.
        </p>
        <p className="mt-3 text-[12px] text-muted-foreground/50">
          Sitio no oficial. No está afiliado ni asociado con HYROX.
        </p>
      </div>

      <hr className="mb-12 border-border" />

      {/* Secciones */}
      <div className="grid grid-cols-1 gap-5 pb-24 sm:grid-cols-2 lg:grid-cols-3">
        {secciones.map((s) => (
          <Link key={s.href} href={s.href} className="group no-underline">
            <div className="flex h-full flex-col rounded-[20px] border border-border bg-card p-7 transition-all duration-200 hover:border-primary/30 hover:shadow-[0_4px_32px_rgba(0,0,0,0.07)] active:scale-[0.98]">
              {/* Icon + label */}
              <div className="mb-5 flex items-center justify-between">
                <div className="flex size-12 items-center justify-center rounded-[14px] bg-[var(--color-avatar-bg)] text-primary">
                  {s.icon}
                </div>
                <span className="rounded-full bg-[var(--color-section-alt)] px-3 py-1 text-[12px] font-medium text-muted-foreground">
                  {s.meta}
                </span>
              </div>

              {/* Content */}
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-primary">
                {s.label}
              </p>
              <h2 className="mb-2.5 text-[22px] font-bold leading-snug text-foreground group-hover:text-primary transition-colors">
                {s.titulo}
              </h2>
              <p className="mb-6 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                {s.descripcion}
              </p>

              <span className="mt-auto inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary">
                Ver más
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5">
                  <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
