import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Cómo prepararte para tu primer Hyrox: guía para principiantes',
  description:
    'Sin experiencia previa en competencia fitness. Sin equipo caro. Sin saber cómo empezar. Esta guía te lleva desde cero hasta la línea de salida.',
  tag: 'Entrenamiento',
  date: '2026-06-01',
  dateLabel: '1 de junio, 2026',
  readTime: '9 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'cómo prepararse para hyrox',
    'entrenamiento hyrox principiantes',
    'plan de entrenamiento hyrox',
    'hyrox primer vez',
    'preparación hyrox argentina',
    'hyrox para principiantes en español',
    'entrenar para hyrox desde cero',
  ],
  alternates: {
    canonical: 'https://www.getblox.io/blog/como-prepararte-para-tu-primer-hyrox',
  },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function ComoPreparartePage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Decidiste anotarte a Hyrox. O estás considerándolo seriamente. En cualquier caso, ya tenés
        la pregunta correcta: <em>¿cómo me preparo?</em>
      </p>

      <p>
        La buena noticia es que Hyrox tiene un formato fijo y predecible. Siempre las mismas 8
        estaciones, siempre el mismo orden, siempre los mismos pesos por división. Eso significa que
        la preparación puede ser específica y estructurada — no es como CrossFit donde el WOD te
        sorprende cada día.
      </p>

      <p>
        Esta guía es para personas que nunca compitieron en Hyrox, que tienen una base fitness
        razonable (o están construyéndola), y que quieren llegar a su primera carrera sin explotar en
        la estación 5.
      </p>

      <h2>Antes de empezar: evaluá tu base</h2>

      <p>
        Hyrox requiere dos cosas en simultáneo: capacidad aeróbica y fuerza funcional. Lo que te
        define como &quot;listo para empezar a entrenar específicamente&quot; es poder hacer ambas
        cosas de forma básica:
      </p>

      <ul>
        <li>Correr 5 km sin parar (no importa el tiempo)</li>
        <li>Hacer 10 burpees sin morir</li>
        <li>Cargar 20 kg en cada mano y caminar 50 metros</li>
        <li>Hacer sentadillas con una pelota o similar</li>
      </ul>

      <p>
        Si podés hacer estas cuatro cosas, tenés base suficiente para empezar. Si alguna es un
        problema real, dedicá las primeras 2-3 semanas a llegar a ese mínimo antes de arrancar la
        preparación específica.
      </p>

      <h2>¿Cuánto tiempo necesito para prepararme?</h2>

      <p>Depende de tu punto de partida, pero como referencia general:</p>

      <ul>
        <li>
          <strong>Con base fitness sólida (gym + cardio regular):</strong> 8 a 10 semanas de
          preparación específica son suficientes para completar Hyrox cómodamente.
        </li>
        <li>
          <strong>Con base moderada (actividad 2-3 veces por semana):</strong> 12 a 16 semanas para
          prepararte bien.
        </li>
        <li>
          <strong>Empezando desde cero:</strong> 20+ semanas. No es imposible, pero necesitás
          construir base aeróbica antes de hablar de entrenamiento específico.
        </li>
      </ul>

      <h2>Los errores más comunes del primer Hyrox</h2>

      <p>
        Antes de hablar de entrenamiento, vale la pena conocer los errores que hacen que los primeros
        Hyrox se conviertan en sufrimiento evitable:
      </p>

      <ul>
        <li>
          <strong>Salir demasiado rápido en los primeros km.</strong> El adrenalina del venue te
          engaña. Si tu pace de entrenamiento son 6 min/km, no salgas a 5 min/km. No llegás.
        </li>
        <li>
          <strong>Ignorar el running en el entrenamiento.</strong> Hay atletas muy fuertes que se
          preparan solo con las estaciones y llegan al evento sin haber corrido 8 km seguidos. Es un
          desastre.
        </li>
        <li>
          <strong>Subestimar los burpee broad jumps.</strong> 80 metros de burpees con salto largo,
          en la estación 4, con 3 km de carrera y 3 estaciones encima. Si no los entrenaste
          específicamente, tu ritmo cae ahí.
        </li>
        <li>
          <strong>No simular fatiga acumulada.</strong> Cada estación en aislamiento es manejable. El
          problema es hacerlas después de correr, una tras otra.
        </li>
      </ul>

      <h2>La estructura básica de un plan de preparación</h2>

      <p>Un plan de 12 semanas para tu primer Hyrox tiene tres fases:</p>

      <h3>Fase 1: Base aeróbica y técnica (semanas 1-4)</h3>

      <p>
        El objetivo de esta fase es construir el motor. La mayor parte del tiempo de carrera en Hyrox
        es running — alrededor del 60% del tiempo total. Si tu running es débil, todo lo demás sufre.
      </p>

      <ul>
        <li>
          3-4 sesiones de running por semana (2 fáciles, 1 largo, 1 con intervalos suaves)
        </li>
        <li>
          2 sesiones de trabajo funcional: enfocate en aprender la técnica de cada estación — SkiErg,
          remo, sled work, farmers carry
        </li>
        <li>Sin tiempo límite. Solo moverte.</li>
      </ul>

      <h3>Fase 2: Trabajo específico por estación (semanas 5-9)</h3>

      <p>
        Ahora empezás a entrenar las estaciones con los pesos de competencia (o cercanos) y a
        combinar running + estación en la misma sesión.
      </p>

      <ul>
        <li>
          1 sesión por semana de simulacro parcial: corre 1 km → hacé una estación → corre 1 km →
          hacé otra estación. No toda la carrera, pero sí la dinámica.
        </li>
        <li>Identificá tus 2 estaciones más débiles y dedicales sesiones extra.</li>
        <li>Seguí con el running. No lo abandones en esta fase.</li>
      </ul>

      <h3>Fase 3: Simulacros completos y taper (semanas 10-12)</h3>

      <ul>
        <li>
          Semana 10-11: 1 o 2 simulacros completos de la carrera (o casi completos). Vas a descubrir
          en qué momento exacto tu ritmo baja — esa info vale oro.
        </li>
        <li>
          Semana 12 (la semana de la carrera): reducí el volumen a la mitad. Mantené intensidad pero
          no te canses. Llegá fresco.
        </li>
      </ul>

      <h2>Las estaciones que más te van a costar</h2>

      <p>
        Basado en los datos de resultados de miles de atletas, estas son las estaciones donde más
        atletas pierden tiempo:
      </p>

      <ul>
        <li>
          <strong>Wall Balls (estación 8):</strong> La última. Con las piernas quemadas. 75 o 100
          repeticiones seguidas. Muchos atletas que nunca entrenaron wall balls específicamente se
          detienen varias veces acá y pierden 3-5 minutos.
        </li>
        <li>
          <strong>Burpee Broad Jumps (estación 4):</strong> 80 metros suena poco. Con fatiga
          acumulada es traicionero. El error más común es salir a full y frenar a los 40 metros.
        </li>
        <li>
          <strong>Lunges (estación 7):</strong> 100 metros de estocadas caminando. Los cuádriceps
          llegan a esta estación ya exigidos. Si no entrenaste el volumen de estocadas, duelen mucho
          más de lo esperado.
        </li>
      </ul>

      <h2>¿Necesito un entrenador?</h2>

      <p>No es obligatorio, pero hace una diferencia enorme. Un coach que entiende Hyrox puede:</p>

      <ul>
        <li>Diagnosticar tus debilidades y ajustar el plan a ellas</li>
        <li>
          Corregirte la técnica en las estaciones antes de que la practiques mal durante semanas
        </li>
        <li>Diseñar los simulacros con la carga correcta para tu nivel</li>
        <li>Ayudarte a definir el pace strategy para tu carrera</li>
      </ul>

      <p>
        Si tenés un entrenador personal que trabaja con atletas funcionales, compartile esta guía.
        Blox es una plataforma pensada para que entrenadores puedan asignarte un plan específico,
        seguir tu progresión y darte feedback — todo en un solo lugar.
      </p>

      <h2>Qué llevarte el día de la carrera</h2>

      <p>Para tu primer Hyrox, lo simple funciona. No necesitás equipo especial:</p>

      <ul>
        <li>
          <strong>Calzado:</strong> Una zapatilla de running está bien. Muchos atletas usan
          &quot;hybrid shoes&quot; que sirven para correr y para las estaciones, pero no son
          obligatorias.
        </li>
        <li>
          <strong>Tiza (chalk):</strong> Muy recomendada para el farmers carry y el sled pull. Se
          puede llevar en un pequeño bolso y aplicarla antes de esas estaciones.
        </li>
        <li>
          <strong>Ropa cómoda:</strong> Nada técnico ni especial. Ropa que ya usaste en
          entrenamiento.
        </li>
        <li>
          <strong>Hidratación:</strong> Hay puestos de agua en el venue, pero llevá tu bidón igual.
        </li>
        <li>
          <strong>Comida pre-race:</strong> Lo que ya probaste antes de entrenar. No experimentes con
          comida nueva el día de la carrera.
        </li>
      </ul>

      <h2>El mindset del primer Hyrox</h2>

      <p>
        Tu primer Hyrox no es para ganar. Es para terminar, aprender y saber dónde mejorar. La
        mayoría de los atletas sale del primer Hyrox con ganas de volver — no porque fue perfecto,
        sino porque ven exactamente qué tienen que trabajar.
      </p>

      <blockquote>
        El finish line de tu primer Hyrox es el punto de partida del segundo. No es el destino.
      </blockquote>

      <p>
        Llevate esa perspectiva a la largada y vas a disfrutarlo mucho más. Corré tu carrera, no la
        del de al lado.
      </p>

      <h2>Próximo paso</h2>

      <p>
        Si todavía no tenés fecha de carrera, revisá el calendario en hyrox.com. Si estás en
        Argentina, <strong>Hyrox Buenos Aires 2026 es el 13 de junio en La Rural</strong> — la
        primera edición en el país. Si ya tenés fecha, la pregunta es: ¿tenés un plan de
        entrenamiento y alguien que te lleve la progresión?
      </p>

      <p>Eso es exactamente para lo que existe Blox.</p>
    </BlogArticleLayout>
  )
}
