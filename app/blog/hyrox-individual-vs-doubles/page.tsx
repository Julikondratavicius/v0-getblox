import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'HYROX Individual vs Doubles: ¿cuál es mejor para empezar?',
  description:
    'Diferencias entre competir en HYROX solo o en pareja. Estrategia, pesos, tiempos y cuál modalidad conviene según tu nivel y objetivos.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '6 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'hyrox individual vs doubles',
    'hyrox doubles argentina',
    'hyrox en pareja',
    'modalidades hyrox',
    'hyrox doubles diferencias',
    'cuál categoría hyrox elegir',
    'hyrox doubles latam',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/hyrox-individual-vs-doubles' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function HyroxIndividualVsDoublesPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Cuando te inscribís en HYROX por primera vez, tenés que elegir entre varias modalidades.
        Las dos más comunes para quienes se inician son <strong>Individual Open</strong> y{' '}
        <strong>Doubles Open</strong>. ¿Cuál es mejor para tu primer HYROX?
      </p>

      <p>
        La respuesta corta: depende de tu nivel de running. La respuesta larga es esta guía.
      </p>

      <h2>¿Qué es HYROX Individual?</h2>

      <p>
        Competís solo. Hacés los 8 km de carrera completos (divididos en 8 tramos de 1 km) y las
        8 estaciones funcionales vos solo. El tiempo es individual, el esfuerzo es tuyo.
      </p>

      <p>
        Es la modalidad más demandante físicamente porque no tenés a nadie con quien alternar. La
        fatiga acumulada llega a las últimas estaciones y es ahí donde muchos atletas pierden
        minutos.
      </p>

      <h2>¿Qué es HYROX Doubles?</h2>

      <p>
        Competís con un compañero/a. Los 8 km de carrera los dividís como quieran — típicamente
        alternan por tramos. Las 8 estaciones también las dividís: uno hace reps mientras el otro
        espera o descansa. Solo una persona puede trabajar a la vez en cada estación.
      </p>

      <p>
        Los pesos son los <strong>mismos</strong> que en Individual Open. No hay descuento por
        competir en pareja. Solo cambia la distribución del esfuerzo.
      </p>

      <h2>Principales diferencias</h2>

      <div className="highlight-box">
        <p><strong>Carrera:</strong> en Individual hacés 8 km completos. En Doubles podés dividirlo 4+4 km, o como acuerden con tu compañero.</p>
        <p><strong>Estaciones:</strong> Individual las hacés vos solo. Doubles las dividís como quieran (mitad cada uno, o el más fuerte hace más).</p>
        <p><strong>Tiempo total:</strong> los Doubles suelen ser más rápidos porque la fatiga se reparte.</p>
        <p><strong>Pesos:</strong> exactamente iguales en ambas modalidades.</p>
        <p><strong>Estrategia:</strong> en Doubles hay que comunicarse y planificar la distribución de trabajo.</p>
      </div>

      <h2>¿Cuándo elegir Individual?</h2>

      <p>Elegí Individual si:</p>

      <ul>
        <li>Tu running está sólido — podés sostener un pace de 5:30 o mejor por 8 km.</li>
        <li>Querés una experiencia 100% tuya, sin depender de nadie.</li>
        <li>Buscás mejorar tu tiempo personal carrera a carrera.</li>
        <li>Ya tenés experiencia en competencias de endurance.</li>
      </ul>

      <h2>¿Cuándo elegir Doubles?</h2>

      <p>Elegí Doubles si:</p>

      <ul>
        <li>Es tu primera HYROX y el running largo todavía te pesa.</li>
        <li>Tenés un compañero de nivel similar con quien entrenar y competir.</li>
        <li>Querés disfrutar la experiencia sin el riesgo de colapsar en los últimos kilómetros.</li>
        <li>Vienen del fitness funcional pero no del running.</li>
      </ul>

      <h2>Tiempos promedio en cada modalidad</h2>

      <p>
        En Doubles mixto (hombre + mujer), el tiempo promedio para atletas intermedios es
        aproximadamente <strong>1h20 – 1h35</strong>. En Individual, el mismo nivel ronda 1h30 – 1h50.
      </p>

      <p>
        La diferencia no es enorme — generalmente entre 10 y 20 minutos — porque los pesos son
        iguales y la coordinación entre compañeros también consume tiempo.
      </p>

      <h2>Estrategia clave para Doubles</h2>

      <p>
        El error más común en Doubles es no definir la distribución antes de largar. Tengan un plan:
        quién hace qué en cada estación, cómo dividen la carrera, y quién lleva el ritmo en los km
        de carrera conjunta.
      </p>

      <p>
        En las estaciones donde solo trabaja uno por vez, el que espera no descansa — hace movilidad
        activa para no enfriarse. El tiempo en las transiciones es clave.
      </p>

      <h2>La recomendación final</h2>

      <p>
        Si es tu primera HYROX y tu running no supera los 5:30 min/km de forma cómoda, empezá con{' '}
        <strong>Doubles</strong>. Vas a disfrutar más la experiencia, vas a terminar con menos
        desgaste y vas a tener ganas de volver.
      </p>

      <p>
        Si tu running está bien y querés la experiencia completa, lanzate al <strong>Individual</strong>.
        Es más exigente, pero la satisfacción de cruzar la línea solo es difícil de comparar.
      </p>
    </BlogArticleLayout>
  )
}
