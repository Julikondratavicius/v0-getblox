import type { Metadata } from 'next'
import Link from 'next/link'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  slug: 'que-es-rpe-carga-entrenamiento',
  title: 'Qué es el RPE y cómo usarlo para calcular la carga de entrenamiento',
  description:
    'El RPE mide qué tan duro sintió una sesión el atleta. Bien usado, ayuda a estimar carga, ajustar rutinas y detectar fatiga sin llenar formularios eternos.',
  tag: 'Metodología',
  date: '2026-07-13',
  dateLabel: '13 de julio, 2026',
  readTime: '6 min de lectura',
  authorName: 'Equipo Blox',
  faq: [
    {
      question: '¿Qué es el RPE en entrenamiento?',
      answer:
        'El RPE es una escala de esfuerzo percibido. Sirve para que el atleta indique qué tan dura sintió una sesión, normalmente del 1 al 10.',
    },
    {
      question: '¿Cómo se calcula la carga con RPE?',
      answer:
        'Una forma práctica es multiplicar la duración de la sesión por el RPE reportado. El resultado no es perfecto, pero permite comparar tendencias de carga semana a semana.',
    },
    {
      question: '¿Blox usa el RPE para diagnosticar lesiones?',
      answer:
        'No. Blox usa el RPE como señal de entrenamiento y bienestar. La interpretación final siempre queda en manos del coach o del cuerpo técnico.',
    },
  ],
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'qué es el RPE',
    'RPE entrenamiento',
    'escala de esfuerzo percibido',
    'carga de entrenamiento RPE',
    'session RPE',
    'seguimiento de carga deportiva',
    'RPE para coaches',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/que-es-rpe-carga-entrenamiento' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function RpeCargaEntrenamientoPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        El RPE es una escala simple para medir qué tan duro sintió una sesión el atleta. En vez de
        depender solo de kilos, kilómetros o minutos, el coach suma una señal subjetiva pero muy útil:
        cómo llegó esa carga al cuerpo real de la persona. Usado con criterio, el RPE ayuda a ajustar
        rutinas, leer fatiga y comparar semanas sin convertir el seguimiento en un formulario eterno.
      </p>

      <p>
        En Blox lo usamos como una señal práctica dentro del seguimiento: el atleta registra cómo se
        sintió, el coach ve la tendencia y decide con más contexto. No es diagnóstico, no reemplaza
        al ojo profesional y no tiene sentido si se lo mira como número aislado.
      </p>

      <h2>¿Qué es el RPE?</h2>

      <p>
        RPE significa “Rate of Perceived Exertion”: escala de esfuerzo percibido. Es una forma de
        preguntarle al atleta qué tan exigente sintió el entrenamiento. En la práctica diaria suele
        usarse del 1 al 10, donde 1 es muy liviano y 10 es esfuerzo máximo.
      </p>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>RPE</th>
              <th>Cómo se siente</th>
              <th>Lectura práctica</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1-2</td>
              <td>Muy liviano</td>
              <td>Entrada en calor, movilidad o recuperación.</td>
            </tr>
            <tr>
              <td>3-4</td>
              <td>Controlado</td>
              <td>Trabajo cómodo, base aeróbica o técnica.</td>
            </tr>
            <tr>
              <td>5-6</td>
              <td>Moderado</td>
              <td>Sesión productiva sin quedar destruido.</td>
            </tr>
            <tr>
              <td>7-8</td>
              <td>Duro</td>
              <td>Bloque exigente, fatiga clara, requiere recuperación.</td>
            </tr>
            <tr>
              <td>9-10</td>
              <td>Muy duro / máximo</td>
              <td>Test, competencia o sesión que no conviene repetir seguido.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>¿Cómo se mide el RPE del 1 al 10?</h2>

      <p>
        Lo más importante es preguntarlo siempre igual y en el momento correcto. Una buena pregunta
        es: “Del 1 al 10, ¿qué tan dura sentiste la sesión completa?”. Conviene registrarlo al final
        del entrenamiento o poco después, cuando el atleta todavía tiene fresca la sensación real.
      </p>

      <p>
        El error común es usar el RPE como examen de carácter. Si el atleta siente que poner 9 es
        “ser débil” o poner 5 es “no entrenar fuerte”, el dato se arruina. El RPE sirve cuando el
        coach deja claro que no está juzgando: está leyendo carga.
      </p>

      <h2>¿Cómo se convierte el RPE en carga de entrenamiento?</h2>

      <p>
        Una forma práctica es multiplicar la duración de la sesión por el RPE reportado. Por ejemplo:
        60 minutos con RPE 7 dan 420 unidades de carga. No es una medición perfecta, pero permite
        ver tendencias y comparar si una semana fue más pesada que otra.
      </p>

      <div className="highlight-box">
        <p>
          <strong>Fórmula simple:</strong> duración de la sesión en minutos × RPE = carga estimada de
          la sesión.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Sesión</th>
              <th>Duración</th>
              <th>RPE</th>
              <th>Carga estimada</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Fuerza técnica</td>
              <td>45 min</td>
              <td>5</td>
              <td>225</td>
            </tr>
            <tr>
              <td>HYROX simulado</td>
              <td>70 min</td>
              <td>8</td>
              <td>560</td>
            </tr>
            <tr>
              <td>Recuperación</td>
              <td>30 min</td>
              <td>3</td>
              <td>90</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p>
        El número importa menos que la tendencia. Si un atleta venía tolerando semanas de 1.500
        unidades y de golpe salta a 2.400, hay una señal. Si el volumen baja pero el RPE sube, también
        hay una señal. Ahí entra el criterio del coach.
      </p>

      <h2>¿Por qué el RPE es más útil que mirar solo kilos o minutos?</h2>

      <p>
        Porque dos atletas pueden hacer la misma rutina y vivirla de manera muy distinta. El peso en
        la barra, el pace o la duración muestran carga externa. El RPE suma carga interna: sueño,
        estrés, fatiga previa, calor, dolor, estado emocional y recuperación acumulada.
      </p>

      <p>
        Esto no significa que el RPE sea “mejor” que los datos objetivos. Significa que completa la
        foto. Para un coach, la pregunta no es solo cuánto hizo el atleta, sino cuánto le costó hacer
        eso hoy.
      </p>

      <h2>¿Cómo registra Blox el RPE?</h2>

      <p>
        En Blox, el atleta puede cargar el RPE al cerrar una sesión desde el celular. El coach no
        tiene que perseguir audios ni revisar planillas: ve el esfuerzo reportado junto con la rutina,
        la asistencia, las notas y el historial de entrenamiento.
      </p>

      <p>
        Ese dato se vuelve más útil cuando se conecta con otras señales del sistema: ausencias,
        molestias, marcas, progresiones y calendario. Por eso el RPE vive cerca de las{' '}
        <Link href="/funcionalidades/alertas-de-bienestar">alertas de bienestar</Link> y del{' '}
        <Link href="/funcionalidades/dashboard-del-coach">dashboard del coach</Link>, no como una
        métrica suelta.
      </p>

      <h2>¿Qué errores conviene evitar al usar RPE?</h2>

      <p>
        El RPE falla cuando se usa sin contexto. No alcanza con mirar un número aislado, retar al
        atleta por ponerlo “muy alto” o comparar personas distintas como si todas sintieran igual. La
        utilidad aparece cuando se mira la tendencia individual y se conversa con el atleta.
      </p>

      <ul>
        <li>No cambiar la escala cada semana.</li>
        <li>No pedir el RPE muchas horas después si el atleta ya no se acuerda bien.</li>
        <li>No usarlo como premio o castigo.</li>
        <li>No sacar conclusiones clínicas desde un solo dato.</li>
        <li>No ignorar un RPE alto repetido si viene con dolor, baja asistencia o mal descanso.</li>
      </ul>

      <h2>¿Cómo se usa el RPE en HYROX, CrossFit o preparación física?</h2>

      <p>
        En deportes con fatiga acumulada, el RPE ayuda a diferenciar una sesión dura pero esperada de
        una señal de sobrecarga. En HYROX, por ejemplo, combinar running, estaciones y fuerza puede
        subir la carga rápido. El RPE permite ajustar antes de que el atleta llegue pasado.
      </p>

      <p>
        Si estás preparando una carrera, el RPE debería leerse junto con el plan: sesiones de running,
        fuerza, simulacros y recuperación. Para profundizar, podés leer las guías de{' '}
        <Link href="/blog/running-para-hyrox">running para HYROX</Link> y{' '}
        <Link href="/blog/recuperacion-para-hyrox">recuperación para HYROX</Link>.
      </p>

      <h2>¿El RPE reemplaza al criterio profesional?</h2>

      <p>
        No. El RPE es una señal, no una sentencia. Sirve para abrir mejores preguntas: por qué una
        sesión se sintió tan pesada, si hace falta bajar carga, si conviene recuperar más o si hay
        algo externo afectando al atleta. La decisión final sigue siendo humana.
      </p>

      <blockquote>
        El RPE no te dice todo. Pero muchas veces te muestra antes que algo cambió.
      </blockquote>

      <h2>Preguntas frecuentes sobre RPE</h2>

      <h3>¿Qué significa RPE?</h3>
      <p>
        Significa escala de esfuerzo percibido. Es la forma en que el atleta puntúa qué tan exigente
        sintió una sesión.
      </p>

      <h3>¿Qué RPE debería tener una sesión normal?</h3>
      <p>
        Depende del objetivo. Una sesión técnica puede estar en 4-6, una sesión exigente en 7-8 y un
        test o competencia en 9-10. Lo importante es que no todo sea máximo.
      </p>

      <h3>¿Blox usa el RPE para alertas?</h3>
      <p>
        Blox puede usar el RPE como una de varias señales de seguimiento. Siempre se interpreta junto
        con asistencia, notas, molestias y contexto del atleta.
      </p>
    </BlogArticleLayout>
  )
}
