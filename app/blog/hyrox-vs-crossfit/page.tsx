import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Hyrox vs CrossFit: diferencias, qué transfiere y qué no',
  description:
    'Dos deportes de fitness funcional que parecen similares pero se entrenan diferente. Si hacés CrossFit y querés hacer Hyrox (o al revés), esto es lo que necesitás saber.',
  tag: 'Entrenamiento',
  date: '2026-06-01',
  dateLabel: '1 de junio, 2026',
  readTime: '8 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'hyrox vs crossfit',
    'diferencias hyrox crossfit',
    'crossfit para hyrox',
    'hyrox para atletas de crossfit',
    'fitness funcional competencia',
    'hyrox o crossfit cuál elegir',
    'crossfit transfiere a hyrox',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/hyrox-vs-crossfit' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function HyroxVsCrossfitPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Si llevás un tiempo en el mundo del fitness funcional, en algún momento alguien te preguntó —
        o te preguntaste vos mismo — qué es mejor: Hyrox o CrossFit. La respuesta corta es que no
        son comparables de esa forma. Son deportes distintos con objetivos distintos. Pero sí tienen
        suficiente superposición como para que los atletas de uno se acerquen al otro, y entender qué
        transfiere y qué no puede ahorrarte semanas de preparación mal dirigida.
      </p>

      <p>
        Esta guía es para atletas de CrossFit que están considerando hacer Hyrox, para atletas de
        Hyrox que quieren entender de dónde viene la gente que compite a su lado, y para entrenadores
        que trabajan con ambos perfiles.
      </p>

      <h2>La diferencia fundamental: predictibilidad vs variedad</h2>

      <p>El contraste más importante entre Hyrox y CrossFit no es físico — es filosófico.</p>

      <p>
        CrossFit se construye sobre la variedad constantemente variada. El WOD cambia cada día. Las
        competencias tienen workouts sorpresa que los atletas descubren pocas horas antes (o en el
        momento). El objetivo declarado es prepararte para lo desconocido — la famosa
        &quot;preparación para cualquier contingencia física&quot;.
      </p>

      <p>
        Hyrox es lo opuesto. El formato es idéntico en cada evento del mundo: 8 rondas de 1 km de
        carrera seguidas de una estación funcional, siempre en el mismo orden, siempre con los mismos
        pesos. Sabés exactamente qué vas a hacer antes de inscribirte. La variación entre eventos es
        básicamente cero.
      </p>

      <p>
        Eso cambia radicalmente cómo entrenás. En CrossFit, la versatilidad es el punto. En Hyrox,
        la especificidad es el punto.
      </p>

      <h2>Comparativa rápida</h2>

      <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>Aspecto</th>
            <th>CrossFit</th>
            <th>Hyrox</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Formato de competencia</td>
            <td>Variable, sorpresa</td>
            <td>Fijo, predecible</td>
          </tr>
          <tr>
            <td>Duración típica</td>
            <td>Varios workouts, 1-3 días</td>
            <td>60–130 min continuos</td>
          </tr>
          <tr>
            <td>Barras olímpicas</td>
            <td>Sí (snatch, clean &amp; jerk)</td>
            <td>No</td>
          </tr>
          <tr>
            <td>Running</td>
            <td>Presente pero no central</td>
            <td>~60% del tiempo total</td>
          </tr>
          <tr>
            <td>Gimnasia</td>
            <td>Sí</td>
            <td>No</td>
          </tr>
          <tr>
            <td>¿Necesitás clasificar?</td>
            <td>Según nivel del evento</td>
            <td>No, cualquiera puede</td>
          </tr>
          <tr>
            <td>Equipamiento</td>
            <td>Barras, anillas, cajones</td>
            <td>Sled, SkiErg, remo, pelota</td>
          </tr>
          <tr>
            <td>Resultados globales</td>
            <td>Parcial (Open Rankings)</td>
            <td>Total (mismo formato mundial)</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>Qué transfiere perfectamente de CrossFit a Hyrox</h2>

      <p>
        Si venís del CrossFit, llegás a Hyrox con ventajas reales. No tenés que empezar de cero.
        Estos son los elementos que se transfieren directamente:
      </p>

      <h3>Capacidad de trabajo bajo fatiga</h3>

      <p>
        Hyrox es esencialmente un test de capacidad de trabajo sostenida durante 60 a 120 minutos.
        Los atletas de CrossFit están acostumbrados a trabajar duro cuando el cuerpo ya está quemado —
        eso es exactamente lo que requiere la segunda mitad de un Hyrox. Tu tolerancia al lactato, tu
        capacidad de mantener la técnica bajo fatiga y tu experiencia gestionando el dolor son activos
        directos.
      </p>

      <h3>Fuerza funcional base</h3>

      <p>
        Las estaciones de Hyrox no requieren técnica olímpica, pero sí requieren fuerza funcional
        real. Si hacés CrossFit con regularidad, el Sled Push (152 kg), el Farmers Carry (2x24 kg) y
        las Wall Balls (9 kg) no van a ser un shock de carga. La fuerza de tronco que construiste en
        CrossFit también ayuda en el Sled Pull y en mantener la postura durante los lunges.
      </p>

      <h3>Experiencia en formato de competencia</h3>

      <p>
        Saber cómo manejarte en un venue de competencia, controlar los nervios pre-largada, mantener
        el ritmo cuando hay gente mirando — todo eso se transfiere. Los atletas que nunca compitieron
        en nada a veces se sorprenden con cuánto les afecta el ambiente.
      </p>

      <h3>Remo (RowErg)</h3>

      <p>
        Si hacés CrossFit en un box equipado, probablemente remaste. La técnica y el acondicionamiento
        en el RowErg se transfieren directamente a la estación 5 de Hyrox. Los splits que manejás en
        entrenamiento van a ser similares a los de la carrera.
      </p>

      <h2>Qué NO transfiere de CrossFit a Hyrox</h2>

      <p>
        Acá es donde los atletas de CrossFit suelen llevarse la sorpresa. Hay cosas que no
        transfieren, o que incluso pueden jugarte en contra:
      </p>

      <h3>El running</h3>

      <p>
        Este es el gap más grande y más subestimado. En CrossFit, el running aparece en algunos WODs
        pero rara vez es el foco principal del entrenamiento. En Hyrox, correr 8 km representa
        aproximadamente el 60% del tiempo total de carrera. Y no es running descansado — cada
        kilómetro llega después de una estación intensa.
      </p>

      <p>
        Los atletas de CrossFit que no tienen base de running sólida suelen explotarse en la segunda
        mitad de Hyrox aunque su condición en las estaciones sea excelente. El pace de 1 km cae 30-60
        segundos en la segunda mitad y el tiempo total se resiente.
      </p>

      <p>
        <strong>Qué hacer:</strong> Sumar volumen de running a tu entrenamiento regular al menos 8-12
        semanas antes del evento. Runs largos a ritmo conversacional + intervalos de 1 km al pace que
        querés mantener en carrera.
      </p>

      <h3>SkiErg</h3>

      <p>
        La mayoría de los boxes no tienen SkiErg. La estación 1 de Hyrox son 1.000 metros en este
        aparato. La mecánica de jalón hacia abajo con doble brazo más la conexión de caderas activa
        músculos que el CrossFit tradicional no enfatiza tanto. Si nunca usaste un SkiErg, los
        primeros metros en competencia van a ser raros.
      </p>

      <p>
        <strong>Qué hacer:</strong> Buscar un gym con SkiErg en tu ciudad y dedicarle 2-3 sesiones
        específicas antes del evento. Si no encontrás, lat pulldowns con banda o cable son el
        sustituto más cercano para la mecánica de jalón.
      </p>

      <h3>Los burpee broad jumps</h3>

      <p>
        CrossFit usa burpees estándar. Hyrox usa burpee broad jumps: desde la posición de plancha,
        hacés el push-up, parás de pie y saltás lo más lejos posible hacia adelante con ambos pies
        juntos, cayendo y bajando directo al suelo para repetir. La distancia que cubrís es lo que
        mide la estación — 80 metros.
      </p>

      <p>
        La dinámica del salto largo hace que el patrón sea diferente al burpee de CrossFit. Si no lo
        entrenaste específicamente, vas a sentir los cuádriceps y los gemelos de una forma que no
        esperabas.
      </p>

      <h3>El sled (trineo)</h3>

      <p>
        Hay boxes que tienen trineo, pero muchos no. Y la especificidad del Sled Push y Sled Pull de
        Hyrox — la posición del cuerpo, el agarre, la distribución del peso — requiere práctica.
        152 kg de push puede parecer mucho si nunca lo entrenaste, aunque tengas fuerza suficiente en
        el papel.
      </p>

      <h2>Qué transfiere de Hyrox a CrossFit</h2>

      <p>
        La pregunta inversa también es válida, especialmente para atletas de Hyrox que quieren probar
        CrossFit:
      </p>

      <ul>
        <li>
          <strong>Base aeróbica:</strong> El volumen de running de un atleta de Hyrox bien entrenado
          es superior a la mayoría de los atletas de CrossFit. Eso ayuda en WODs con componente
          aeróbico alto.
        </li>
        <li>
          <strong>Tolerancia al trabajo de resistencia:</strong> La capacidad de sostener esfuerzo
          durante 60-90 minutos continuos se transfiere a cualquier formato de competencia.
        </li>
        <li>
          <strong>Lo que no transfiere:</strong> Barras olímpicas (snatch, clean &amp; jerk),
          movimientos de gimnasia (muscle-ups, handstand push-ups, kipping), y la velocidad explosiva
          en workouts cortos. Los atletas de Hyrox suelen ser excelentes en los workouts largos de
          CrossFit y más limitados en los cortos e intensos.
        </li>
      </ul>

      <h2>¿Cuál elegir si estás empezando?</h2>

      <p>
        Si estás pensando en empezar en el fitness competitivo y no tenés historia en ninguno de los
        dos, estas preguntas te ayudan a decidir:
      </p>

      <ul>
        <li>
          <strong>¿Te gusta la variedad y la sorpresa?</strong> CrossFit. El WOD diferente cada día
          es una ventaja si la monotonía te mata.
        </li>
        <li>
          <strong>¿Preferís un objetivo claro y medible?</strong> Hyrox. La misma carrera, mejor
          tiempo. La progresión es linear y comparativa.
        </li>
        <li>
          <strong>¿Tenés un box cerca?</strong> CrossFit tiene más infraestructura en LATAM. Los gyms
          con sled y SkiErg para Hyrox son menos, aunque están creciendo.
        </li>
        <li>
          <strong>¿Querés competir globalmente con datos comparables?</strong> Hyrox. El mismo
          formato en todo el mundo hace que tu 1:20 en Buenos Aires sea directamente comparable a un
          1:20 en Berlín.
        </li>
        <li>
          <strong>¿Tenés menos tiempo para entrenar?</strong> Hyrox puede ser más específico con
          menos horas, porque sabés exactamente qué entrenar.
        </li>
      </ul>

      <h2>El atleta que puede hacer los dos</h2>

      <p>
        En la práctica, muchos atletas de alto nivel hacen los dos. El CrossFit construye una base
        atlética amplísima. Hyrox la aplica en un formato específico y medible. Entrenadores que
        trabajamos con atletas funcionales vemos cada vez más perfiles &quot;híbridos&quot; que usan
        CrossFit como base general y se preparan para uno o dos Hyrox por temporada como objetivo de
        rendimiento concreto.
      </p>

      <p>
        Si sos entrenador y trabajás con atletas de CrossFit que quieren hacer Hyrox, el ajuste
        principal en el programa es claro: sumar volumen de running, agregar sesiones específicas de
        SkiErg y sled, y hacer simulacros que combinen correr + estación bajo fatiga acumulada. El
        resto de la base ya está.
      </p>

      <blockquote>
        CrossFit te hace un atleta más completo. Hyrox te da un número que podés mejorar. Los dos
        tienen su lugar.
      </blockquote>
    </BlogArticleLayout>
  )
}
