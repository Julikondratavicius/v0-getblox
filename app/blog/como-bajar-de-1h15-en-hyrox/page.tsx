import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Cómo bajar de 1h15 en HYROX: lo que separa al avanzado del élite',
  description:
    'Qué necesitás para correr HYROX en menos de 1h15. Análisis de los factores limitantes, estructura de entrenamiento avanzado y las estaciones donde se gana tiempo.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '7 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'bajar de 1h15 hyrox',
    'hyrox sub 1:15',
    'hyrox avanzado entrenamiento',
    'hyrox 1h15 plan',
    'preparacion hyrox elite',
    'como mejorar tiempo hyrox',
    'hyrox 75 minutos',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/como-bajar-de-1h15-en-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function ComoBajarDe1h15EnHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Bajar de 1h15 en HYROX es el objetivo de los atletas avanzados que buscan el nivel élite.
        En la mayoría de los eventos de HYROX, terminar en menos de 1h15 te coloca entre el
        top 5–10% de los competidores. No es para todo el mundo — pero con la preparación
        correcta, está al alcance de atletas con base sólida.
      </p>

      <h2>Los números para el sub-1:15</h2>

      <p>
        Para terminar en 1h14, el desglose estimado es:
      </p>

      <div className="highlight-box">
        <p><strong>Running:</strong> 8 km a pace de 4:30–4:40 min/km ≈ 36–37 minutos</p>
        <p><strong>Estaciones totales:</strong> 37–38 minutos para las 8 estaciones</p>
        <p><strong>Tiempo promedio por estación + transición:</strong> 4:30 – 5:00 minutos</p>
      </div>

      <p>
        Un pace de 4:30 min/km sostenido en 8 km intercalado con estaciones de fuerza exige un
        VO2max alto (en el rango de 55–60+ ml/kg/min) y una economía de movimiento impecable.
      </p>

      <h2>El perfil del atleta sub-1:15</h2>

      <ul>
        <li>5 km bajo 21 minutos (pace 4:12 o mejor)</li>
        <li>10 km bajo 43 minutos</li>
        <li>SkiErg 1000 m en menos de 3:30</li>
        <li>Row 1000 m en menos de 3:40</li>
        <li>Sled Push 152 kg completado sin parar en menos de 90 segundos</li>
        <li>100 Wall Balls en bloques de 25–30 sin drop</li>
        <li>Burpee Broad Jumps sin reducir velocidad después de rep 50</li>
      </ul>

      <h2>Dónde se gana tiempo en el nivel élite</h2>

      <p>
        En el nivel intermedio, el running es el cuello de botella principal. En el nivel avanzado,
        el tiempo se gana o pierde en los detalles:
      </p>

      <h3>Transiciones</h3>
      <p>
        Los atletas élite pierden menos de 10 segundos entre el final de cada tramo de carrera y el
        inicio de la estación. Esto requiere práctica específica: llegar al sled o al SkiErg con
        175 bpm y arrancar sin pausa.
      </p>

      <h3>Ritmo en las estaciones de reps altas</h3>
      <p>
        Los Wall Balls (100 reps) y los Burpee Broad Jumps (80 reps) son donde se pierde más tiempo
        si no se maneja bien el ritmo interno. Los atletas sub-1:15 hacen Wall Balls en bloques de
        25 sin bajar la pelota, y mantienen un ritmo constante en los burpees aunque duela.
      </p>

      <h3>Sled Push sin detenciones</h3>
      <p>
        Cualquier parada en el Sled Push es tiempo muerto. Los atletas que bajan de 1h15 hacen los
        50 metros sin detener el trineo. Requiere fuerza de piernas en condiciones de fatiga
        cardiovascular máxima.
      </p>

      <h2>Estructura de entrenamiento avanzado (6 días)</h2>

      <div className="highlight-box">
        <p><strong>Lunes:</strong> Fuerza de piernas pesada — Back Squat, Leg Press, Sled Push con sobrecarga.</p>
        <p><strong>Martes:</strong> Running de intervalos — 10×800 m a pace 4:00–4:10, descanso 60 seg.</p>
        <p><strong>Miércoles:</strong> Circuito de estaciones encadenadas con poco descanso — SkiErg + Row + Wall Balls + Sled Pull.</p>
        <p><strong>Jueves:</strong> Running largo — 16–20 km a pace 5:00–5:15.</p>
        <p><strong>Viernes:</strong> Upper body + core — Farmer Carry pesado, press horizontal, kettlebell swings.</p>
        <p><strong>Sábado:</strong> Simulacro completo (o 6 de 8 estaciones) con timing real.</p>
      </div>

      <h2>El VO2max: el factor que no se puede ignorar</h2>

      <p>
        Para correr 8 km a 4:30 min/km después de haber hecho estaciones funcionales, necesitás un
        sistema aeróbico de alto nivel. El VO2max no se mejora en 4 semanas — requiere meses de
        entrenamiento aeróbico consistente.
      </p>

      <p>
        Si estás en 1h20 y querés bajar a 1h15, el trabajo de base aeróbica (corridas largas suaves,
        mayor kilometraje semanal) es tan importante como los intervalos intensos.
      </p>

      <h2>Lo mental: el sub-1:15 se corre en la cabeza</h2>

      <p>
        A partir de kilómetro 5, con las piernas cargadas y las estaciones más duras adelante, la
        diferencia entre un atleta de 1h18 y uno de 1h13 suele ser mental. Los atletas sub-1:15
        tienen una disciplina táctica: saben exactamente en qué pace van, no reaccionan al dolor
        con pausas sino con técnica, y terminan las estaciones aunque el cuerpo grite.
      </p>

      <p>
        Practicá en entrenamiento el disconfort. Hacé simulacros cuando ya estás cansado. Aprendé
        a leer tu cuerpo y a seguir igual.
      </p>
    </BlogArticleLayout>
  )
}
