import type { Metadata } from 'next'
import { BlogArticleLayout } from '@/components/blog-article-layout'

const meta = {
  title: 'Las 8 estaciones de Hyrox: guía técnica completa',
  description:
    'Cómo ejecutar correctamente cada una de las 8 estaciones de Hyrox. Técnica, errores más comunes, pesos por división y cómo entrenarlo antes de tu carrera.',
  tag: 'Entrenamiento',
  date: '2026-06-01',
  dateLabel: '1 de junio, 2026',
  readTime: '11 min de lectura',
}

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
  keywords: [
    'estaciones hyrox',
    'hyrox 8 estaciones',
    'cómo hacer hyrox',
    'técnica hyrox estaciones',
    'skierg hyrox',
    'sled push hyrox',
    'wall balls hyrox',
    'hyrox guía técnica español',
  ],
  alternates: { canonical: 'https://www.getblox.io/blog/las-8-estaciones-de-hyrox' },
  openGraph: {
    title: meta.title,
    description: meta.description,
    type: 'article',
    locale: 'es_AR',
  },
}

export default function Las8EstacionesPage() {
  return (
    <BlogArticleLayout meta={meta}>
      <p>
        Hyrox tiene una ventaja única sobre casi cualquier otro formato de competencia fitness: podés
        practicar exactamente lo que vas a hacer en carrera. Las 8 estaciones son siempre las mismas,
        en el mismo orden, con los mismos pesos. No hay sorpresas.
      </p>

      <p>
        Eso significa que si llegás a la línea de salida habiendo entrenado cada estación con buena
        técnica y sabiendo cómo vas a ejecutarla bajo fatiga, ya ganaste la mitad de la batalla. Esta
        guía cubre las 8 estaciones en orden: qué son, cómo se hacen bien, qué errores arruinan el
        tiempo y cómo entrenarlas.
      </p>

      <div className="highlight-box">
        <p>
          <strong>El formato:</strong> 1 km de carrera → Estación 1 → 1 km de carrera → Estación 2 →
          ... → 1 km de carrera → Estación 8. Total: 8 km de carrera + 8 estaciones.
        </p>
      </div>

      <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Estación</th>
            <th>Open Hombres</th>
            <th>Open Mujeres</th>
            <th>Pro Diferencia</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>1</td>
            <td>SkiErg</td>
            <td>1.000 m</td>
            <td>1.000 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>2</td>
            <td>Sled Push</td>
            <td>152 kg / 50 m</td>
            <td>102 kg / 50 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>3</td>
            <td>Sled Pull</td>
            <td>103 kg / 50 m</td>
            <td>78 kg / 50 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>4</td>
            <td>Burpee Broad Jumps</td>
            <td>80 m</td>
            <td>80 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>5</td>
            <td>Rowing (RowErg)</td>
            <td>1.000 m</td>
            <td>1.000 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>6</td>
            <td>Farmers Carry</td>
            <td>2x24 kg / 200 m</td>
            <td>2x16 kg / 200 m</td>
            <td>+8 kg c/mano</td>
          </tr>
          <tr>
            <td>7</td>
            <td>Lunges</td>
            <td>100 m</td>
            <td>100 m</td>
            <td>—</td>
          </tr>
          <tr>
            <td>8</td>
            <td>Wall Balls</td>
            <td>9 kg / 100 reps</td>
            <td>6 kg / 75 reps</td>
            <td>—</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>Estación 1 — SkiErg (1.000 m)</h2>

      <p>
        El SkiErg es la máquina de Concept2 que simula el movimiento del esquí nórdico de fondo. Dos
        manijas que jalás hacia abajo mientras conectás caderas y rodillas en un movimiento
        coordinado. La estación 1 son 1.000 metros en esta máquina.
      </p>

      <p>
        <strong>Técnica correcta:</strong> Arrancás de pie, con los brazos extendidos arriba
        sujetando las manijas. El tirón empieza con las caderas — primero inclinás el torso levemente
        hacia adelante mientras jalás los brazos hacia abajo. Las manos bajan hasta la cadera o el
        muslo. Después extendés y volvés a la posición inicial. El error clásico es usar solo los
        brazos sin conectar el tronco y las caderas — eso agota los hombros mucho más rápido.
      </p>

      <p>
        <strong>Ritmo recomendado:</strong> Para la mayoría de los atletas Open, un pace de
        2:00–2:20 min/500m es sostenible y eficiente. No arranques demasiado rápido — es la primera
        estación pero hay otras 7 por delante.
      </p>

      <p>
        <strong>Error más común:</strong> Agarrar las manijas demasiado fuerte. Relajá el agarre y
        dejá que los guantes o la palma hagan el trabajo. Apretar los puños cansa los antebrazos
        innecesariamente.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Sesiones de 3-5 x 500 m con 2-3 min de descanso, o
        intervalos largos de 1.000 m al pace objetivo. Si no tenés SkiErg cerca, lat pulldowns con
        banda o cable son el sustituto más cercano para la mecánica de jalón.
      </p>

      <h2>Estación 2 — Sled Push (50 m)</h2>

      <p>
        El trineo de empuje (Sled Push) es uno de los íconos visuales de Hyrox. Un trineo cargado con
        discos que empujás 50 metros por una pista. 152 kg para hombres Open, 102 kg para mujeres
        Open.
      </p>

      <p>
        <strong>Técnica correcta:</strong> La posición de empuje es todo. Los brazos casi
        completamente extendidos, torso inclinado hacia adelante a unos 45 grados, caderas bajas. Los
        pies hacen pasos cortos y rápidos — no largos. El empuje viene de las piernas, no de los
        brazos. Si tus rodillas se doblan mucho hacia atrás o tu cadera sube demasiado, perdés fuerza
        de transmisión.
      </p>

      <p>
        <strong>El giro:</strong> Al llegar a los 25 metros, girás el trineo 180 grados y empujás de
        vuelta. El giro es un momento de recuperación — no lo apures, hacelo con control para no
        perder la posición y volver a empujar bien.
      </p>

      <p>
        <strong>Error más común:</strong> Bajar la cabeza y mirar el suelo. Eso cierra el pecho y
        afecta la transmisión de fuerza. Mirá hacia adelante, al trineo o al horizonte.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Si tu gym tiene sled, hacé series de 25-50 m con el peso de
        competencia o más. Si no tenés acceso a un trineo, sentadillas búlgaras y empujes de cadera
        con carga son los mejores sustitutos para la fuerza específica de este movimiento.
      </p>

      <h2>Estación 3 — Sled Pull (50 m)</h2>

      <p>
        Inmediatamente después del push viene el pull. El trineo ahora lo arrastrás hacia vos desde
        una soga o cuerda, de espaldas o caminando de lado hacia atrás. 103 kg para hombres, 78 kg
        para mujeres.
      </p>

      <p>
        <strong>Técnica correcta:</strong> Tomás la soga con ambas manos y caminás hacia atrás
        tirando del trineo. La clave es no doblar la espalda — mantener el tronco firme y dejar que
        las piernas hagan el trabajo. Pasos cortos y continuos. La soga tiene que estar tensa en todo
        momento — si se afloja, perdiste el ritmo.
      </p>

      <p>
        <strong>Error más común:</strong> Tirar solo con los brazos. Eso agota el bíceps y los
        antebrazos rápido. El movimiento correcto es una extensión de cadera y piernas mientras los
        brazos mantienen la tensión.
      </p>

      <p>
        <strong>Diferencia con el Push:</strong> La mayoría de los atletas encuentra el Sled Pull más
        difícil que el Push, especialmente en el agarre. La tiza (chalk) ayuda significativamente en
        esta estación.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Tirones de soga con polea o banda simulan el patrón. Rows
        con barra o mancuernas construyen la fuerza de tirón necesaria. Si tenés acceso a un sled con
        soga, hacé la especificidad completa.
      </p>

      <h2>Estación 4 — Burpee Broad Jumps (80 m)</h2>

      <p>
        Esta es la estación que más atletas subestiman. 80 metros de burpees con salto largo: desde
        pie, bajás al suelo (posición de plancha), hacés el push-up, parás de pie y saltás lo más
        lejos posible hacia adelante con ambos pies juntos. Al caer, inmediatamente volvés al suelo y
        repetís.
      </p>

      <p>
        <strong>Técnica correcta:</strong> El salto tiene que ser horizontal, no vertical. El
        objetivo es cubrir distancia — no altura. Al saltar, llevás los brazos hacia adelante y los
        pies aterrizan juntos lo más lejos posible. La cadencia es clave: bajar, push-up, saltar,
        bajar, push-up, saltar. Sin pausas entre repeticiones.
      </p>

      <p>
        <strong>Pacing crítico:</strong> Esta es la estación donde más atletas explotan. Salís
        demasiado rápido porque al principio se siente fácil, llegás a los 40-50 metros y tenés que
        parar. Calculá cuántos saltos necesitás para cubrir 80 metros a tu largo promedio y distribuí
        el esfuerzo desde el principio.
      </p>

      <p>
        <strong>Error más común:</strong> Hacer el push-up lento o descansar en la posición de
        plancha. Cada segundo que pasás en el suelo es tiempo perdido. El push-up tiene que ser
        rápido — aunque no sea perfecto.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Hacé series de 20-30 metros de burpee broad jumps en tu
        entrenamiento. La técnica del salto largo se puede trabajar por separado con box jumps
        horizontales o saltos en largo sin el burpee.
      </p>

      <h2>Estación 5 — Rowing / RowErg (1.000 m)</h2>

      <p>
        El remo en Concept2 RowErg. 1.000 metros en la máquina de remo estándar. Esta es la estación
        del punto medio — llegás acá con 4 km de carrera y 4 estaciones encima. El ritmo que llevaste
        hasta acá va a determinar qué podés hacer en el remo.
      </p>

      <p>
        <strong>Técnica correcta:</strong> La secuencia es piernas → tronco → brazos al tirar, y
        brazos → tronco → piernas al volver. El impulso viene de las piernas, no de los brazos ni de
        la espalda. Un error muy común es &quot;rocking&quot; excesivo del torso — inclinarse
        demasiado hacia atrás al final del tirón, lo que no aporta potencia y cansa la espalda baja.
      </p>

      <p>
        <strong>Pace objetivo:</strong> Para atletas Open masculinos que apuntan a terminar en
        1:15–1:25, un pace de 2:00–2:15 min/500m en el remo es razonable bajo fatiga acumulada. El
        split en pantalla lo muestra en tiempo cada 500m.
      </p>

      <p>
        <strong>Error más común:</strong> Agarrar el remo demasiado fuerte. Igual que el SkiErg, el
        agarre forzado fatiga los antebrazos. Las manos deben sujetar sin apretar.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> El remo es la estación donde más tiempo podés mejorar con
        práctica específica. Intervalos de 500 m a race pace, rows de 2.000 m para construir base, y
        sesiones de técnica con video son las tres herramientas más efectivas.
      </p>

      <h2>Estación 6 — Farmers Carry (200 m)</h2>

      <p>
        Dos mancuernas o kettlebells, una en cada mano, y caminás 200 metros. Simple en concepto,
        exigente en ejecución. 2x24 kg para hombres Open, 2x16 kg para mujeres Open. División Pro:
        +8 kg por mano.
      </p>

      <p>
        <strong>Técnica correcta:</strong> Hombros hacia atrás y abajo, pecho abierto, cabeza
        neutral. Las pesas van pegadas al cuerpo, no separadas. Pasos firmes y continuos — no
        arrastres los pies. La respiración debe ser controlada: exhalá cada 2-3 pasos, no aguantes la
        respiración.
      </p>

      <p>
        <strong>El giro de vuelta:</strong> Los 200 metros implican un giro en algún punto
        (generalmente en los 100 metros). En el giro, bajá con control, hacé el cambio y volvé a
        levantarte con buena postura. No tires las pesas.
      </p>

      <p>
        <strong>El grip es el limitante real:</strong> La fuerza de agarre se agota antes que los
        brazos o la espalda en la mayoría de los atletas. Si el grip falla, la postura cae y los
        últimos 50 metros se convierten en sufrimiento. La tiza aquí es muy recomendada.
      </p>

      <p>
        <strong>Error más común:</strong> Dejar caer los hombros y encorvarse a medida que el agarre
        se fatiga. Cuando sientas que las pesas te &quot;halan&quot; hacia abajo, es señal de que la
        postura está cediendo.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Farmers carry con el peso de competencia o más pesado.
        Series de 50-100 metros con descanso. Para el grip específicamente: dead hangs en barra y
        holds de mancuernas estáticos de 30-60 segundos.
      </p>

      <h2>Estación 7 — Lunges (100 m)</h2>

      <p>
        100 metros de estocadas caminando. Sin carga adicional — solo tu peso corporal. Pero llegás
        acá con 7 km de carrera, 6 estaciones y los cuádriceps ya muy exigidos por el Sled Push y el
        Farmers Carry.
      </p>

      <p>
        <strong>Técnica correcta:</strong> Paso largo hacia adelante, la rodilla trasera baja casi
        hasta tocar el suelo, la rodilla delantera queda sobre el pie (sin sobrepasar el tobillo).
        Subís empujando desde el talón delantero y avanzás con el pie trasero para la siguiente
        estocada. No des pasos laterales — mantené la línea recta.
      </p>

      <p>
        <strong>Largo del paso:</strong> Los pasos más largos cubren más distancia por repetición,
        pero requieren más fuerza de los cuádriceps. Los pasos cortos son más fáciles pero necesitás
        más repeticiones. En competencia, encontrá tu largo natural y mantenelo.
      </p>

      <p>
        <strong>Error más común:</strong> Doblar el torso hacia adelante cuando los cuádriceps se
        fatigan. Mantené el pecho arriba aunque duela — la postura afecta el reclutamiento muscular y
        la eficiencia del movimiento.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> La especificidad es clave aquí. Hacé series largas de
        lunges: 50-100 metros continuos. La primera vez que hagás 100 metros de lunges sin parar,
        probablemente te sorprendas lo que duelen. Es mejor descubrirlo en entrenamiento que en
        carrera.
      </p>

      <h2>Estación 8 — Wall Balls (100/75 reps)</h2>

      <p>
        La última. 100 repeticiones para hombres Open (pelota de 9 kg), 75 para mujeres (pelota de
        6 kg). Lanzás la pelota hacia una marca en la pared (generalmente a 3 metros de altura para
        hombres, 2.7 para mujeres), la atrapás y bajás en sentadilla, y repetís. Después de 8 km de
        carrera y 7 estaciones.
      </p>

      <p>
        <strong>Técnica correcta:</strong> La sentadilla tiene que llegar a paralelo o por debajo. Si
        el juez de la estación determina que no bajaste suficiente, el rep no cuenta y tenés que
        repetirlo. El lanzamiento sale de la extensión de cadera y rodillas, no del empuje de brazos —
        las piernas generan la potencia, los brazos solo dirigen la pelota. Al atrapar, absorbés con
        los brazos y bajás inmediatamente a la sentadilla — no hay pausa entre atrapar y bajar.
      </p>

      <p>
        <strong>Estrategia de sets:</strong> La mayoría de los atletas no puede hacer 100
        repeticiones sin parar en su primer Hyrox. Planificá tus sets antes de la carrera. Una
        estrategia común es 20-20-20-20-20, o empezar con sets de 15-20 y reducir a medida que
        avanzás. El error es arrancar con sets de 30 y quedarte sin combustible en las últimas 30
        repeticiones.
      </p>

      <p>
        <strong>El descanso entre sets:</strong> Si tenés que parar, hacelo con la pelota en las
        manos — no la tires al suelo. Así el descanso es de 3-5 segundos y retomás sin perder el
        ritmo.
      </p>

      <p>
        <strong>Error más común:</strong> Empujar la pelota solo con los brazos sin usar las piernas.
        Eso agota los hombros y el tríceps rápidamente. La potencia tiene que venir de abajo.
      </p>

      <p>
        <strong>Cómo entrenarlo:</strong> Esta es la estación que más diferencia entre atletas que la
        entrenaron específicamente y los que no. Hacé sets de 20-30 wall balls seguidos de una vuelta
        de carrera para simular la fatiga acumulada. El volumen de entrenamiento acá importa — cuantos
        más reps hagas en el entrenamiento, más fácil se vuelve el cómputo de 75 o 100 en carrera.
      </p>

      <h2>Las estaciones que más tiempo cuestan (y por qué)</h2>

      <p>
        Basado en los datos de splits de miles de atletas, estas son las tres estaciones donde más se
        pierde tiempo relativo:
      </p>

      <ul>
        <li>
          <strong>Wall Balls (8):</strong> La fatiga acumulada hace que muchos atletas paren 3-5
          veces aquí. Cada pausa de 10 segundos son 10 segundos que se van del tiempo final. Con
          entrenamiento específico, esta estación se puede hacer en sets de 20-30 sin parar.
        </li>
        <li>
          <strong>Burpee Broad Jumps (4):</strong> El pacing equivocado puede costar 3 minutos
          comparado con una estrategia bien ejecutada. Salir muy rápido y frenar a los 50 metros es
          el patrón más común.
        </li>
        <li>
          <strong>Sled Pull (3):</strong> El grip falla antes de lo esperado. Los atletas que no
          entrenaron el Sled Pull específicamente pierden 1-2 minutos respecto a su potencial.
        </li>
      </ul>

      <h2>Cómo armar tus sesiones de práctica de estaciones</h2>

      <p>
        La mejor forma de entrenar las estaciones no es hacerlas en aislamiento — es hacerlas después
        de correr, simulando la fatiga de competencia. Un formato práctico:
      </p>

      <ul>
        <li>Corre 1 km a tu pace objetivo de carrera</li>
        <li>Hacé la estación que querés trabajar con el peso de competencia</li>
        <li>Descansá 3-5 minutos</li>
        <li>Repetí 3-4 veces</li>
      </ul>

      <p>
        Esto entrena la conexión neuromuscular de pasar del running a la estación — que es exactamente
        lo que Hyrox requiere. Muchos atletas descubren que sus estaciones &quot;caen&quot;
        significativamente bajo fatiga de carrera, y ese es exactamente el dato que necesitás para
        ajustar tu estrategia.
      </p>

      <blockquote>
        El atleta que llega a Hyrox habiendo simulado cada estación bajo fatiga tiene una ventaja
        enorme sobre el que las entrenó solo en aislamiento. La fatiga acumulada cambia todo.
      </blockquote>

      <p>
        Si trabajás con un entrenador que usa Blox, podés registrar tus tiempos por estación en cada
        simulacro y ver tu progresión semana a semana. Eso te dice exactamente dónde estás mejorando y
        qué necesitás ajustar antes de la carrera.
      </p>
    </BlogArticleLayout>
  )
}
