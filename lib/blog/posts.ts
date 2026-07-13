export type BlogPostMeta = {
  slug: string
  title: string
  description: string
  tag: string
  readTime: string
  badge?: string
  cluster: 'hyrox' | 'producto' | 'metodologia' | 'comparativas'
}

export const blogPosts: BlogPostMeta[] = [
  {
    slug: 'que-es-rpe-carga-entrenamiento',
    title: 'Qué es el RPE y cómo usarlo para calcular la carga de entrenamiento',
    description:
      'El RPE mide qué tan duro sintió una sesión el atleta. Bien usado, ayuda a estimar carga, ajustar rutinas y detectar fatiga sin llenar formularios eternos.',
    tag: 'Metodología',
    readTime: '6 min',
    badge: 'Nuevo',
    cluster: 'metodologia',
  },
  {
    slug: 'resultados-hyrox-buenos-aires-2026',
    title: 'Resultados Hyrox Buenos Aires 2026: ganadores, tiempos y análisis completo',
    description:
      '3.500 atletas en La Rural, ganadores por división y lo que dejó el debut histórico de Hyrox en Argentina del 13 de junio. Análisis completo de la primera edición.',
    tag: 'Buenos Aires',
    readTime: '6 min',
    badge: 'Nuevo',
    cluster: 'hyrox',
  },
  {
    slug: 'que-es-hyrox',
    title: 'Qué es Hyrox: la guía completa para entender el deporte que está conquistando LATAM',
    description:
      '8 kilómetros de carrera, 8 estaciones funcionales, un solo formato en todo el mundo. Todo lo que necesitás saber sobre Hyrox antes de tu primera carrera.',
    tag: 'Hyrox',
    readTime: '7 min',
    cluster: 'hyrox',
  },
  {
    slug: 'hyrox-buenos-aires-2026',
    title: 'Hyrox Buenos Aires 2026: todo lo que necesitás saber antes del 13 de junio',
    description:
      'Venue, fechas, cómo llegar, divisiones y qué esperar de la primera edición de Hyrox en Argentina. Guía completa para atletas y espectadores.',
    tag: 'Buenos Aires',
    readTime: '6 min',
    cluster: 'hyrox',
  },
  {
    slug: 'como-prepararte-para-tu-primer-hyrox',
    title: 'Cómo prepararte para tu primer Hyrox: guía para principiantes',
    description:
      'Sin experiencia previa en competencia fitness. Sin equipo caro. Sin saber cómo empezar. Esta guía te lleva desde cero hasta la línea de salida.',
    tag: 'Entrenamiento',
    readTime: '9 min',
    cluster: 'hyrox',
  },
  {
    slug: 'hyrox-vs-crossfit',
    title: 'Hyrox vs CrossFit: diferencias, qué transfiere y qué no',
    description:
      'Dos deportes de fitness funcional que parecen similares pero se entrenan diferente. Si hacés CrossFit y querés hacer Hyrox, esto es lo que necesitás saber.',
    tag: 'Entrenamiento',
    readTime: '8 min',
    cluster: 'hyrox',
  },
  {
    slug: 'las-8-estaciones-de-hyrox',
    title: 'Las 8 estaciones de Hyrox: guía técnica completa',
    description:
      'Cómo ejecutar correctamente cada una de las 8 estaciones de Hyrox. Técnica, errores más comunes, pesos por división y cómo entrenarlo.',
    tag: 'Entrenamiento',
    readTime: '11 min',
    cluster: 'hyrox',
  },
  {
    slug: 'que-tiempo-es-bueno-en-hyrox',
    title: 'Qué tiempo es bueno en HYROX: tiempos de referencia por nivel',
    description:
      'Cuánto tarda un principiante, un intermedio y un avanzado en terminar HYROX. Tiempos de referencia reales para hombres y mujeres en todas las categorías.',
    tag: 'Hyrox',
    readTime: '5 min',
    cluster: 'hyrox',
  },
  {
    slug: 'hyrox-individual-vs-doubles',
    title: 'HYROX Individual vs Doubles: cuál es mejor para empezar',
    description:
      'Diferencias entre competir en HYROX solo o en pareja. Estrategia, pesos, tiempos y cuál modalidad conviene según tu nivel y objetivos.',
    tag: 'Hyrox',
    readTime: '6 min',
    cluster: 'hyrox',
  },
  {
    slug: 'como-mejorar-el-sled-push-en-hyrox',
    title: 'Cómo mejorar el Sled Push en HYROX: técnica, fuerza y estrategia',
    description:
      'El Sled Push es la estación más temida de HYROX. Técnica correcta, errores comunes y el plan de entrenamiento para no perder tiempo ahí.',
    tag: 'Entrenamiento',
    readTime: '6 min',
    cluster: 'hyrox',
  },
  {
    slug: 'errores-mas-comunes-en-hyrox',
    title: 'Los 8 errores más comunes en HYROX y cómo evitarlos',
    description:
      'Los errores que cometen casi todos los atletas en su primera HYROX. Desde la gestión del ritmo hasta las transiciones, todo lo que podés corregir antes de largar.',
    tag: 'Hyrox',
    readTime: '7 min',
    cluster: 'hyrox',
  },
  {
    slug: 'mejores-gimnasios-hyrox-argentina',
    title: 'Los mejores gimnasios para entrenar HYROX en Argentina',
    description:
      'Dónde prepararte para HYROX en Buenos Aires y el interior. Boxes y gyms con sled, SkiErg, RowErg y programación específica para la competencia.',
    tag: 'Argentina',
    readTime: '5 min',
    cluster: 'hyrox',
  },
  {
    slug: 'como-bajar-de-1h30-en-hyrox',
    title: 'Cómo bajar de 1h30 en HYROX: el plan para atletas intermedios',
    description:
      'Plan de 12 semanas para bajar de 1h30 en HYROX. Qué base de running necesitás, cómo trabajar las estaciones y cómo estructurar la semana.',
    tag: 'Entrenamiento',
    readTime: '8 min',
    cluster: 'hyrox',
  },
  {
    slug: 'como-bajar-de-1h15-en-hyrox',
    title: 'Cómo bajar de 1h15 en HYROX: lo que separa al avanzado del élite',
    description:
      'Qué necesitás para correr HYROX en menos de 1h15. Análisis de los factores limitantes, estructura de entrenamiento avanzado y las estaciones donde se gana tiempo.',
    tag: 'Entrenamiento',
    readTime: '7 min',
    cluster: 'hyrox',
  },
  {
    slug: 'nutricion-para-hyrox',
    title: 'Nutrición para HYROX: qué comer antes, durante y después de la carrera',
    description:
      'Guía completa de nutrición para HYROX. Cómo cargar carbohidratos, qué comer el día de la carrera y cómo recuperarse después del evento.',
    tag: 'Nutrición',
    readTime: '7 min',
    cluster: 'hyrox',
  },
  {
    slug: 'recuperacion-para-hyrox',
    title: 'Recuperación para HYROX: cómo volver al entrenamiento después de la carrera',
    description:
      'Protocolo de recuperación después de HYROX. Cuánto tiempo descansar, qué hacer en las primeras 72 horas y cómo prepararse para la siguiente carrera.',
    tag: 'Entrenamiento',
    readTime: '6 min',
    cluster: 'hyrox',
  },
  {
    slug: 'running-para-hyrox',
    title: 'Running para HYROX: cómo mejorar tu carrera sin descuidar la fuerza',
    description:
      'Los 8 km de HYROX son el factor limitante para la mayoría de atletas funcionales. Plan de running específico para HYROX sin sacrificar la fuerza.',
    tag: 'Entrenamiento',
    readTime: '7 min',
    cluster: 'hyrox',
  },
  {
    slug: 'fuerza-para-hyrox',
    title: 'Fuerza para HYROX: los ejercicios que más impacto tienen en tu tiempo',
    description:
      'Qué movimientos de fuerza son más importantes para HYROX, cómo periodizar la fuerza junto al running y cuáles ejercicios ignorar.',
    tag: 'Entrenamiento',
    readTime: '6 min',
    cluster: 'hyrox',
  },
]

export const blogPostSlugs = blogPosts.map((post) => post.slug)
