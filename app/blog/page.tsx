import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Blog sobre Hyrox en español | Guías, entrenamiento y eventos',
  description:
    'Guías sobre Hyrox en español. Qué es Hyrox, cómo prepararte, eventos en Argentina y LATAM. Contenido para atletas hispanohablantes.',
  keywords: [
    'blog hyrox español',
    'hyrox argentina',
    'resultados hyrox buenos aires 2026',
    'tiempos hyrox argentina',
    'entrenamiento hyrox español',
    'hyrox latam',
    'guías hyrox',
  ],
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
    slug: 'resultados-hyrox-buenos-aires-2026',
    title: 'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y análisis completo',
    description:
      '3.500 atletas en La Rural, ganadores por división y lo que dejó el debut histórico de Hyrox en Argentina del 13 de junio. Análisis completo de la primera edición.',
    tag: 'Buenos Aires',
    readTime: '6 min',
    badge: 'Nuevo',
  },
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
  {
    slug: 'que-tiempo-es-bueno-en-hyrox',
    title: '¿Qué tiempo es bueno en HYROX? Tiempos de referencia por nivel',
    description:
      'Cuánto tarda un principiante, un intermedio y un avanzado en terminar HYROX. Tiempos de referencia reales para hombres y mujeres en todas las categorías.',
    tag: 'Hyrox',
    readTime: '5 min',
  },
  {
    slug: 'hyrox-individual-vs-doubles',
    title: 'HYROX Individual vs Doubles: ¿cuál es mejor para empezar?',
    description:
      'Diferencias entre competir en HYROX solo o en pareja. Estrategia, pesos, tiempos y cuál modalidad conviene según tu nivel y objetivos.',
    tag: 'Hyrox',
    readTime: '6 min',
  },
  {
    slug: 'como-mejorar-el-sled-push-en-hyrox',
    title: 'Cómo mejorar el Sled Push en HYROX: técnica, fuerza y estrategia',
    description:
      'El Sled Push es la estación más temida de HYROX. Técnica correcta, errores comunes y el plan de entrenamiento para no perder tiempo ahí.',
    tag: 'Entrenamiento',
    readTime: '6 min',
  },
  {
    slug: 'errores-mas-comunes-en-hyrox',
    title: 'Los 8 errores más comunes en HYROX (y cómo evitarlos)',
    description:
      'Los errores que cometen casi todos los atletas en su primera HYROX. Desde la gestión del ritmo hasta las transiciones, todo lo que podés corregir antes de largar.',
    tag: 'Hyrox',
    readTime: '7 min',
  },
  {
    slug: 'mejores-gimnasios-hyrox-argentina',
    title: 'Los mejores gimnasios para entrenar HYROX en Argentina',
    description:
      'Dónde prepararte para HYROX en Buenos Aires y el interior. Boxes y gyms con sled, SkiErg, RowErg y programación específica para la competencia.',
    tag: 'Argentina',
    readTime: '5 min',
  },
  {
    slug: 'como-bajar-de-1h30-en-hyrox',
    title: 'Cómo bajar de 1h30 en HYROX: el plan para atletas intermedios',
    description:
      'Plan de 12 semanas para bajar de 1h30 en HYROX. Qué base de running necesitás, cómo trabajar las estaciones y cómo estructurar la semana.',
    tag: 'Entrenamiento',
    readTime: '8 min',
  },
  {
    slug: 'como-bajar-de-1h15-en-hyrox',
    title: 'Cómo bajar de 1h15 en HYROX: lo que separa al avanzado del élite',
    description:
      'Qué necesitás para correr HYROX en menos de 1h15. Análisis de los factores limitantes, estructura de entrenamiento avanzado y las estaciones donde se gana tiempo.',
    tag: 'Entrenamiento',
    readTime: '7 min',
  },
  {
    slug: 'nutricion-para-hyrox',
    title: 'Nutrición para HYROX: qué comer antes, durante y después de la carrera',
    description:
      'Guía completa de nutrición para HYROX. Cómo cargar carbohidratos, qué comer el día de la carrera y cómo recuperarse después del evento.',
    tag: 'Nutrición',
    readTime: '7 min',
  },
  {
    slug: 'recuperacion-para-hyrox',
    title: 'Recuperación para HYROX: cómo volver al entrenamiento después de la carrera',
    description:
      'Protocolo de recuperación después de HYROX. Cuánto tiempo descansar, qué hacer en las primeras 72 horas y cómo prepararse para la siguiente carrera.',
    tag: 'Entrenamiento',
    readTime: '6 min',
  },
  {
    slug: 'running-para-hyrox',
    title: 'Running para HYROX: cómo mejorar tu carrera sin descuidar la fuerza',
    description:
      'Los 8 km de HYROX son el factor limitante para la mayoría de atletas funcionales. Plan de running específico para HYROX sin sacrificar la fuerza.',
    tag: 'Entrenamiento',
    readTime: '7 min',
  },
  {
    slug: 'fuerza-para-hyrox',
    title: 'Fuerza para HYROX: los ejercicios que más impacto tienen en tu tiempo',
    description:
      'Qué movimientos de fuerza son más importantes para HYROX, cómo periodizar la fuerza junto al running y cuáles ejercicios ignorar.',
    tag: 'Entrenamiento',
    readTime: '6 min',
  },
]

export default function BlogIndex() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-12">
      {/* Header */}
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
          Hyrox en español
        </h1>
        <p className="max-w-[560px] text-lg leading-relaxed text-muted-foreground">
          Guías, entrenamiento y todo lo que necesitás saber sobre Hyrox en LATAM. Sin barreras de idioma.
        </p>
      </div>

      {/* Divider */}
      <hr className="mb-10 border-border" />

      {/* Posts grid */}
      <div className="pb-20">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group no-underline">
              <article className="flex h-full flex-col rounded-[20px] border border-border bg-card p-6 transition-all duration-200 hover:shadow-[0_4px_24px_rgba(0,0,0,0.06)] hover:border-primary/20 active:scale-[0.98]">
                <div className="mb-3 flex items-center gap-2.5">
                  <span className="rounded-full bg-[var(--color-avatar-bg)] px-3 py-1 text-[11px] font-semibold text-primary">
                    {post.tag}
                  </span>
                  {'badge' in post && post.badge && (
                    <span className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                      {post.badge}
                    </span>
                  )}
                  <span className="text-[12px] text-muted-foreground">{post.readTime}</span>
                </div>
                <h2 className="mb-2.5 text-[17px] font-bold leading-snug text-foreground group-hover:text-primary transition-colors">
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
