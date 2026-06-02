import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: '¿Qué es Hyrox? La guía completa para entender el deporte que está conquistando LATAM',
  description:
    '8 kilómetros de carrera, 8 estaciones funcionales, un solo formato en todo el mundo. Todo lo que necesitás saber sobre Hyrox antes de tu primera carrera.',
  tag: 'Hyrox',
  date: '2026-06-01',
  dateLabel: '1 de junio, 2026',
  readTime: '7 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'qué es hyrox',
    'hyrox en español',
    'hyrox argentina',
    'competencia fitness funcional',
    'hyrox para principiantes latam',
    'cómo funciona hyrox',
    'hyrox estaciones',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/que-es-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function QueEsHyroxPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Si en los últimos meses empezaste a ver publicaciones sobre Hyrox en tu feed, escuchaste que
        alguien de tu box va a competir, o simplemente te apareció un resultado de &quot;Hyrox Buenos
        Aires 2026&quot; en Google, no estás solo. Hyrox es uno de los formatos de competencia
        fitness de más rápido crecimiento en el mundo — y finalmente está llegando con fuerza a
        Argentina y LATAM.
      </p>

      <p>
        Esta guía responde todo desde cero: qué es, cómo funciona, qué nivel necesitás para
        participar y por qué tantos atletas funcionales se están enganchando.
      </p>

      <h2>¿Qué es Hyrox exactamente?</h2>

      <p>
        Hyrox (estilizado como HYROX) es una competencia de fitness indoor que combina carrera con
        estaciones de ejercicio funcional. El formato es siempre el mismo, en cualquier ciudad del
        mundo:
      </p>

      <div className="highlight-box">
        <p>
          <strong>El formato Hyrox:</strong> 8 rondas de 1 km de carrera, cada una seguida de una
          estación de trabajo funcional. En total: 8 km de carrera + 8 estaciones. Tiempo promedio de
          finalización: 60 a 120 minutos.
        </p>
      </div>

      <p>
        Lo que hace único a Hyrox es que el formato es completamente estandarizado. La misma carrera
        que se corre en Manchester se corre en Buenos Aires, con los mismos pesos, las mismas
        distancias y el mismo orden de estaciones. Eso permite comparar resultados globalmente — algo
        impensado en otros formatos de fitness competitivo.
      </p>

      <h2>Las 8 estaciones de Hyrox</h2>

      <p>Cada vuelta de 1 km termina en una de estas estaciones, siempre en este orden:</p>

      <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Estación</th>
            <th>Hombres Open</th>
            <th>Mujeres Open</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>SkiErg</td>
            <td colSpan={2}>1.000 m</td>
          </tr>
          <tr>
            <td>2</td>
            <td>Sled Push</td>
            <td>152 kg / 50 m</td>
            <td>102 kg / 50 m</td>
          </tr>
          <tr>
            <td>3</td>
            <td>Sled Pull</td>
            <td>103 kg / 50 m</td>
            <td>78 kg / 50 m</td>
          </tr>
          <tr>
            <td>4</td>
            <td>Burpee Broad Jumps</td>
            <td colSpan={2}>80 m</td>
          </tr>
          <tr>
            <td>5</td>
            <td>Rowing (remo)</td>
            <td colSpan={2}>1.000 m</td>
          </tr>
          <tr>
            <td>6</td>
            <td>Farmers Carry</td>
            <td>2x24 kg / 200 m</td>
            <td>2x16 kg / 200 m</td>
          </tr>
          <tr>
            <td>7</td>
            <td>Lunges</td>
            <td colSpan={2}>100 m</td>
          </tr>
          <tr>
            <td>8</td>
            <td>Wall Balls</td>
            <td>9 kg / 100 reps</td>
            <td>6 kg / 75 reps</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>¿Quién puede competir en Hyrox?</h2>

      <p>
        Esta es la parte que más sorprende a quienes escuchan sobre Hyrox por primera vez:{' '}
        <strong>no hay requisito de clasificación</strong>. Cualquier persona puede inscribirse y
        competir. No importa si nunca corriste una carrera ni si nunca empujaste un trineo. Hyrox se
        define a sí mismo como &quot;un deporte para todos&quot;.
      </p>

      <p>
        Eso no significa que sea fácil. Significa que el formato admite todos los niveles. Los
        atletas elite y los recreativos corren en la misma carrera, pero en distintas olas horarias
        (waves) y divisiones.
      </p>

      <h2>Divisiones de competencia</h2>

      <p>Hyrox organiza a los atletas en varias categorías:</p>

      <ul>
        <li>
          <strong>Open (individual):</strong> La división más popular. Hombres y mujeres por
          separado. Los pesos son los de la tabla de arriba.
        </li>
        <li>
          <strong>Pro (individual):</strong> Mismo formato, pero el Farmers Carry tiene carga extra
          (2x32 kg hombres, 2x24 kg mujeres). Para atletas competitivos.
        </li>
        <li>
          <strong>Doubles:</strong> Dos atletas compiten juntos, alternando en las estaciones y
          corriendo los 1 km juntos.
        </li>
        <li>
          <strong>Relay (4 personas):</strong> Cuatro atletas se dividen las 8 estaciones.
        </li>
        <li>
          <strong>Grupos de edad:</strong> Desde 16-24 hasta 70+. Los rankings se calculan dentro de
          tu franja etaria.
        </li>
      </ul>

      <h2>¿Cómo se diferencia Hyrox de CrossFit?</h2>

      <p>
        Es la pregunta que más se repite. La diferencia principal es la predictibilidad: en CrossFit,
        el WOD cambia cada día y las competencias tienen workouts sorpresa. En Hyrox, el formato es
        siempre idéntico. Sabés exactamente qué vas a hacer, cuánto vas a cargar y en qué orden.
      </p>

      <p>
        Eso cambia completamente cómo entrenás. Con Hyrox podés periodizar tu preparación de forma
        muy específica: mejorar tu pace en los 1 km, trabajar tus estaciones débiles, simular la
        carrera completa en entrenamiento. Hay menos azar, más estrategia.
      </p>

      <p>
        Dicho eso, los atletas de CrossFit tienen una base excelente para Hyrox. La fuerza funcional,
        la capacidad de trabajo y la tolerancia a la fatiga acumulada son transferibles. Lo que muchos
        descubren es que necesitan sumar volumen aeróbico específico y aprender a manejar el ritmo de
        carrera bajo fatiga.
      </p>

      <h2>¿Dónde se hace Hyrox?</h2>

      <p>
        En la temporada 2025/2026, Hyrox tiene más de 70 eventos en 30+ países. Europa concentra la
        mayor cantidad de carreras, pero el crecimiento en LATAM es notable. Para 2026 ya hay fechas
        confirmadas en:
      </p>

      <ul>
        <li>
          <strong>Buenos Aires, Argentina</strong> — 13 de junio de 2026 en La Rural
        </li>
        <li>São Paulo, Brasil — abril 2026</li>
        <li>Cancún, México — enero 2026</li>
        <li>Guadalajara, México</li>
        <li>Monterrey, México</li>
        <li>Puebla, México</li>
        <li>Ciudad de México</li>
        <li>Acapulco, México</li>
        <li>Río de Janeiro, Brasil</li>
        <li>Fortaleza, Brasil</li>
      </ul>

      <h2>¿Qué nivel necesito para largarme?</h2>

      <p>
        Una referencia útil: si podés correr 8 km sin parar a un ritmo cómodo (aunque sea lento) y
        tenés alguna base de ejercicio funcional — no necesita ser CrossFit, puede ser gym
        tradicional — estás en condiciones de completar Hyrox. Terminar la carrera ya es un logro.
      </p>

      <p>
        Los tiempos promedio en la división Open masculino son alrededor de 1 hora 23 minutos. Las
        mujeres Open promedian 1 hora 31 minutos. Pero hay miles de atletas que terminan por encima
        de las 2 horas, y eso también cuenta.
      </p>

      <blockquote>
        &quot;El objetivo de tu primer Hyrox no es ganar. Es cruzar la línea de llegada entendiendo
        exactamente qué necesitás mejorar para el próximo.&quot;
      </blockquote>

      <h2>¿Por qué Hyrox está creciendo tan fuerte?</h2>

      <p>
        Hay varios factores que se combinan. El formato estandarizado crea comunidad global — podés
        comparar tu tiempo contra alguien de Berlín o de Tokio. La accesibilidad (no necesitás
        clasificar, podés competir en duplas o relay) baja la barrera de entrada. Y el componente
        social — las fotos en el venue, el ambiente de carrera, los grupos de entrenamiento — genera
        pertenencia.
      </p>

      <p>
        Para los entrenadores personales y coaches de fitness funcional, Hyrox abre un nicho muy
        concreto: atletas que quieren prepararse específicamente para estas competencias. Es un
        objetivo claro, con fecha y formato definido — exactamente el tipo de motivación que mejor
        funciona para la adherencia al entrenamiento.
      </p>

      <h2>¿Cómo empezar a entrenar para Hyrox?</h2>

      <p>
        Si tenés un entrenador, compartile esta guía y planifiquen juntos. Un bloque de 8 a 12
        semanas de preparación específica es suficiente para un primer Hyrox si ya tenés base fitness.
        Si estás empezando desde cero, apuntá a 16-20 semanas.
      </p>

      <p>
        Lo más importante en las primeras semanas: construí tu base de running. La carrera es el 60%
        del tiempo total de la carrera. Los atletas que se concentran solo en las estaciones y
        descuidan el pace de 1 km suelen explotar en la segunda mitad.
      </p>

      <p>
        En el blog de Blox vamos a ir publicando guías de entrenamiento específicas para cada
        estación, planes de preparación y análisis de resultados de eventos LATAM. Seguí las
        publicaciones para no perderte nada.
      </p>
    </BlogArticleLayout>
  )
}
