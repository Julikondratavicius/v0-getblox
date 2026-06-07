import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Recuperación para HYROX: cómo volver al entrenamiento después de la carrera',
  description:
    'Protocolo de recuperación después de HYROX. Cuánto tiempo descansar, qué hacer en las primeras 72 horas y cómo prepararse para la siguiente carrera.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '6 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'recuperacion hyrox',
    'descanso despues hyrox',
    'como recuperarse hyrox',
    'vuelta entrenamiento hyrox',
    'recuperacion competencia fitness',
    'post hyrox recuperacion',
    'cuanto descansar hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/recuperacion-para-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function RecuperacionParaHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Terminar HYROX es un logro. Recuperarte bien de HYROX es lo que te permite seguir
        entrenando sin lesionarte y mejorar para la siguiente carrera.
      </p>

      <p>
        El error más común post-HYROX es volver al entrenamiento demasiado rápido. El cuerpo
        después de una carrera de esa exigencia necesita entre 7 y 14 días para recuperarse
        completamente a nivel muscular y nervioso — aunque en los primeros 2 días ya te sientas
        &quot;bien&quot;.
      </p>

      <h2>¿Qué le pasa al cuerpo después de HYROX?</h2>

      <p>
        HYROX es un evento de alta intensidad que combina daño muscular (especialmente en piernas
        por el Sled Push y los Lunges), depleción de glucógeno y estrés cardiovascular sostenido.
        Las consecuencias típicas:
      </p>

      <ul>
        <li><strong>DOMS (dolor muscular tardío):</strong> pico entre las 24 y 48 horas post-carrera, especialmente en cuádriceps, isquiotibiales y hombros.</li>
        <li><strong>Fatiga del sistema nervioso central:</strong> no se nota en el cuerpo pero reduce la coordinación, la potencia y la velocidad de reacción por varios días.</li>
        <li><strong>Depleción de electrolitos:</strong> sodio, magnesio y potasio bajos, lo que genera cansancio y calambres si no se reponen.</li>
        <li><strong>Inflamación sistémica:</strong> el sistema inmune trabaja más en los primeros días. Más susceptibilidad a resfríos si empezás a entrenar fuerte muy rápido.</li>
      </ul>

      <h2>Protocolo: las primeras 72 horas</h2>

      <div className="highlight-box">
        <p><strong>Día 0 (día de la carrera, post-meta):</strong> hidratación agresiva, comida de recuperación en los primeros 45 minutos, caminar liviano para drenar el lactato. Nada más.</p>
        <p><strong>Día 1:</strong> descanso activo — caminata 20–30 minutos, stretching suave, foam roller. Sin impacto, sin carga.</p>
        <p><strong>Día 2:</strong> similar al día 1. Si el dolor es intenso, baño de contraste (frío/caliente). Seguir priorizando el sueño.</p>
        <p><strong>Día 3:</strong> si el dolor bajó significativamente, cardio suave de baja intensidad — bici estática 20 minutos, natación liviana. Sin fuerza todavía.</p>
      </div>

      <h2>Semana 1 post-HYROX: entrenamiento de vuelta</h2>

      <p>
        La primera semana de vuelta debería ser al 50–60% de la intensidad habitual:
      </p>

      <ul>
        <li>Running liviano: 2 sesiones de 20–30 minutos a pace muy cómodo (zona 1–2).</li>
        <li>Fuerza: 1 sesión con pesos moderados, priorizando rango de movimiento sobre carga.</li>
        <li>Sin intervalos, sin simulacros, sin cargas máximas.</li>
      </ul>

      <p>
        El objetivo de esta semana no es progresar — es volver a moverte bien. Forzar la
        recuperación con más entrenamiento no acelera el proceso: lo retrasa.
      </p>

      <h2>Semana 2: vuelta gradual</h2>

      <p>
        Si la semana 1 fue bien (sin dolor residual ni fatiga inusual), la semana 2 podés volver
        al 70–80% de la intensidad normal:
      </p>

      <ul>
        <li>Running con algo de ritmo pero sin intervalos todavía.</li>
        <li>Fuerza con cargas normales pero sin testeos de máximos.</li>
        <li>Una sesión de ejercicios similares a las estaciones HYROX pero a intensidad media.</li>
      </ul>

      <h2>Señales de que no estás recuperado todavía</h2>

      <p>
        Volvé a descansar si notás alguno de estos síntomas durante las primeras dos semanas:
      </p>

      <ul>
        <li>Frecuencia cardíaca en reposo elevada (5+ bpm por encima de tu basal normal)</li>
        <li>Calidad del sueño mala o sueño inusualmente profundo pero sin sensación de descanso</li>
        <li>Falta de motivación para entrenar (no es pereza — es señal de recuperación incompleta)</li>
        <li>Dolor articular que no cede (especialmente rodillas o caderas)</li>
        <li>Irritabilidad o cambios de humor notables</li>
      </ul>

      <h2>Cuándo planificar la próxima HYROX</h2>

      <p>
        Si la carrera fue bien y te fue intensa (cerca o por debajo de 1h30 para hombres, 1h45
        para mujeres), el mínimo recomendado antes de la próxima competencia es <strong>8 semanas</strong>.
        Idealmente 12 para llegar con una preparación específica nueva.
      </p>

      <p>
        Correr HYROX cada 4 semanas es posible fisiológicamente, pero no te da tiempo de mejorar.
        La mejora real viene de los ciclos de entrenamiento entre carreras.
      </p>

      <h2>La recuperación también es entrenamiento</h2>

      <p>
        Los atletas que llegan más lejos en HYROX no son solo los que entrenan más duro — son los
        que saben cuándo descansar. La adaptación al entrenamiento ocurre durante el descanso, no
        durante la sesión. Respetar la recuperación es parte del plan, no un desvío de él.
      </p>
    </BlogArticleLayout>
  )
}
