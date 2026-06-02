import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Blog sobre Hyrox en español | Guías, entrenamiento y eventos',
  description:
    'Guías sobre Hyrox en español. Qué es Hyrox, cómo prepararte, eventos en Argentina y LATAM. Contenido para atletas hispanohablantes.',
  alternates: { canonical: 'https://www.getblox.io/blog' },
  openGraph: {
    title: 'Blog Hyrox en español | Blox',
    description:
      'Guías sobre Hyrox para LATAM. Eventos, entrenamiento y todo lo que necesitás saber en español.',
    locale: 'es_AR',
  },
}

const posts = [
  {
    slug: 'que-es-hyrox',
    title: '¿Qué es Hyrox? La guía completa para entender el deporte que está conquistando LATAM',
    description:
      '8 kilómetros de carrera, 8 estaciones funcionales, un solo formato en todo el mundo. Todo lo que necesitás saber sobre Hyrox antes de tu primera carrera.',
    tag: 'Hyrox',
    readTime: '7 min',
  },
  {
    slug: 'hyrox-buenos-aires-2026',
    title: 'Hyrox Buenos Aires 2026: todo lo que necesitás saber antes del 13 de junio',
    description:
      'Venue, fechas, cómo llegar, divisiones y qué esperar de la primera edición de Hyrox en Argentina. Guía completa para atletas y espectadores.',
    tag: 'Buenos Aires',
    readTime: '6 min',
  },
  {
    slug: 'como-prepararte-para-tu-primer-hyrox',
    title: 'Cómo prepararte para tu primer Hyrox: guía para principiantes',
    description:
      'Sin experiencia previa en competencia fitness. Sin equipo caro. Sin saber cómo empezar. Esta guía te lleva desde cero hasta la línea de salida.',
    tag: 'Entrenamiento',
    readTime: '9 min',
  },
  {
    slug: 'hyrox-vs-crossfit',
    title: 'Hyrox vs CrossFit: diferencias, qué transfiere y qué no',
    description:
      'Dos deportes de fitness funcional que parecen similares pero se entrenan diferente. Si hacés CrossFit y querés hacer Hyrox (o al revés), esto es lo que necesitás saber.',
    tag: 'Entrenamiento',
    readTime: '8 min',
  },
  {
    slug: 'las-8-estaciones-de-hyrox',
    title: 'Las 8 estaciones de Hyrox: guía técnica completa',
    description:
      'Cómo ejecutar correctamente cada una de las 8 estaciones de Hyrox. Técnica, errores más comunes, pesos por división y cómo entrenarlo.',
    tag: 'Entrenamiento',
    readTime: '11 min',
  },
]

export default function BlogIndex() {
  return (
    <>
      {/* Header */}
      <div className="mx-auto max-w-[720px] px-6 pb-10 pt-16">
        <span className="mb-4 inline-block text-xs font-semibold uppercase tracking-[0.08em] text-primary">
          Blog
        </span>
        <h1 className="mb-4 text-[clamp(28px,5vw,40px)] font-bold leading-tight text-foreground">
          Hyrox en español
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          Guías, entrenamiento y todo lo que necesitás saber sobre Hyrox en LATAM. Sin barreras de idioma.
        </p>
      </div>

      {/* Posts */}
      <div className="mx-auto max-w-[720px] px-6 pb-20">
        <div className="flex flex-col">
          {posts.map((post, i) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group no-underline">
              <article
                className={`py-7 ${i < posts.length - 1 ? 'border-b border-border/40' : ''}`}
              >
                <div className="mb-2.5 flex items-center gap-3">
                  <span className="rounded-[5px] bg-[#e6f4ed] px-2 py-[3px] text-[11px] font-semibold uppercase tracking-[0.06em] text-primary">
                    {post.tag}
                  </span>
                  <span className="text-[13px] text-muted-foreground">{post.readTime}</span>
                </div>
                <h2 className="mb-2 text-xl font-bold leading-snug text-foreground group-hover:text-primary">
                  {post.title}
                </h2>
                <p className="mb-3 text-[15px] leading-relaxed text-muted-foreground">
                  {post.description}
                </p>
                <span className="text-[13px] font-medium text-primary">Leer artículo →</span>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
