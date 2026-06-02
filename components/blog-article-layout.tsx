import Link from 'next/link'

type BlogArticleMeta = {
  title: string
  description: string
  tag?: string
  date: string
  dateLabel: string
  readTime?: string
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

      {/* Breadcrumb */}
      <div className="mx-auto max-w-[720px] px-6 pt-6">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Inicio
          </Link>
          <span>›</span>
          <Link href="/blog" className="hover:text-foreground">
            Blog
          </Link>
          <span>›</span>
          <span className="text-foreground">{meta.title}</span>
        </div>
      </div>

      {/* Article header */}
      <header className="mx-auto max-w-[720px] px-6 pb-8 pt-10">
        {meta.tag && (
          <span className="mb-4 inline-block rounded-md bg-[#e6f4ed] px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.06em] text-primary">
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
      <article className="blog-content mx-auto max-w-[720px] px-6 pb-20 text-[17px] leading-[1.75] text-[#374151]">
        {children}
      </article>

      {/* CTA */}
      <div className="border-t border-[#c6e8d6] bg-[#f0faf5] px-6 py-12">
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
