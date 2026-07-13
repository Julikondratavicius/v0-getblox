import type { Metadata } from 'next'
import Link from 'next/link'
import { blogPosts } from '@/lib/blog/posts'

export const metadata: Metadata = {
  title: 'Blog Blox | HYROX, entrenamiento y gestión deportiva',
  description:
    'Guías de HYROX, entrenamiento, RPE, carga y gestión deportiva para coaches, atletas, boxes y clubes de LATAM.',
  keywords: [
    'blog hyrox español',
    'blog blox',
    'gestion deportiva latam',
    'software para coaches',
    'RPE entrenamiento',
    'hyrox argentina',
    'resultados hyrox buenos aires 2026',
    'tiempos hyrox argentina',
    'entrenamiento hyrox español',
    'hyrox latam',
    'guías hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog' },
  openGraph: {
    title: 'Blog Blox | HYROX, entrenamiento y gestión deportiva',
    description:
      'Guías claras sobre HYROX, entrenamiento, RPE, carga y gestión deportiva para LATAM.',
    locale: 'es_AR',
  },
}

export default function BlogIndex() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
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
          Blog
        </p>
        <h1 className="mb-4 max-w-[640px] text-[clamp(28px,5vw,48px)] font-medium leading-[1.15] text-foreground">
          Entrenamiento, HYROX y gestión deportiva
        </h1>
        <p className="max-w-[560px] text-lg leading-relaxed text-muted-foreground">
          Guías prácticas para atletas, coaches, boxes y clubes que quieren entrenar mejor y operar con más claridad.
        </p>
      </div>

      <hr className="mb-10 border-border" />

      <div className="pb-20">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group no-underline">
              <article className="flex h-full flex-col rounded-[20px] border border-border bg-card p-6 transition-all duration-200 hover:border-primary/20 hover:shadow-[0_4px_24px_rgba(0,0,0,0.06)] active:scale-[0.98]">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="rounded-full bg-[var(--color-avatar-bg)] px-3 py-1 text-[11px] font-semibold text-primary">
                    {post.tag}
                  </span>
                  {post.badge && (
                    <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                      {post.badge}
                    </span>
                  )}
                  <span className="text-[12px] text-muted-foreground">{post.readTime}</span>
                </div>
                <h2 className="mb-2.5 text-[17px] font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                  {post.title}
                </h2>
                <p className="mb-5 flex-1 text-[14px] leading-relaxed text-muted-foreground">
                  {post.description}
                </p>
                <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary">
                  Leer artículo
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="transition-transform group-hover:translate-x-0.5">
                    <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </span>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
