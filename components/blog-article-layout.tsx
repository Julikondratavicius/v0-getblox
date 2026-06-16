import Link from 'next/link'

type BlogArticleMeta = {
  title: string
  description: string
  tag?: string
  date: string
  dateLabel: string
  readTime?: string
  /** Slug de /ciudades/[slug] a linkear dentro del artículo */
  ciudadRelacionada?: string
  ciudadNombre?: string
}

export function BlogArticleLayout({
  meta,
  children,
}: {
  meta: BlogArticleMeta
  children: React.ReactNode
}) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: meta.title,
    description: meta.description,
    datePublished: meta.date,
    author: { '@type': 'Organization', name: 'Blox' },
    publisher: {
      '@type': 'Organization',
      name: 'Blox',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.getblox.io/logo-blox.svg',
      },
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
        {/* Back */}
        <div className="pt-4">
          <Link
            href="/blog"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Blog
          </Link>
        </div>

        {/* Article content — columna de lectura centrada dentro del contenedor 1200px */}
        <div className="mx-auto max-w-[720px]">
          {/* Article header */}
          <header className="pb-8 pt-8">
            {meta.tag && (
              <span className="mb-4 inline-block rounded-full bg-[var(--color-avatar-bg)] px-3 py-1 text-[11px] font-semibold text-primary">
                {meta.tag}
              </span>
            )}
            <h1 className="mb-4 text-[clamp(28px,5vw,40px)] font-bold leading-tight text-foreground">
              {meta.title}
            </h1>
            <p className="mb-6 text-lg leading-relaxed text-muted-foreground">{meta.description}</p>
            <div className="flex items-center gap-4 text-[13px] text-muted-foreground">
              <span>Blox · {meta.readTime || '5 min de lectura'}</span>
              <span>·</span>
              <time dateTime={meta.date}>{meta.dateLabel}</time>
            </div>
            <hr className="mt-8 border-border" />
          </header>

          {/* Article body */}
          <article className="blog-content pb-20 text-[17px] leading-[1.75]">
            {children}
          </article>

          {/* Link a ciudad relacionada */}
          {meta.ciudadRelacionada && (
            <div className="pb-8">
              <Link
                href={`/ciudades/${meta.ciudadRelacionada}`}
                className="group flex items-center justify-between rounded-[16px] border border-border bg-[var(--color-section-alt)] px-5 py-4 transition-colors hover:border-primary/30 dark:bg-[#141814]"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-primary">Evento</p>
                  <p className="text-[15px] font-bold text-foreground group-hover:text-primary transition-colors">
                    Hyrox {meta.ciudadNombre ?? meta.ciudadRelacionada} 2026 — Guía completa del evento →
                  </p>
                </div>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0 text-primary">
                  <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* CTA — full width con inner centrado */}
      <div className="border-t border-[#c6e8d6] bg-[#f0faf5] px-4 py-12 sm:px-8 dark:border-[rgba(42,107,74,0.25)] dark:bg-[#141814]">
        <div className="mx-auto max-w-[560px] text-center">
          <p className="mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-primary">
            ¿Sos entrenador de Hyrox?
          </p>
          <h2 className="mb-3 text-[26px] font-bold text-foreground">
            Gestioná tus atletas con Blox
          </h2>
          <p className="mb-7 text-base leading-relaxed text-muted-foreground">
            Rutinas, seguimiento de progresión y cobros en un solo lugar. Hecho para entrenadores de
            LATAM.
          </p>
          <Link
            href="/#waitlist"
            className="inline-block rounded-lg bg-primary px-7 py-3.5 text-[15px] font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
          >
            Sumarme como fundador →
          </Link>
        </div>
      </div>
    </>
  )
}
