import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: '¿Qué tiempo es bueno en HYROX? Tiempos de referencia por nivel',
  description:
    'Cuánto tarda un principiante, un intermedio y un avanzado en terminar HYROX. Tiempos de referencia reales para hombres y mujeres en todas las categorías.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '5 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'qué tiempo es bueno en hyrox',
    'tiempo promedio hyrox',
    'tiempos hyrox principiante',
    'tiempos hyrox avanzado',
    'cuánto dura hyrox',
    'benchmark hyrox argentina',
    'metas hyrox latam',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/que-tiempo-es-bueno-en-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function QueTiempoEsBuenoEnHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Cuando te inscribís en HYROX por primera vez, una de las primeras preguntas que surge es:
        ¿cuánto tardo? ¿Es bueno terminar en 1h30? ¿En 2 horas soy lento? ¿Qué necesito para
        clasificar a Championships?
      </p>

      <p>
        La realidad es que el &quot;buen tiempo&quot; en HYROX depende completamente de tu nivel, tu
        categoría y tus objetivos. Esta guía te da los rangos reales para que tengas expectativas
        claras antes de competir.
      </p>

      <h2>Primero: ¿cómo se mide el tiempo en HYROX?</h2>

      <p>
        El tiempo total en HYROX es el tiempo desde el inicio hasta que cruzás la línea de llegada
        después de la última estación (SkiErg). Incluye toda la carrera (8 km total) y todas las 8
        estaciones. No hay pausa.
      </p>

      <p>
        Las pénaltis (penalty laps de 100 m) se suman cuando no completás las reps de una
        estación. Cada vuelta extra agrega entre 45 segundos y 1 minuto y 20 segundos al tiempo
        final, por eso la gestión de energía es clave.
      </p>

      <h2>Tiempos de referencia por nivel — Hombres Open</h2>

      <div className="highlight-box">
        <p><strong>Principiante (primera o segunda carrera):</strong> 1h45 – 2h10</p>
        <p><strong>Intermedio (entrena regularmente):</strong> 1h25 – 1h45</p>
        <p><strong>Avanzado (atleta competitivo):</strong> 1h05 – 1h25</p>
        <p><strong>Élite (clasificación para Championships):</strong> bajo 1h05</p>
      </div>

      <h2>Tiempos de referencia por nivel — Mujeres Open</h2>

      <div className="highlight-box">
        <p><strong>Principiante:</strong> 1h55 – 2h20</p>
        <p><strong>Intermedio:</strong> 1h35 – 1h55</p>
        <p><strong>Avanzado:</strong> 1h15 – 1h35</p>
        <p><strong>Élite:</strong> bajo 1h15</p>
      </div>

      <h2>¿Qué cuenta como &quot;buen tiempo&quot; para la mayoría?</h2>

      <p>
        Para la mayoría de los atletas funcionales que compiten en su primera HYROX, <strong>terminar
        bajo las 2 horas</strong> es un objetivo sólido y alcanzable con 3 a 4 meses de preparación
        específica.
      </p>

      <p>
        Bajar de 1h30 ya implica tener una base seria de running (pace de 5:00–5:30 min/km estable)
        y fuerza suficiente para mover los pesos Rx sin perder tiempo en cada estación.
      </p>

      <p>
        La barrera del 1h15 es para atletas de alto rendimiento. Los mejores del mundo en la
        categoría Open masculina están entre 50 y 57 minutos.
      </p>

      <h2>Categorías HYROX y sus escalas de tiempo</h2>

      <p>HYROX tiene varias categorías que cambian los pesos y el formato:</p>

      <ul>
        <li><strong>Open:</strong> pesos estándar (Rx). Hombres: Sled Push 152 kg, Farmer Carry 32 kg/mano. Mujeres: Sled Push 102 kg, Farmer Carry 24 kg/mano.</li>
        <li><strong>Pro:</strong> pesos más altos. Solo para atletas de élite.</li>
        <li><strong>Doubles:</strong> en pareja, mismos pesos pero alternando reps.</li>
        <li><strong>Relay:</strong> equipo de 4, cada uno hace 2 km de carrera + 2 estaciones.</li>
      </ul>

      <p>
        Si es tu primera HYROX, la categoría <strong>Open es la correcta</strong>. Los Doubles con un
        compañero de nivel similar son una excelente forma de iniciarse también.
      </p>

      <h2>Cómo mejorar tu tiempo: los tres factores</h2>

      <p>
        El tiempo en HYROX depende de tres variables que podés trabajar por separado:
      </p>

      <ol>
        <li><strong>Running base:</strong> los 8 km de carrera representan entre el 40% y el 50% del tiempo total. Si corrés a 6:00 min/km, son 48 minutos solo de carrera. Bajar a 5:00 te ahorra 8 minutos inmediatamente.</li>
        <li><strong>Tiempo en estaciones:</strong> cuanto más rápido y eficiente seas en cada estación, menos tiempo perdés. El Sled Push y el Wall Balls son los que más gente subestima.</li>
        <li><strong>Transiciones:</strong> el tiempo entre carrera y estación puede comerse fácilmente 2 a 3 minutos si no lo entrenás. Practicá arrancar una estación con el corazón a 170 bpm.</li>
      </ol>

      <h2>Una meta realista para tu primera carrera</h2>

      <p>
        Si llegás con buena base de fitness funcional y 3 meses de preparación específica, apuntá a
        terminar en <strong>1h30 – 1h40 (hombres)</strong> o <strong>1h45 – 1h55 (mujeres)</strong>.
        Es un tiempo del que podés sentirte orgulloso/a y que dejó margen para mejorar en la
        siguiente carrera.
      </p>

      <p>
        Y recordá: el primer objetivo siempre es cruzar la línea de llegada sin penaltis.
      </p>
    </BlogArticleLayout>
  )
}
