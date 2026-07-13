import Link from 'next/link'

const BASE_URL = 'https://www.getblox.io'

type BlogArticleMeta = {
  slug?: string
  title: string
  description: string
  tag?: string
  date: string
  dateLabel: string
  readTime?: string
  faq?: { question: string; answer: string }[]
  authorName?: string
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
  const articleUrl = meta.slug ? `${BASE_URL}/blog/${meta.slug}` : undefined
  const authorName = meta.authorName ?? 'Equipo Blox'

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${BASE_URL}/#organization`,
      name: 'Blox',
      url: BASE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE_URL}/logo-blox.svg`,
      },
      email: 'getbloxapp@gmail.com',
      description:
        'Blox ayuda a coaches, boxes y clubes de LATAM a gestionar y cuidar atletas sin depender de Excel, WhatsApp y notas sueltas.',
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${BASE_URL}/#software`,
      name: 'Blox',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'es-419',
      url: BASE_URL,
      description:
        'Plataforma web para gestionar atletas, rutinas, seguimiento, alertas de bienestar y cobros en el mercado fitness de LATAM.',
      publisher: { '@id': `${BASE_URL}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': articleUrl ? `${articleUrl}#breadcrumb` : `${BASE_URL}/blog#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Inicio',
          item: BASE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${BASE_URL}/blog`,
        },
        ...(articleUrl
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: meta.title,
                item: articleUrl,
              },
            ]
          : []),
      ],
    },
    {
      '@type': 'Article',
      '@id': articleUrl ? `${articleUrl}#article` : undefined,
      headline: meta.title,
      description: meta.description,
      datePublished: meta.date,
      inLanguage: 'es-419',
      author: {
        '@type': 'Person',
        name: authorName,
      },
      publisher: { '@id': `${BASE_URL}/#organization` },
      ...(articleUrl ? { mainEntityOfPage: articleUrl } : {}),
      ...(meta.tag ? { articleSection: meta.tag } : {}),
    },
  ]

  if (meta.faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': articleUrl ? `${articleUrl}#faq` : undefined,
      mainEntity: meta.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    })
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': graph,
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
            ¿Entrenás atletas?
          </p>
          <h2 className="mb-3 text-[26px] font-bold text-foreground">
            Ordená rutinas, seguimiento y señales en Blox
          </h2>
          <p className="mb-7 text-base leading-relaxed text-muted-foreground">
            Menos planillas, menos WhatsApp como sistema operativo y más contexto para cuidar a tu gente.
          </p>
          <Link
            href="/coaches"
            className="inline-block rounded-lg bg-primary px-7 py-3.5 text-[15px] font-semibold text-white hover:bg-[var(--blox-primary-dark)]"
          >
            Ver Blox para coaches →
          </Link>
        </div>
      </div>
    </>
  )
}
