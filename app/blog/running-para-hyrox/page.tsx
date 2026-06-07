import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Running para HYROX: cómo mejorar tu carrera sin descuidar la fuerza',
  description:
    'Los 8 km de HYROX son el factor limitante para la mayoría de atletas funcionales. Plan de running específico para HYROX sin sacrificar la fuerza.',
  tag: 'Hyrox',
  date: '2026-06-07',
  dateLabel: '7 de junio, 2026',
  readTime: '7 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'running para hyrox',
    'como mejorar running hyrox',
    'entrenamiento running hyrox',
    'programa running hyrox',
    'carrera hyrox velocidad',
    'como correr mejor hyrox',
    'running fitness funcional',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/running-para-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function RunningParaHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        En HYROX, los 8 km de carrera representan entre el 40% y el 55% del tiempo total.
        Para la mayoría de los atletas de fitness funcional que vienen del CrossFit o del gym,
        el running es el factor limitante número uno para mejorar el tiempo final.
      </p>

      <p>
        La buena noticia: el running se puede mejorar significativamente en 12 semanas. La
        trampa: si entrenás solo para correr más rápido y descuidás la fuerza, vas a llegar al
        Sled Push sin piernas.
      </p>

      <h2>El desafío del running en HYROX</h2>

      <p>
        El running en HYROX no es como un 10K normal. Las diferencias clave:
      </p>

      <ul>
        <li><strong>Interrupciones continuas:</strong> cada 1 km hay una estación que interrumpe el ritmo de carrera. El cuerpo tiene que acelerar y desacelerar 8 veces.</li>
        <li><strong>Running bajo fatiga muscular:</strong> a partir del km 3 o 4, corrés con los cuádriceps ya castigados por el Sled Push, los Lunges y el Rowing.</li>
        <li><strong>Sin ritmo uniforme posible:</strong> cada kilómetro empieza desde cero después de una estación. La economía de carrera tradicional no aplica igual.</li>
      </ul>

      <h2>¿Qué pace necesitás según tu objetivo?</h2>

      <div className="highlight-box">
        <p><strong>Terminar en menos de 2 horas:</strong> pace promedio de 6:00–6:30 min/km en los 8 km</p>
        <p><strong>Terminar en menos de 1h30:</strong> pace promedio de 5:00–5:15 min/km</p>
        <p><strong>Terminar en menos de 1h15:</strong> pace promedio de 4:30–4:45 min/km</p>
      </div>

      <p>
        Estos son paces promedio <em>en las condiciones de HYROX</em>: después de estaciones,
        con fatiga acumulada. Necesitás poder correr entre 15 y 30 segundos más rápido que eso
        cuando estás fresco para poder sostenerlo cuando estás cansado.
      </p>

      <h2>Los tres tipos de sesión de running para HYROX</h2>

      <h3>1. Rodaje largo (aeróbico base)</h3>
      <p>
        Duración: 45–90 minutos. Intensidad baja (zona 2 — podés mantener una conversación).
        Frecuencia: 1 vez por semana.
      </p>
      <p>
        Este es el entrenamiento que más mejora el VO2max y la economía de carrera a largo plazo.
        El error es hacerlo demasiado rápido — la zona 2 no tiene que doler.
      </p>

      <h3>2. Intervalos (velocidad y tolerancia al lactato)</h3>
      <p>
        Ejemplo: 6–10 repeticiones de 800 m a pace más rápido que el objetivo de carrera, con
        90–120 segundos de descanso entre repeticiones.
      </p>
      <p>
        Este entrenamiento mejora la velocidad máxima y la tolerancia al esfuerzo duro. Hacelo 1
        vez por semana como máximo — es el que más carga acumula.
      </p>

      <h3>3. Running encadenado con estaciones</h3>
      <p>
        Este es el específico de HYROX: corrés 1 km a pace objetivo, hacés una estación, corrés
        otro km, hacés otra estación. Repetir 4 a 6 veces.
      </p>
      <p>
        Simula exactamente la dinámica de la carrera y te enseña a mantener el pace después de una
        estación exigente. Es el entrenamiento más específico que podés hacer.
      </p>

      <h2>Cómo combinar running con fuerza sin quemarte</h2>

      <p>
        El error más común es agregar 3 sesiones de running a tu semana actual sin ajustar nada.
        Eso lleva al sobreentrenamiento.
      </p>

      <div className="highlight-box">
        <p><strong>Atleta de CrossFit (4–5 sesiones/semana):</strong> reemplazá 1 o 2 WODs por running específico. No agregues encima.</p>
        <p><strong>Atleta de gym convencional (3–4 sesiones/semana):</strong> agregá 2 sesiones de running en días separados de las de fuerza de piernas.</p>
        <p><strong>Regla general:</strong> nunca running de intervalos el día después de un entrenamiento pesado de piernas.</p>
      </div>

      <h2>Economía de carrera: técnica que ahorra energía</h2>

      <p>
        Mejorar la técnica de carrera no requiere ser rápido — requiere ser eficiente. Los puntos
        principales:
      </p>

      <ul>
        <li><strong>Cadencia alta:</strong> apuntá a 170–180 pasos por minuto. Pasos cortos y rápidos son más eficientes que pasos largos.</li>
        <li><strong>Caída del pie bajo la cadera:</strong> no sobrepasar el centro de masa con cada paso — genera frenada.</li>
        <li><strong>Torso recto:</strong> ligera inclinación hacia adelante desde los tobillos, no desde la cintura.</li>
        <li><strong>Brazos relajados:</strong> codos a 90 grados, manos sueltas, movimiento adelante-atrás sin cruzar el centro.</li>
      </ul>

      <h2>Cuántos kilómetros por semana</h2>

      <p>
        Para bajar de 1h45: mínimo 25–30 km semanales en las 8 semanas previas a la carrera.<br />
        Para bajar de 1h30: 35–45 km semanales.<br />
        Para bajar de 1h15: 50+ km semanales, combinados con trabajo de fuerza.
      </p>

      <p>
        Si hoy corrés menos de 15 km por semana, no saltes directo a 40 km. Aumentá de a 10% por
        semana para evitar lesiones de sobrecarga (especialmente tibias y rodillas).
      </p>
    </BlogArticleLayout>
  )
}
