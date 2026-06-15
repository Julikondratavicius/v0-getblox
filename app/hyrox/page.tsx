import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Hub HYROX en español — Rankings, Blog, Ciudades y Entrenamiento',
  description:
    'El hub de HYROX en español. Rankings y tiempos, guías de entrenamiento, eventos en LATAM y análisis técnico de las 8 estaciones.',
  keywords: [
    'hyrox buenos aires 2026',
    'resultados hyrox argentina',
    'rankings hyrox',
    'tiempos hyrox argentina',
    'hyrox latam español',
    'hub hyrox español',
    'hyrox entrenamiento español',
    'coaching hyrox argentina',
    'simulador hyrox español',
    'pelayo menendez hyrox',
    'agustina monopoli hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/hyrox' },
}

const secciones = [
  {
    href: '/rankings',
    label: 'Rankings',
    titulo: '¿Dónde quedás vos?',
    descripcion:
      'Ingresá tu tiempo y descubrí tu percentil y tu nivel. Podios de Buenos Aires 2026, tiempos de referencia y una tarjeta para compartir tu resultado.',
    meta: 'Interactivo',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </svg>
    ),
  },
  {
    href: '/ciudades',
    label: 'Ciudades',
    titulo: 'Eventos en LATAM',
    descripcion:
      'Todos los eventos HYROX en Argentina, Brasil y México. Fechas, venues, inscripciones y guías locales para cada ciudad.',
    meta: '10 ciudades',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
      'Artículos sobre HYROX: qué es, cómo prepararte, diferencias con CrossFit y todo lo que necesitás saber antes de tu primera carrera.',
    meta: '17 artículos',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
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
      'Guía técnica completa de cada estación: cómo ejecutarla bien, errores comunes, pesos por división y cómo entrenarla antes de tu carrera.',
    meta: '8 estaciones',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 6.5h11M6.5 12h11M6.5 17.5h11" />
        <circle cx="3" cy="6.5" r="1" fill="currentColor" stroke="none" />
        <circle cx="3" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="3" cy="17.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
] as const

export default function HyroxHub() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 sm:px-8">
      {/* Hero */}
      <div className="pb-12 pt-4 sm:pt-8">
        <span
          className="mb-4 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
          style={{
            color:      'var(--color-primary)',
            background: 'var(--color-avatar-bg)',
            border:     '1px solid rgba(42,107,74,0.20)',
          }}
        >
          HYROX en español
        </span>
        <h1 className="mb-4 max-w-[640px] text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[48px]">
          Todo lo que necesitás saber sobre HYROX
        </h1>
        <p className="max-w-[520px] text-[16px] leading-[1.65] text-muted-foreground sm:text-lg">
          Entrenamiento, eventos en LATAM y guías en español.
        </p>
        <p className="mt-3 text-[11px] text-muted-foreground/50">
          Sitio no oficial — no está afiliado ni asociado con HYROX.
        </p>
      </div>

      <hr className="mb-12 border-border" />

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {secciones.map((s) => (
          <Link key={s.href} href={s.href} className="group no-underline">
            <div className="flex h-full flex-col rounded-[20px] border border-border bg-card p-7 transition-all duration-200 hover:border-[rgba(42,107,74,0.35)] hover:shadow-sm active:scale-[0.98]">
              <div className="mb-5 flex items-center justify-between">
                <div
                  className="flex size-11 items-center justify-center rounded-[14px]"
                  style={{ background: 'var(--color-avatar-bg)', color: 'var(--color-primary)' }}
                >
                  {s.icon}
                </div>
                <span
                  className="rounded-full px-3 py-1 text-[11px] font-medium text-muted-foreground"
                  style={{ background: 'var(--color-section-alt)' }}
                >
                  {s.meta}
                </span>
              </div>

              <p
                className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: 'var(--color-primary)' }}
              >
                {s.label}
              </p>
              <h2 className="mb-2.5 text-[20px] font-semibold leading-snug text-foreground transition-colors group-hover:text-[var(--color-primary)]">
                {s.titulo}
              </h2>
              <p className="mb-6 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                {s.descripcion}
              </p>

              <span
                className="mt-auto inline-flex items-center gap-1.5 text-[13px] font-semibold"
                style={{ color: 'var(--color-primary)' }}
              >
                Ver más
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5">
                  <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
