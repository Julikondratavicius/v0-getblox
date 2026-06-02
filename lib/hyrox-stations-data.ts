export type Division = {
  label: string
  value: string
}

export type Station = {
  numero: number
  slug: string
  nombre: string
  distancia: string
  descripcionCorta: string
  descripcion: string
  pesos: { division: string; valor: string }[]
  tecnica: string[]
  errorComun: string
  comoEntrenar: string[]
  tipCarrera: string
  musculos: string[]
}

export const stations: Station[] = [
  {
    numero: 1,
    slug: 'skierg',
    nombre: 'SkiErg',
    distancia: '1.000 m',
    descripcionCorta: 'Máquina Concept2 que simula el esquí nórdico. Primer contacto del cuerpo con la carrera.',
    descripcion:
      'El SkiErg es la máquina de Concept2 que simula el movimiento del esquí nórdico de fondo. Dos manijas que jalás hacia abajo mientras conectás caderas y rodillas en un movimiento coordinado. Es la primera estación — llegás acá fresco, pero sentar buen ritmo aquí define el tono de toda la carrera.',
    pesos: [
      { division: 'Open Hombres', valor: '1.000 m' },
      { division: 'Open Mujeres', valor: '1.000 m' },
      { division: 'Pro Hombres', valor: '1.000 m' },
      { division: 'Pro Mujeres', valor: '1.000 m' },
    ],
    tecnica: [
      'Arrancá de pie con los brazos extendidos arriba, sujetando las manijas.',
      'El tirón empieza con las caderas: incliná el torso levemente hacia adelante mientras jalás los brazos hacia abajo.',
      'Las manos bajan hasta la cadera o el muslo, luego extendés y volvés a la posición inicial.',
      'El movimiento es un balanceo fluido de caderas y brazos, no solo brazos.',
      'Relajá el agarre — la palma guía, no aprieta.',
    ],
    errorComun:
      'Usar solo los brazos sin conectar el tronco y las caderas. Eso agota los hombros rápido y genera menos potencia por stroke.',
    comoEntrenar: [
      'Series de 3-5 × 500 m con 2-3 min de descanso.',
      'Intervalos de 1.000 m al pace objetivo de carrera.',
      'Si no tenés SkiErg cerca: lat pulldowns con banda ancha o cable como sustituto de mecánica.',
      'Trabajá el core (planchas, hollow holds) para mejorar la conexión de caderas.',
    ],
    tipCarrera:
      'Pace objetivo 2:00–2:20 min/500m para Open. No arranques a full — es la primera estación pero hay 7 más. Guardá algo.',
    musculos: ['Dorsales', 'Core', 'Hombros', 'Glúteos', 'Isquiotibiales'],
  },
  {
    numero: 2,
    slug: 'sled-push',
    nombre: 'Sled Push',
    distancia: '50 m',
    descripcionCorta: 'Empujás un trineo cargado 50 metros. Fuerza de piernas pura bajo fatiga de carrera.',
    descripcion:
      'El trineo de empuje (Sled Push) es uno de los íconos visuales de Hyrox. Un trineo cargado con discos que empujás 50 metros por una pista. La posición corporal lo es todo: brazos casi extendidos, torso a 45 grados, pasos cortos y potentes. 25 metros de ida + giro + 25 metros de vuelta.',
    pesos: [
      { division: 'Open Hombres', valor: '152 kg / 50 m' },
      { division: 'Open Mujeres', valor: '102 kg / 50 m' },
      { division: 'Pro Hombres', valor: '152 kg / 50 m' },
      { division: 'Pro Mujeres', valor: '102 kg / 50 m' },
    ],
    tecnica: [
      'Brazos casi completamente extendidos, torso inclinado ~45° hacia adelante.',
      'Caderas bajas, línea de empuje horizontal desde los pies hasta el trineo.',
      'Pasos cortos y rápidos — no largos. La potencia viene del suelo, no de la zancada.',
      'El empuje viene de las piernas y glúteos, los brazos solo transmiten.',
      'Al girar en los 25 m: controlá el giro, tomá 2-3 segundos y volvés a posicionarte bien antes de empujar de vuelta.',
    ],
    errorComun:
      'Bajar la cabeza y mirar el suelo. Eso cierra el pecho, curva la espalda y corta la cadena de fuerza. Mirá al frente.',
    comoEntrenar: [
      'Series de 25-50 m con el peso de competencia o 10-20% más pesado.',
      'Si no tenés sled: sentadillas búlgaras con carga + empujes de cadera son el mejor sustituto.',
      'Simulacros de sled push después de 1 km de carrera para entrenar bajo fatiga.',
      'Trabajá la posición de empuje con parejas de manos en pared para internalizar el ángulo.',
    ],
    tipCarrera:
      'El giro en los 25 m es un momento de micro-descanso. No lo apures — usalo para acomodar la postura y respirar una vez antes de empujar de vuelta.',
    musculos: ['Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Core', 'Pantorrillas'],
  },
  {
    numero: 3,
    slug: 'sled-pull',
    nombre: 'Sled Pull',
    distancia: '50 m',
    descripcionCorta: 'Arrastrás el trineo hacia vos con una soga, caminando hacia atrás. El grip es el factor limitante.',
    descripcion:
      'Inmediatamente después del push viene el pull. El trineo ahora lo arrastrás hacia vos desde una soga, caminando de espaldas. La mayoría de los atletas encuentra el Pull más difícil que el Push — el grip falla antes de lo esperado y la fatiga de la estación anterior suma. La tiza (chalk) marca diferencia real acá.',
    pesos: [
      { division: 'Open Hombres', valor: '103 kg / 50 m' },
      { division: 'Open Mujeres', valor: '78 kg / 50 m' },
      { division: 'Pro Hombres', valor: '103 kg / 50 m' },
      { division: 'Pro Mujeres', valor: '78 kg / 50 m' },
    ],
    tecnica: [
      'Tomás la soga con ambas manos y caminás hacia atrás tirando del trineo.',
      'La soga tiene que estar tensa en todo momento — si se afloja, perdiste el ritmo.',
      'El movimiento correcto: extensión de cadera y piernas mientras los brazos mantienen la tensión.',
      'Mantenés el tronco firme y vertical — no te inclinés hacia adelante.',
      'Pasos continuos y controlados, no por empujones.',
    ],
    errorComun:
      'Tirar solo con los brazos. Eso agota el bíceps y los antebrazos en los primeros metros. Las piernas son el motor, los brazos solo transmiten la tensión.',
    comoEntrenar: [
      'Tirones de soga con polea o banda (face pulls con soga) para la mecánica de jalón.',
      'Rows con barra, mancuernas o TRX para construir fuerza de tirón.',
      'Dead hangs en barra y holds estáticos de mancuernas para fortalecer el grip.',
      'Si tenés sled con soga: hacé series específicas de pull antes de push en el mismo entrenamiento.',
    ],
    tipCarrera:
      'Aplicá tiza antes de esta estación si podés. Un grip que falla a los 30 metros cuesta 30-60 segundos extra. Vale cada segundo de preparación.',
    musculos: ['Bíceps', 'Dorsales', 'Trapecios', 'Antebrazo / Grip', 'Glúteos', 'Isquiotibiales'],
  },
  {
    numero: 4,
    slug: 'burpee-broad-jumps',
    nombre: 'Burpee Broad Jumps',
    distancia: '80 m',
    descripcionCorta: 'La estación que más atletas subestiman. 80 metros de burpees con salto largo.',
    descripcion:
      '80 metros de burpees con salto largo: bajás al suelo, push-up, parás de pie y saltás lo más lejos posible hacia adelante. La distancia que cubrís es lo que cuenta. Es la estación 4 — llegás con 3 km y 3 estaciones encima. El pacing es crítico: empezar demasiado rápido y frenar a los 40 metros es el error más caro en tiempo.',
    pesos: [
      { division: 'Open Hombres', valor: '80 m' },
      { division: 'Open Mujeres', valor: '80 m' },
      { division: 'Pro Hombres', valor: '80 m' },
      { division: 'Pro Mujeres', valor: '80 m' },
    ],
    tecnica: [
      'El salto tiene que ser horizontal, no vertical — cubrís distancia, no altura.',
      'Al saltar: llevás los brazos hacia adelante y los pies aterrizan juntos lo más lejos posible.',
      'Al caer: inmediatamente volvés al suelo para el siguiente burpee sin pausa.',
      'Cadencia fluida: bajar → push-up → saltar → bajar. Sin micro-descansos en ninguna fase.',
      'El push-up puede ser simplificado (rodillas en tierra) si el volumen te mata — lo importante es mantener el ritmo.',
    ],
    errorComun:
      'Salir muy rápido y frenar a los 40-50 metros. Calculá tu largo promedio de salto y distribuí el esfuerzo desde el metro 1.',
    comoEntrenar: [
      'Series de 20-30 metros de burpee broad jumps en entrenamiento.',
      'Saltos en largo sin burpee para mejorar el largo promedio de salto.',
      'Box jumps horizontales para potencia de salto en el plano horizontal.',
      'Simulacros: corre 1 km → 20 metros de burpee jumps → corre. Entrenar bajo fatiga específica.',
    ],
    tipCarrera:
      'Antes de empezar, caminá 5 metros de la distancia y marcá mentalmente cuántos saltos necesitás. Eso te ayuda a pachear el ritmo desde el inicio.',
    musculos: ['Cuádriceps', 'Glúteos', 'Pecho', 'Hombros', 'Core', 'Pantorrillas'],
  },
  {
    numero: 5,
    slug: 'rowing',
    nombre: 'Rowing',
    distancia: '1.000 m',
    descripcionCorta: 'Remo en Concept2 RowErg. La estación del punto medio — llegás con el cuerpo ya exigido.',
    descripcion:
      'El remo en Concept2 RowErg. 1.000 metros en la máquina estándar. Es la estación 5 — llegás con 4 km de carrera y 4 estaciones encima. El ritmo que llevaste hasta acá define directamente lo que podés hacer acá. La buena noticia: si venís del CrossFit o usás un RowErg con frecuencia, esta es probablemente tu estación más fuerte.',
    pesos: [
      { division: 'Open Hombres', valor: '1.000 m' },
      { division: 'Open Mujeres', valor: '1.000 m' },
      { division: 'Pro Hombres', valor: '1.000 m' },
      { division: 'Pro Mujeres', valor: '1.000 m' },
    ],
    tecnica: [
      'Secuencia de tirón: piernas → tronco → brazos (en ese orden).',
      'Secuencia de vuelta: brazos → tronco → piernas.',
      'El impulso viene de las piernas — no de la espalda ni de los brazos.',
      'Evitá el "rocking" excesivo: no te inclinés demasiado hacia atrás al final del tirón.',
      'Agarre relajado — apretar fuerte cansa los antebrazos sin agregar potencia.',
    ],
    errorComun:
      'Usar solo la espalda y brazos ignorando las piernas. La espalda baja se carga de más y el split cae. Las piernas son el 60% de la potencia en el remo.',
    comoEntrenar: [
      'Intervalos de 500 m a race pace con 2 min descanso.',
      'Rows de 2.000 m para construir base aeróbica en el remo.',
      'Sesiones de técnica con video — filmarte para verificar la cadena de movimiento.',
      'Entrenar remo justo después de carrera para simular el contexto de fatiga.',
    ],
    tipCarrera:
      'Para Open masculino con objetivo 1:15–1:25 total: apuntá a 2:00–2:15 min/500m. El pantalla del remo muestra el split en tiempo real — usalo.',
    musculos: ['Piernas (cuáds, isquios)', 'Espalda baja', 'Dorsales', 'Core', 'Bíceps'],
  },
  {
    numero: 6,
    slug: 'farmers-carry',
    nombre: 'Farmers Carry',
    distancia: '200 m',
    descripcionCorta: 'Dos mancuernas o kettlebells, una en cada mano. 200 metros caminando. El grip decide todo.',
    descripcion:
      'Dos mancuernas o kettlebells, una en cada mano, y caminás 200 metros. Simple en concepto — exigente en ejecución. El grip es el limitante real: se agota antes que los brazos o la espalda en la mayoría de los atletas. La postura cae cuando el grip falla, y los últimos 50 metros se convierten en sufrimiento evitable.',
    pesos: [
      { division: 'Open Hombres', valor: '2×24 kg / 200 m' },
      { division: 'Open Mujeres', valor: '2×16 kg / 200 m' },
      { division: 'Pro Hombres', valor: '2×32 kg / 200 m' },
      { division: 'Pro Mujeres', valor: '2×24 kg / 200 m' },
    ],
    tecnica: [
      'Hombros hacia atrás y abajo, pecho abierto, cabeza neutral.',
      'Las pesas van pegadas al cuerpo (costados), no separadas hacia los costados.',
      'Pasos firmes y continuos — no arrastres los pies.',
      'Respiración controlada: exhalá cada 2-3 pasos, no aguantes.',
      'En el giro (a los 100 m): bajá con control, hacé el cambio de dirección y volvé a levantarte con postura.',
    ],
    errorComun:
      'Dejar caer los hombros y encorvarse a medida que el grip se fatiga. Cuando las pesas "halan" hacia abajo y los hombros suben, la postura ya cedió.',
    comoEntrenar: [
      'Farmers carry con el peso de competencia o más pesado, series de 50-100 metros.',
      'Dead hangs en barra (30-60 segundos) para grip específico.',
      'Holds estáticos de mancuernas de pie durante 45-90 segundos.',
      'Wrist curls y extensiones de muñeca para antebrazos.',
    ],
    tipCarrera:
      'Aplicá tiza antes de esta estación también. Y si necesitás descansar: bajá las pesas, soltá 3 segundos, volvés. No las dejes caer ni las tires al suelo.',
    musculos: ['Antebrazos / Grip', 'Trapecios', 'Hombros', 'Core', 'Espalda baja'],
  },
  {
    numero: 7,
    slug: 'lunges',
    nombre: 'Lunges',
    distancia: '100 m',
    descripcionCorta: '100 metros de estocadas caminando. Sin carga, pero llegás con los cuáds quemados.',
    descripcion:
      '100 metros de estocadas caminando. Sin carga adicional — solo tu peso corporal. Pero llegás acá después de 7 km de carrera, 6 estaciones, y con los cuádriceps ya muy exigidos por el Sled Push y el Farmers Carry. Esta es la estación que más duele en el post-Hyrox — al día siguiente las escaleras son un desafío real.',
    pesos: [
      { division: 'Open Hombres', valor: '100 m' },
      { division: 'Open Mujeres', valor: '100 m' },
      { division: 'Pro Hombres', valor: '100 m' },
      { division: 'Pro Mujeres', valor: '100 m' },
    ],
    tecnica: [
      'Paso largo hacia adelante, rodilla trasera baja casi hasta tocar el suelo.',
      'La rodilla delantera queda sobre el pie (no pase el tobillo).',
      'Subís empujando desde el talón delantero y avanzás con el pie trasero.',
      'No des pasos laterales — mantené la línea recta.',
      'Pecho arriba en todo momento, aunque los cuáds ardan.',
    ],
    errorComun:
      'Doblar el torso hacia adelante cuando los cuádriceps se fatigan. La postura inclinada cambia el reclutamiento muscular y hace el movimiento menos eficiente.',
    comoEntrenar: [
      'Series largas de lunges: 50-100 metros continuos en entrenamiento.',
      'Walking lunges con mochila de 5-10 kg para preparar bajo carga.',
      'Step-ups en cajón para fuerza de cuáds en rango similar.',
      'Simulacro: corre 1 km → 100 m de lunges → corre. La primera vez que hagás esto vas a descubrir dónde está tu límite real.',
    ],
    tipCarrera:
      'Encontrá tu largo natural de paso y mantenelo. Pasos más largos cubren más distancia pero cuestan más cuáds. En la estación 7, conservar energía para la 8 es más importante que velocidad.',
    musculos: ['Cuádriceps', 'Glúteos', 'Isquiotibiales', 'Core', 'Pantorrillas'],
  },
  {
    numero: 8,
    slug: 'wall-balls',
    nombre: 'Wall Balls',
    distancia: '100 / 75 reps',
    descripcionCorta: 'La última. La más mental. Con las piernas quemadas, 75 o 100 repeticiones al muro.',
    descripcion:
      'La última estación. 100 repeticiones para hombres (pelota de 9 kg), 75 para mujeres (6 kg). Lanzás la pelota hacia una marca en la pared (~3 metros de altura), la atrapás, bajás en sentadilla y repetís. Después de 8 km de carrera y 7 estaciones — esto es lo más mental de todo Hyrox. La estrategia de sets previa vale más que la condición física acá.',
    pesos: [
      { division: 'Open Hombres', valor: '9 kg / 100 reps' },
      { division: 'Open Mujeres', valor: '6 kg / 75 reps' },
      { division: 'Pro Hombres', valor: '9 kg / 100 reps' },
      { division: 'Pro Mujeres', valor: '6 kg / 75 reps' },
    ],
    tecnica: [
      'La sentadilla tiene que llegar a paralelo o por debajo (el juez puede anular reps).',
      'El lanzamiento sale de la extensión de cadera y rodillas — las piernas generan la potencia, los brazos dirigen.',
      'Al atrapar: absorbés con los brazos y bajás INMEDIATAMENTE a la sentadilla. Sin pausa entre atrapar y bajar.',
      'Si parás: hacelo con la pelota en las manos, no la tires al suelo.',
      'Mantené los codos adentro al recibir la pelota.',
    ],
    errorComun:
      'Empujar la pelota solo con los brazos ignorando las piernas. Eso agota hombros y tríceps muy rápido. La potencia viene de la sentadilla hacia arriba.',
    comoEntrenar: [
      'Sets de 20-30 wall balls seguidos + 400 m de carrera para simular fatiga acumulada.',
      'Planificá tus sets ANTES de la carrera: 20-20-20-20-20 o 15-15-15-15-15-10.',
      'Entrená el volumen: cuantos más reps hagas en entrenamiento, más fácil se vuelven los 75/100 en competencia.',
      'Thruster (sentadilla + press) con barra o mancuerna como sustituto si no tenés wall ball.',
    ],
    tipCarrera:
      'Esta es la estación donde más tiempo se pierde sin estrategia. Planificá tus sets antes de llegar. Salir con sets de 30 y romper a los 60 metros puede costarte 3-5 minutos extra.',
    musculos: ['Cuádriceps', 'Glúteos', 'Hombros', 'Tríceps', 'Core'],
  },
]

export function getStationBySlug(slug: string): Station | null {
  return stations.find((s) => s.slug === slug) ?? null
}
