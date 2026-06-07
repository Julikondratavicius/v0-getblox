import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Fuerza para HYROX: los ejercicios que más impacto tienen en tu tiempo',
  description:
    'Qué movimientos de fuerza son más importantes para HYROX, cómo periodizar la fuerza junto al running y cuáles ejercicios ignorar.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '6 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'fuerza para hyrox',
    'entrenamiento fuerza hyrox',
    'ejercicios hyrox fuerza',
    'fuerza funcional hyrox',
    'strength hyrox',
    'como entrenar fuerza hyrox',
    'programa fuerza hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/fuerza-para-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function FuerzaParaHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        HYROX es una competencia de resistencia aeróbica con componentes de fuerza — no al revés.
        Eso significa que la fuerza importa, pero tiene que estar al servicio de la resistencia.
        No necesitás levantar pesado como un powerlifter; necesitás ser suficientemente fuerte
        para mover los pesos de HYROX sin que eso te destruya aeróbicamente.
      </p>

      <p>
        Esta guía identifica los movimientos de fuerza que más impactan en el tiempo de HYROX y
        cómo estructurarlos en tu semana.
      </p>

      <h2>Los 5 patrones de fuerza más importantes para HYROX</h2>

      <h3>1. Empuje de piernas (Sled Push + Sled Pull)</h3>
      <p>
        El patrón de empuje de piernas bajo fatiga es el más específico de HYROX. Los ejercicios
        más transferibles:
      </p>
      <ul>
        <li>Sentadilla frontal o hack squat con pesos moderados y repeticiones medias (8–12)</li>
        <li>Leg Press con rango completo</li>
        <li>Bulgarian Split Squat — fuerza unilateral que mejora el empuje asimétrico del sled</li>
        <li>Hip Thrust pesado — activa glúteos en el patrón de extensión de cadera</li>
      </ul>

      <h3>2. Hinge (Sled Pull + Farmer Carry)</h3>
      <p>
        El patrón de bisagra de cadera es crítico para el Sled Pull y la postura durante el Farmer
        Carry. Ejercicios clave:
      </p>
      <ul>
        <li>Romanian Deadlift — fortalece isquiotibiales y glúteos en posición de tracción</li>
        <li>Kettlebell Swing — potencia + resistencia en el mismo movimiento</li>
        <li>Good Morning — movilidad y fuerza de la cadena posterior</li>
      </ul>

      <h3>3. Cargada y marcha (Farmer Carry + Sandbag Lunges)</h3>
      <p>
        El Farmer Carry (2×32 kg hombres, 2×24 kg mujeres) y los Sandbag Lunges (20 kg hombres,
        10 kg mujeres) requieren estabilidad bajo carga en movimiento. Trabajo específico:
      </p>
      <ul>
        <li>Farmer Carry con kettlebells o mancuernas — 4 series de 40–60 metros</li>
        <li>Lunges con barra o mancuernas — 4×20 pasos</li>
        <li>Weighted carries unilaterales (suitcase carry)</li>
      </ul>

      <h3>4. Empuje horizontal y vertical (Wall Balls + SkiErg)</h3>
      <p>
        Los Wall Balls (20 reps × 5 series con 9 kg para hombres, 6 kg para mujeres = 100 reps
        totales) requieren potencia de piernas + empuje overhead sostenido. El SkiErg requiere
        jalón vertical.
      </p>
      <ul>
        <li>Thruster liviano con muchas reps — imita la demanda de Wall Balls</li>
        <li>Push Press y Overhead Squat para fuerza overhead</li>
        <li>Pulldown o remo alto para el patrón del SkiErg</li>
      </ul>

      <h3>5. Core anti-rotación (todas las estaciones)</h3>
      <p>
        Un core fuerte y estable mejora la transferencia de fuerza en todas las estaciones. No hace
        falta entrenamiento excéntrico de core — solo movimientos funcionales:
      </p>
      <ul>
        <li>Plank con carga (disco sobre la espalda)</li>
        <li>Pallof Press con banda</li>
        <li>Dead Bug con peso</li>
      </ul>

      <h2>Cuánta fuerza es suficiente</h2>

      <p>
        Los atletas que terminan HYROX Open en tiempos intermedios tienen típicamente:
      </p>

      <div className="highlight-box">
        <p><strong>Hombres:</strong> Sentadilla 1RM ≥ 100 kg · Deadlift 1RM ≥ 120 kg · Press banca ≥ 80 kg</p>
        <p><strong>Mujeres:</strong> Sentadilla 1RM ≥ 60 kg · Deadlift 1RM ≥ 75 kg · Press banca ≥ 45 kg</p>
      </div>

      <p>
        Si ya superás esos números, más fuerza máxima no va a mejorar tu tiempo de HYROX —
        el running y la resistencia específica sí lo van a hacer.
      </p>

      <h2>Cómo periodizar la fuerza a 12 semanas de HYROX</h2>

      <p><strong>Semanas 1–4:</strong> 2–3 sesiones de fuerza por semana, énfasis en los patrones específicos con pesos moderados y repeticiones medias (8–12). Base aeróbica de running en paralelo.</p>

      <p><strong>Semanas 5–8:</strong> 2 sesiones de fuerza. Aumentar intensidad en los ejercicios de piernas (Leg Press, Bulgarian Split Squat). Reducir el trabajo de fuerza de upper body — el running ya lo trabajará.</p>

      <p><strong>Semanas 9–11:</strong> 1–2 sesiones de fuerza específica de HYROX (Farmer Carry, Sled con peso de competencia, Wall Balls). La fuerza ya está construida — el objetivo es mantenerla mientras el volumen de running aumenta.</p>

      <p><strong>Semana 12 (taper):</strong> 1 sesión de fuerza liviana solo para activar. Sin cargas máximas.</p>

      <h2>El error de volverse demasiado corredor</h2>

      <p>
        Cuando la preparación para HYROX se enfoca demasiado en el running, los atletas de fitness
        funcional pierden fuerza específica. El resultado: llegan bien en los primeros km de
        carrera pero colapsan en el Sled Push o el Farmer Carry.
      </p>

      <p>
        La fuerza es el diferenciador cuando la resistencia ya está construida. Mantené las
        sesiones de fuerza aunque el running aumente.
      </p>
    </BlogArticleLayout>
  )
}
