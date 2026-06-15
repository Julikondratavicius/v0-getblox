export type CiudadStatus = 'on-sale' | 'sold-out' | 'upcoming' | 'past'

export type EventoPrevio = {
  año: number
  finishers: number
  slug_resultado: string
}

export type FaqItem = { q: string; a: string }

export type GanadorResultado = {
  nombre: string
  pais:   string
  tiempo: string
}

export type Resultados2026 = {
  finishers:      number
  ganadorHombres: GanadorResultado
  ganadorMujeres: GanadorResultado
  mejorArgentinoH: { nombre: string; puesto: number; tiempo: string }
  mejorArgentinaM: { nombre: string; puesto: number; tiempo: string }
  articuloSlug:   string
}

export type Ciudad = {
  slug: string
  nombre: string
  pais: string
  bandera: string
  fecha: string
  fechaISO: string | null
  venue: string
  direccion: string
  status: CiudadStatus
  ticketsUrl: string
  temperatura: string
  transporte: string
  descripcion: string
  historia: string
  logistica: string[]
  dato_local: string | null
  eventos_previos: EventoPrevio[]
  proximos_latam: string[]
  faqs: FaqItem[]
  articulosBlog: string[]
  resultados2026?: Resultados2026
}

export const ciudades: Ciudad[] = [
  {
    slug: 'buenos-aires',
    nombre: 'Buenos Aires',
    pais: 'Argentina',
    bandera: '\u{1F1E6}\u{1F1F7}',
    fecha: '13 de junio, 2026',
    fechaISO: '2026-06-13',
    venue: 'La Rural',
    direccion: 'Av. Sarmiento 2704, Palermo, Buenos Aires',
    status: 'past',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '10–15°C (invierno)',
    transporte: 'Subte línea D (Scalabrini Ortiz o Plaza Italia, 5 min caminando). Buses 15, 29, 55, 64, 93.',
    descripcion: 'Buenos Aires recibe a Hyrox por primera vez en La Rural, el predio ferial icónico de Palermo. Junio es invierno porteño — temperaturas frescas, ideales para correr. El venue tiene fácil acceso en transporte público desde cualquier punto de la ciudad.',
    historia: 'Hyrox Buenos Aires 2026 marca el debut del formato en Argentina y en el Cono Sur. Con el crecimiento sostenido de la comunidad de fitness funcional en el país — impulsada por los boxes de CrossFit, los gimnasios boutique y las carreras de obstáculos — la incorporación de Buenos Aires al calendario global era una cuestión de tiempo.\n\nLa elección de La Rural como venue no es casual. El predio ferial más importante de Argentina, ubicado en pleno Palermo, ya fue sede de eventos deportivos y de espectáculos de primer nivel. El Pabellón Azul tiene techo de 14 metros de altura y más de 40.000 m² cubiertos — suficiente espacio para montar la pista completa de 1 km, las 8 estaciones y las zonas de calentamiento y espectadores sin que nada se sienta apretado.\n\nArgentina se suma así a un calendario que ya incluye Brasil, México, Colombia y Chile en la región. La tendencia en LATAM muestra que cada nueva ciudad debuta con números sólidos: São Paulo tuvo 223 finishers en su primera edición completa, Monterrey pasó de 555 a 2.129 finishers en un año. Buenos Aires tiene la comunidad atlética para replicar ese crecimiento.',
    logistica: [
      'Barrio: La Rural está en Palermo, uno de los barrios más accesibles y con mayor oferta de alojamiento y gastronomía de Buenos Aires.',
      'Alojamiento cercano: hoteles en Palermo (Hotel Pulitzer, Krista Hotel Boutique), Recoleta (Alvear Palace, Loi Suites) a 10-15 min caminando. Airbnb en Palermo Soho/Hollywood para estadías de fin de semana.',
      'Comida pre-race: Palermo tiene decenas de opciones de desayuno y brunch. Para un pre-race controlado: Almacén de Ramiro (Av. Santa Fe) o cualquier panadería de la zona para avena/tostadas.',
      'Llegada al venue: con el calor de competencia, llegá mínimo 60-75 min antes de tu wave. La Rural tiene acceso por la puerta de Av. Sarmiento y por Av. del Libertador.',
      'Guardería de bolsos: Hyrox provee área de guardado en el venue. Llevá solo lo esencial: documentos, hidratación, tiza y ropa de cambio.',
    ],
    dato_local: 'La Rural tiene más de 40.000 m² cubiertos. El Pabellón Azul, donde se monta la pista, tiene techo de 14 metros de altura.',
    eventos_previos: [
      { año: 2026, finishers: 3500, slug_resultado: 'resultados-hyrox-buenos-aires-2026' },
    ],
    proximos_latam: ['sao-paulo', 'mexico-city'],
    faqs: [
      { q: '¿Dónde es Hyrox Buenos Aires 2026?', a: 'En La Rural, Av. Sarmiento 2704, Palermo, Buenos Aires. El Pabellón Azul es el espacio principal del evento.' },
      { q: '¿Cuándo es Hyrox Buenos Aires 2026?', a: 'El 13 de junio de 2026.' },
      { q: '¿Cómo me inscribo?', a: 'La inscripción es a través de hyrox.com/find-my-race. No se venden entradas por canales alternativos.' },
      { q: '¿Qué divisiones hay disponibles?', a: 'Open Hombres, Open Mujeres, Pro Hombres, Pro Mujeres, Doubles y Relay (4 personas). El acceso es libre para cualquier atleta.' },
      { q: '¿Necesito clasificar para participar?', a: 'No. Hyrox está abierto a cualquier atleta sin requisito de clasificación previa.' },
      { q: '¿A qué hora tengo que llegar?', a: 'Al menos 60 minutos antes de tu wave asignada. Necesitás tiempo para el check-in, retirar el número, calentar y ubicarte en el corral.' },
      { q: '¿Puedo ir a ver si no compito?', a: 'Sí. El formato permite espectadores desde las zonas habilitadas del venue. La entrada para espectadores se gestiona en el sitio oficial de Hyrox.' },
      { q: '¿Dónde veo mis resultados?', a: 'En results.hyrox.com entre 2 y 4 horas después de tu wave. Vas a encontrar tu tiempo total, splits por km y por estación, y tu puesto en la división.' },
    ],
    articulosBlog: ['resultados-hyrox-buenos-aires-2026', 'hyrox-buenos-aires-2026', 'que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox'],
    resultados2026: {
      finishers: 3500,
      ganadorHombres: { nombre: 'Pelayo Menéndez Fernández', pais: 'España', tiempo: '57:01' },
      ganadorMujeres: { nombre: 'Terra Jackson', pais: 'EE.UU.', tiempo: '1:04:30' },
      mejorArgentinoH: { nombre: 'Lago Guiraldes', puesto: 5, tiempo: '1:03:27' },
      mejorArgentinaM: { nombre: 'Agustina Monopoli', puesto: 2, tiempo: '1:06:56' },
      articuloSlug: 'resultados-hyrox-buenos-aires-2026',
    },
  },
  {
    slug: 'sao-paulo',
    nombre: 'São Paulo',
    pais: 'Brasil',
    bandera: '\u{1F1E7}\u{1F1F7}',
    fecha: '25 de abril, 2026',
    fechaISO: '2026-04-25',
    venue: 'A confirmar',
    direccion: 'São Paulo, Brasil',
    status: 'past',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '22–28°C (otoño)',
    transporte: 'Metro línea 2-Verde (Consolação) o Línea 4-Amarilla según venue definitivo.',
    descripcion: 'São Paulo es el evento más grande de Hyrox en Sudamérica. La ciudad más poblada de LATAM tiene una comunidad de fitness funcional muy activa — los resultados anteriores muestran niveles competitivos comparables a eventos europeos.',
    historia: 'São Paulo fue una de las primeras ciudades de LATAM en incorporarse al calendario Hyrox, posicionándose rápidamente como el referente del formato en Brasil. La edición 2025 reunió 223 finishers y consolidó una comunidad local que ya entrenaba específicamente para el formato.\n\nLa ciudad tiene una de las escenas de fitness funcional más desarrolladas de América del Sur: miles de boxes de CrossFit, gyms boutique especializados en functional fitness y una cultura de competencia muy arraigada. Ese contexto explica por qué los tiempos en São Paulo son sistemáticamente mejores que el promedio LATAM — los atletas paulistas llegan preparados.\n\nCada edición sumó más finishers y atrajo atletas de otras ciudades brasileñas y de países vecinos. São Paulo funciona también como punto de referencia de los splits por división para toda la región.',
    logistica: [
      'São Paulo tiene el mayor aeropuerto hub de la región (GRU / Guarulhos). Si venís de otra ciudad, hay conexiones directas desde Buenos Aires, Ciudad de México y Bogotá.',
      'Alojamiento: para eventos en zonas centrales (Consolação, Vila Madalena, Itaim Bibi) los precios son razonables. Reservar con al menos 3 semanas de anticipación para eventos de temporada.',
      'Transporte interno: el metro de SP es eficiente para moverse entre el alojamiento y el venue. Uber también funciona bien en la ciudad.',
      'Idioma: el evento se desarrolla en portugués aunque el staff suele entender inglés. La app oficial de Hyrox está disponible en inglés.',
    ],
    dato_local: 'Brasil tiene el mayor número de finishers de Hyrox en LATAM. São Paulo 2025 tuvo 223 finishers, Fortaleza 199.',
    eventos_previos: [
      { año: 2025, finishers: 223, slug_resultado: 'sao-paulo/2025' },
    ],
    proximos_latam: ['rio-de-janeiro', 'buenos-aires'],
    faqs: [
      { q: '¿Cuándo fue Hyrox São Paulo 2026?', a: 'El 25 de abril de 2026. La edición ya finalizó.' },
      { q: '¿Dónde encuentro los resultados de São Paulo 2026?', a: 'En results.hyrox.com. Buscá por nombre de atleta o divisiones.' },
      { q: '¿Habrá una edición 2027?', a: 'São Paulo forma parte del calendario estable de Hyrox en Brasil. La fecha 2027 se confirma en hyrox.com/find-my-race cuando se abra el calendario de la próxima temporada.' },
      { q: '¿Necesito clasificar para competir?', a: 'No. Hyrox es abierto a cualquier atleta.' },
      { q: '¿Cuántos finishers tuvo São Paulo 2025?', a: '223 finishers en la edición 2025, que es el evento de referencia más reciente.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox', 'las-8-estaciones-de-hyrox'],
  },
  {
    slug: 'rio-de-janeiro',
    nombre: 'Río de Janeiro',
    pais: 'Brasil',
    bandera: '\u{1F1E7}\u{1F1F7}',
    fecha: '21 de noviembre, 2026',
    fechaISO: '2026-11-21',
    venue: 'A confirmar',
    direccion: 'Río de Janeiro, Brasil',
    status: 'upcoming',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '28–34°C (verano)',
    transporte: 'Metro línea 1 u 2 según venue. Uber disponible en toda la ciudad.',
    descripcion: 'Río de Janeiro suma su edición 2026 en noviembre. El calor húmedo de verano carioca es un factor a tener en cuenta en la preparación — los splits de carrera suelen ser más lentos que en venues de invierno europeo.',
    historia: 'Río de Janeiro se consolidó como el segundo evento más grande de Hyrox en Brasil después de São Paulo, con 403 finishers en 2025. La ciudad carioca aporta una mezcla única de atletas locales con base en fitness de playa y running, más visitantes internacionales que combinan el evento con turismo.\n\nEl factor climático es uno de los datos más relevantes para Río: noviembre es pleno verano en el hemisferio sur, con temperaturas y humedad que afectan directamente el rendimiento aeróbico. Los tiempos en Río son típicamente 5-10% más lentos que en eventos de clima templado — un dato clave para la estrategia de carrera.\n\nA pesar del clima, la demanda por inscripciones crece edición a edición. La comunidad carioca de fitness funcional tiene alta motivación competitiva y muchos atletas de Río se preparan específicamente para el formato con meses de anticipación.',
    logistica: [
      'El aeropuerto Galeão (GIG) es el principal internacional. Hay conexiones directas desde Buenos Aires y São Paulo.',
      'Alojamiento: Barra da Tijuca y Jacarepaguá son las zonas más cercanas a los venues de eventos indoor en Río. Para eventos en zona sul (Botafogo, Flamengo), esas son las mejores zonas.',
      'Temperatura en noviembre: preparate para 30°C+ durante el día. Hidratación y gestión del calor son parte de la preparación específica para Río.',
      'Transporte: el metrô de Río es limitado en cobertura. Para eventos en zonas fuera del centro, Uber es la opción más práctica.',
    ],
    dato_local: 'Río 2025 tuvo 403 finishers. Es el segundo evento más grande de Hyrox en Brasil después de São Paulo.',
    eventos_previos: [
      { año: 2025, finishers: 403, slug_resultado: 'rio-de-janeiro/2025' },
    ],
    proximos_latam: ['sao-paulo', 'buenos-aires'],
    faqs: [
      { q: '¿Cuándo es Hyrox Río de Janeiro 2026?', a: 'El 21 de noviembre de 2026.' },
      { q: '¿Cómo afecta el calor al rendimiento en Río?', a: 'Noviembre es verano en Río. Los tiempos son típicamente 5-10% más lentos que en eventos de clima frío. Si venís de una ciudad de clima templado, llegá 2-3 días antes para aclimatarte.' },
      { q: '¿Cuántos finishers tuvo Río 2025?', a: '403 finishers, lo que lo posiciona como el segundo evento más grande de Brasil.' },
      { q: '¿Cómo me inscribo?', a: 'Vía hyrox.com/find-my-race cuando abran las inscripciones.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox no requiere clasificación previa para ninguna división.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox'],
  },
  {
    slug: 'fortaleza',
    nombre: 'Fortaleza',
    pais: 'Brasil',
    bandera: '\u{1F1E7}\u{1F1F7}',
    fecha: '2026 — fecha a confirmar',
    fechaISO: null,
    venue: 'A confirmar',
    direccion: 'Fortaleza, Ceará, Brasil',
    status: 'upcoming',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '30–35°C (clima tropical)',
    transporte: 'Taxi o Uber recomendado según venue.',
    descripcion: 'Fortaleza es el evento de Hyrox más al norte de Sudamérica. Clima tropical todo el año — la preparación para atletas locales requiere adaptación al calor húmedo permanente.',
    historia: 'Fortaleza se incorporó al calendario de Hyrox Brasil como la tercera ciudad del país, sumando una comunidad del noreste brasileño que tiene sus propias particularidades de entrenamiento. El calor extremo y la humedad forman parte del entorno de entrenamiento cotidiano de los atletas locales, lo que genera adaptaciones interesantes en términos de gestión del ritmo y la hidratación.\n\nLa edición 2026 de Fortaleza tuvo 199 finishers — el número más bajo de Brasil pero significativo para una ciudad de menor tamaño que São Paulo o Río. El crecimiento interanual en Fortaleza muestra una curva positiva, impulsada por el aumento de boxes de CrossFit y gyms funcionales en la región nordeste.\n\nPara atletas que viajan desde el sur o desde otros países, Fortaleza representa un desafío logístico por la distancia, pero también una experiencia única: competir en un entorno tropical con una comunidad local muy unida.',
    logistica: [
      'Aeropuerto Pinto Martins (FOR) tiene conexiones con São Paulo, Río y algunas ciudades internacionales.',
      'Clima: calor y humedad constantes todo el año. Hidratación y aclimatación son claves si venís de clima frío.',
      'Alojamiento: la costa de Fortaleza (Meireles, Aldeota) concentra la mayor oferta hotelera. Los venues de eventos indoor suelen estar en zonas centrales.',
      'Transporte: Uber disponible. El sistema de transporte público es limitado en cobertura.',
    ],
    dato_local: 'Fortaleza 2026 tuvo 199 finishers — el evento más pequeño de Brasil pero en crecimiento constante.',
    eventos_previos: [
      { año: 2026, finishers: 199, slug_resultado: 'fortaleza/2026' },
    ],
    proximos_latam: ['sao-paulo', 'rio-de-janeiro'],
    faqs: [
      { q: '¿Cuándo es Hyrox Fortaleza 2026?', a: 'La fecha de 2026 está pendiente de confirmación. Seguí hyrox.com/find-my-race para novedades.' },
      { q: '¿Cómo afecta el clima tropical al rendimiento?', a: 'El calor y la humedad de Fortaleza (30-35°C todo el año) generan tiempos más lentos que en venues de clima frío. Si venís de otra región, llegá con 2-3 días de anticipación.' },
      { q: '¿Cuántos finishers tuvo Fortaleza 2026?', a: '199 finishers en la edición ya completada.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox es abierto a cualquier atleta.' },
      { q: '¿Hay opciones de viaje económicas desde Argentina?', a: 'Fortaleza tiene conexiones con Buenos Aires vía São Paulo o Río. Recomendamos reservar con bastante anticipación.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox'],
  },
  {
    slug: 'mexico-city',
    nombre: 'Ciudad de México',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '30 de octubre, 2026',
    fechaISO: '2026-10-30',
    venue: 'Centro Citibanamex',
    direccion: 'Av. del Conscripto 311, Lomas de Sotelo, Ciudad de México',
    status: 'upcoming',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '15–20°C (otoño a 2.240 msnm)',
    transporte: 'Metro línea 7 (El Rosario) + Metrobús. La altitud (2.240 msnm) afecta el rendimiento aeróbico.',
    descripcion: 'Ciudad de México es el evento más grande de Hyrox en México. El factor altitud (2.240 msnm) es clave: los tiempos de carrera son sistemáticamente más lentos que a nivel del mar. Si venís de otra ciudad, llegá 2-3 días antes para aclimatarte.',
    historia: 'Ciudad de México fue la primera gran ciudad mexicana en sumarse al calendario Hyrox, estableciendo el formato en el mercado más grande de habla hispana de LATAM. Con 550 finishers en 2024 y 1.250 en 2025 — un crecimiento del 127% interanual — CDMX demostró que la demanda local era real y sostenida.\n\nEl Centro Citibanamex es el venue ideal: uno de los recintos de exposiciones más grandes de México, con la superficie suficiente para montar la pista completa más todas las zonas de servicio. Su ubicación en Lomas de Sotelo tiene buena conexión en metro y metrobús desde zonas turísticas y hoteleras.\n\nEl factor diferencial de CDMX frente a otros eventos Hyrox del mundo es la altitud. A 2.240 metros sobre el nivel del mar, la presión parcial de oxígeno es aproximadamente un 24% menor que al nivel del mar. Para atletas que vienen de ciudades costeras, esto se traduce en splits de running 10-15% más lentos y una percepción de esfuerzo mucho mayor. Los atletas locales tienen una ventaja real de aclimatación.',
    logistica: [
      'Aeropuerto AICM (Benito Juárez) tiene conexiones directas desde Buenos Aires, São Paulo y toda LATAM. Tiempo desde el aeropuerto al Centro Citibanamex: 30-45 min en Uber o taxi según tráfico.',
      'Aclimatación: Si venís de nivel del mar, llegá 2-3 días antes. El primer día en altitud suele incluir fatiga y menor capacidad aeróbica. El cuerpo necesita tiempo para ajustar la producción de glóbulos rojos.',
      'Alojamiento: Polanco, Lomas de Chapultepec y Santa Fe son las zonas más cercanas al Centro Citibanamex. Hoteles recomendados: Camino Real Polanco, JW Marriott.',
      'Transporte interno: Metro Línea 7 (El Rosario) a 15 minutos del venue. Uber muy disponible en toda la ciudad.',
      'Hidratación extra: en altitud el cuerpo se deshidrata más rápido. Aumentá la ingesta de agua los días previos y durante la carrera.',
    ],
    dato_local: 'CDMX 2025 tuvo 1.250 finishers — el evento más grande de México. La altitud hace que los splits de running sean 10-15% más lentos que a nivel del mar.',
    eventos_previos: [
      { año: 2025, finishers: 1250, slug_resultado: 'mexico-city/2025' },
      { año: 2024, finishers: 550, slug_resultado: 'ciudad-de-mexico/2024' },
    ],
    proximos_latam: ['guadalajara', 'monterrey'],
    faqs: [
      { q: '¿Dónde es Hyrox Ciudad de México 2026?', a: 'En el Centro Citibanamex, Av. del Conscripto 311, Lomas de Sotelo, CDMX.' },
      { q: '¿Cuándo es Hyrox CDMX 2026?', a: 'El 30 de octubre de 2026.' },
      { q: '¿Cómo afecta la altitud de CDMX?', a: 'A 2.240 msnm, los tiempos de carrera son 10-15% más lentos que al nivel del mar. El esfuerzo percibido es significativamente mayor para atletas que vienen de ciudades costeras. Aclimatate llegando 2-3 días antes.' },
      { q: '¿Cuántos finishers tuvo CDMX 2025?', a: '1.250 finishers, el número más alto de México y uno de los más altos de LATAM.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox es abierto a todos los atletas sin clasificación previa.' },
      { q: '¿Cómo llego al Centro Citibanamex?', a: 'Metro Línea 7 (estación El Rosario) + Metrobús, o Uber desde cualquier punto de la ciudad. En auto, hay estacionamiento en el recinto.' },
      { q: '¿Cómo me inscribo?', a: 'Vía hyrox.com/find-my-race. Las inscripciones suelen abrir con 3-4 meses de anticipación.' },
      { q: '¿Qué es el Centro Citibanamex?', a: 'Es el recinto de exposiciones y convenciones más grande de México, con superficie suficiente para albergar la pista completa de Hyrox y todas las zonas de servicio.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox', 'las-8-estaciones-de-hyrox'],
  },
  {
    slug: 'guadalajara',
    nombre: 'Guadalajara',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '2026 — fecha a confirmar',
    fechaISO: null,
    venue: 'A confirmar',
    direccion: 'Guadalajara, Jalisco, México',
    status: 'upcoming',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '18–25°C (clima templado a 1.560 msnm)',
    transporte: 'Tren Ligero o Macrobús según venue.',
    descripcion: 'Guadalajara es la segunda ciudad más grande de México y uno de los centros de fitness funcional más activos del país. La altitud moderada (1.560 msnm) tiene efecto sobre el rendimiento aeróbico, aunque menor que CDMX.',
    historia: 'Guadalajara creció más rápido que ninguna otra ciudad Hyrox en México en términos relativos: 344 finishers en 2025, 551 en 2026, un aumento del 60% interanual. La "Perla de Occidente" tiene una comunidad de fitness funcional muy organizada, con boxes de CrossFit y gyms boutique de alto nivel distribuidos por toda la Zona Metropolitana.\n\nA diferencia de CDMX, la altitud de Guadalajara (1.560 msnm) es moderada — suficiente para afectar el rendimiento de atletas que vienen de nivel del mar, pero menos extrema que los casi 2.300 metros de la capital. Muchos atletas que compiten en ambas ciudades notan una diferencia real en sus tiempos.\n\nGdL es también una ciudad universitaria con una base joven de atletas que adoptaron Hyrox como objetivo de temporada. Eso explica en parte el crecimiento sostenido del evento.',
    logistica: [
      'Aeropuerto Miguel Hidalgo (GDL) tiene vuelos directos desde CDMX (1h), Monterrey y conexiones internacionales.',
      'La ciudad es más manejable que CDMX en tráfico y transporte. El Tren Ligero cubre las principales zonas.',
      'Alojamiento: zona Centro Histórico y Providencia concentran la mayor oferta hotelera de calidad.',
      'Altitud moderada: 1.560 msnm. Si venís de nivel del mar, llegá 1-2 días antes como margen de aclimatación.',
    ],
    dato_local: 'Guadalajara 2025 tuvo 344 finishers y 551 en 2026 ya completada — crecimiento del 60% interanual.',
    eventos_previos: [
      { año: 2026, finishers: 551, slug_resultado: 'guadalajara/2026' },
      { año: 2025, finishers: 344, slug_resultado: 'guadalajara/2025' },
    ],
    proximos_latam: ['mexico-city', 'monterrey'],
    faqs: [
      { q: '¿Cuándo es Hyrox Guadalajara 2026?', a: 'La fecha exacta está pendiente de confirmación en hyrox.com/find-my-race.' },
      { q: '¿Cuántos finishers tuvo Guadalajara 2026?', a: '551 finishers, un 60% más que los 344 de 2025.' },
      { q: '¿Afecta la altitud de Guadalajara?', a: 'A 1.560 msnm la altitud tiene un efecto moderado — menor que CDMX pero perceptible para atletas de nivel del mar. Llegá 1-2 días antes como margen.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox es abierto.' },
      { q: '¿Cómo llego a Guadalajara?', a: 'El aeropuerto Miguel Hidalgo (GDL) tiene conexiones directas desde Ciudad de México (1h de vuelo) y Monterrey.' },
    ],
    articulosBlog: ['que-es-hyrox', 'hyrox-vs-crossfit'],
  },
  {
    slug: 'monterrey',
    nombre: 'Monterrey',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '18 de abril, 2026',
    fechaISO: '2026-04-18',
    venue: 'A confirmar',
    direccion: 'Monterrey, Nuevo León, México',
    status: 'past',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '22–30°C (primavera, muy variable)',
    transporte: 'Metro línea 1 o 2. Uber ampliamente disponible.',
    descripcion: 'Monterrey es el evento de Hyrox más al norte de México. La ciudad industrial más importante del país tiene una comunidad fitness muy activa y resultados competitivos consistentes con los de CDMX.',
    historia: 'Monterrey protagonizó el crecimiento más espectacular de Hyrox en México: pasó de 555 finishers en 2025 a 2.129 en 2026 — una multiplicación por 3.8 en un solo año. Ese número no es un error: Monterrey 2026 superó ampliamente a Ciudad de México (1.250 finishers) y se convirtió en el evento de Hyrox más grande de México.\n\nEl perfil del atleta regiomontano explica en parte ese salto. Monterrey tiene una cultura de rendimiento muy arraigada, impulsada por la base industrial y empresarial de la ciudad. Los atletas de Nuevo León tienden a comprometerse seriamente con los objetivos que se proponen — y Hyrox les ofreció un objetivo claro y medible.\n\nA diferencia de CDMX y Guadalajara, Monterrey está cerca del nivel del mar (540 msnm), lo que significa que la altitud no es un factor limitante para la mayoría de atletas. Eso permite que los tiempos sean más rápidos y que atletas de otras ciudades compitan en igualdad de condiciones.',
    logistica: [
      'Aeropuerto Monterrey (MTY) tiene vuelos directos desde Buenos Aires vía CDMX o Houston.',
      'Altitud baja (540 msnm): sin efecto práctico sobre el rendimiento aeróbico.',
      'Clima en abril: primavera, temperatura variable (22-30°C). No es el clima más fresco para correr.',
      'Alojamiento: San Pedro Garza García y zona Valle concentran hoteles de negocios de calidad.',
      'Uber y transporte: el metro cubre las principales zonas centrales; Uber es muy confiable en toda la ciudad.',
    ],
    dato_local: 'Monterrey 2026 tuvo 2.129 finishers — el evento más grande de México, superando ampliamente a CDMX.',
    eventos_previos: [
      { año: 2026, finishers: 2129, slug_resultado: 'monterrey/2026' },
      { año: 2025, finishers: 555, slug_resultado: 'monterrey/2025' },
    ],
    proximos_latam: ['mexico-city', 'guadalajara'],
    faqs: [
      { q: '¿Cuándo fue Hyrox Monterrey 2026?', a: 'El 18 de abril de 2026. La edición ya finalizó.' },
      { q: '¿Cuántos finishers tuvo Monterrey 2026?', a: '2.129 finishers — el número más alto de México y uno de los más altos de toda LATAM.' },
      { q: '¿Afecta la altitud en Monterrey?', a: 'Monterrey está a 540 msnm, prácticamente sin efecto en el rendimiento aeróbico.' },
      { q: '¿Habrá Hyrox Monterrey 2027?', a: 'Dado el tamaño del evento 2026, es muy probable que Monterrey tenga edición 2027. Confirmación oficial en hyrox.com.' },
      { q: '¿Dónde veo los resultados de Monterrey 2026?', a: 'En results.hyrox.com buscando por nombre, división o fecha.' },
    ],
    articulosBlog: ['que-es-hyrox', 'las-8-estaciones-de-hyrox'],
  },
  {
    slug: 'cancun',
    nombre: 'Cancún',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '2026 — temporada completada',
    fechaISO: null,
    venue: 'A confirmar',
    direccion: 'Cancún, Quintana Roo, México',
    status: 'past',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '28–34°C (clima caribeño)',
    transporte: 'Taxi o Uber. El venue suele estar en la zona hotelera.',
    descripcion: 'Cancún añade el factor caribeño a Hyrox: calor húmedo, atletas internacionales y una atmósfera diferente a los eventos urbanos. El calor es el principal factor de rendimiento.',
    historia: 'Cancún se diferencia de todos los demás eventos Hyrox de LATAM por su composición de atletas: una proporción significativa son turistas de fitness — principalmente de EE.UU., Canadá y Europa — que combinan la competencia con vacaciones en el Caribe. Eso le da al evento una energía particular y un nivel competitivo más heterogéneo.\n\nCon 784 finishers en 2026, Cancún es uno de los eventos más grandes de México a pesar de que no es una ciudad de primera línea en términos de comunidad local de fitness funcional. El factor turismo internacional infla el número de participantes de forma significativa.\n\nEl calor y la humedad del Caribe son los condicionantes principales del rendimiento. Atletas que compiten en Cancún en las mismas semanas en las que corrieron en Monterrey o CDMX reportan diferencias de 8-12 minutos en el tiempo final — exclusivamente por condiciones climáticas.',
    logistica: [
      'Aeropuerto Cancún (CUN) es hub internacional con vuelos directos desde Buenos Aires, CDMX y muchas ciudades de EE.UU.',
      'Alojamiento: la zona hotelera tiene la mayor concentración de alojamiento pero es más cara. El centro de Cancún es más económico.',
      'Calor y humedad: 28-34°C con humedad alta todo el año. Hidratación extrema y estrategia de ritmo conservadora son esenciales.',
      'Venue: típicamente en hoteles o recintos de la zona hotelera. Verificar ubicación específica en el sitio oficial.',
    ],
    dato_local: 'Cancún 2026 tuvo 784 finishers con alta proporción de atletas internacionales.',
    eventos_previos: [
      { año: 2026, finishers: 784, slug_resultado: 'cancun/2026' },
    ],
    proximos_latam: ['mexico-city', 'puebla'],
    faqs: [
      { q: '¿Cuándo fue Hyrox Cancún 2026?', a: 'La temporada 2026 está completada. Seguí hyrox.com para la fecha 2027.' },
      { q: '¿Cuántos finishers tuvo Cancún 2026?', a: '784 finishers, con alta participación de atletas internacionales.' },
      { q: '¿Qué tan difícil es el calor en Cancún?', a: 'Muy significativo. 28-34°C con humedad alta afectan directamente el rendimiento. Atletas reportan 8-12 min más lentos que en eventos de clima frío.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox es abierto.' },
      { q: '¿Es buena idea combinar Hyrox Cancún con vacaciones?', a: 'Muchos atletas lo hacen. Si es tu primera vez, llegá 2-3 días antes de la carrera para aclimatarte al calor antes de competir.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox'],
  },
  {
    slug: 'puebla',
    nombre: 'Puebla',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '16 de mayo, 2026',
    fechaISO: '2026-05-16',
    venue: 'A confirmar',
    direccion: 'Puebla, México',
    status: 'past',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '18–24°C (templado a 2.135 msnm)',
    transporte: 'Taxi o Uber según venue.',
    descripcion: 'Puebla comparte con CDMX el factor altitud (2.135 msnm) pero tiene un ambiente más tranquilo y organizado. Es una de las ciudades de Hyrox con más crecimiento interanual en México.',
    historia: 'Puebla es un caso de estudio interesante en el calendario Hyrox México: una ciudad de tamaño mediano que genera eventos de calidad comparable a las grandes urbes. Con 551 finishers en 2026, Puebla demuestra que la demanda Hyrox en México no se concentra solo en las megalópolis.\n\nLa ciudad tiene una comunidad universitaria activa (varias universidades de primer nivel) y una escena de fitness funcional sólida. La altitud de Puebla es casi idéntica a la de CDMX (2.135 vs 2.240 msnm), lo que hace que los tiempos tengan la misma penalización por altura.\n\nPuebla tiene la ventaja de ser una ciudad más compacta y tranquila que CDMX, lo que facilita la logística de llegada, alojamiento y desplazamiento al venue. Para atletas que quieren una experiencia Hyrox de calidad sin el caos de la capital, Puebla es una opción sólida.',
    logistica: [
      'Puebla está a 2h en auto desde CDMX (autopista México-Puebla). Muchos atletas llegan en el propio día si compiten en waves vespertinas.',
      'Altitud: 2.135 msnm, prácticamente igual a CDMX. Mismas consideraciones de aclimatación.',
      'Alojamiento: el centro histórico de Puebla tiene opciones boutique excelentes. Zona Angelópolis para hoteles de negocios.',
      'Clima: 18-24°C en mayo, templado y seco. Una de las condiciones climáticas más favorables de México para correr.',
    ],
    dato_local: 'Puebla 2026 tuvo 551 finishers. La altitud similar a CDMX implica splits más lentos que a nivel del mar.',
    eventos_previos: [
      { año: 2026, finishers: 551, slug_resultado: 'puebla/2026' },
    ],
    proximos_latam: ['mexico-city', 'acapulco'],
    faqs: [
      { q: '¿Cuándo fue Hyrox Puebla 2026?', a: 'El 16 de mayo de 2026. La edición ya finalizó.' },
      { q: '¿Cuántos finishers tuvo Puebla 2026?', a: '551 finishers.' },
      { q: '¿Afecta la altitud en Puebla?', a: 'Sí. A 2.135 msnm, el efecto es similar al de CDMX: tiempos 10-15% más lentos que a nivel del mar.' },
      { q: '¿Qué tan lejos está Puebla de CDMX?', a: 'A 2 horas en auto por la autopista. Muchos atletas van y vuelven el mismo día.' },
      { q: '¿Dónde veo los resultados de Puebla?', a: 'En results.hyrox.com.' },
    ],
    articulosBlog: ['que-es-hyrox', 'las-8-estaciones-de-hyrox'],
  },
  {
    slug: 'acapulco',
    nombre: 'Acapulco',
    pais: 'México',
    bandera: '\u{1F1F2}\u{1F1FD}',
    fecha: '5 de septiembre, 2026',
    fechaISO: '2026-09-05',
    venue: 'A confirmar',
    direccion: 'Acapulco, Guerrero, México',
    status: 'upcoming',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '30–34°C (calor húmedo costero)',
    transporte: 'Taxi o Uber. Ciudad costera compacta.',
    descripcion: 'Acapulco a nivel del mar con calor costero intenso. Los splits de running son más rápidos que en altitud pero el calor los equilibra. Con 763 finishers en 2025, es uno de los eventos más grandes de México.',
    historia: 'Acapulco aporta una variable única al calendario Hyrox México: competir a nivel del mar en clima costero tropical. A diferencia de CDMX y Puebla, donde la altitud penaliza el rendimiento, en Acapulco el oxígeno disponible es máximo — pero el calor y la humedad compensan esa ventaja.\n\nLa edición 2025 tuvo 763 finishers en lo que fue una de las primeras ediciones completas en la ciudad. El número es sólido y refleja tanto la demanda local como la de atletas de CDMX y Guerrero que viajan específicamente para el evento.\n\nSeptiembre en Acapulco es temporada de lluvias, con temperaturas altas y humedad elevada. El evento es indoor, así que la lluvia exterior no afecta la carrera, pero el calor y la humedad del ambiente sí impactan en el rendimiento general.',
    logistica: [
      'Acapulco está a 4-5h en auto desde CDMX. Hay vuelos directos desde el aeropuerto Juan N. Álvarez pero con opciones limitadas.',
      'Alojamiento: la Costera Miguel Alemán concentra hoteles frente al mar de distintos rangos de precio.',
      'Clima en septiembre: 30-34°C con humedad alta. Es temporada de lluvias pero el evento es indoor.',
      'Hidratación: fundamental en este clima. Aumentá la ingesta de líquidos los días previos.',
    ],
    dato_local: 'Acapulco 2025 tuvo 763 finishers en su primera edición completa.',
    eventos_previos: [
      { año: 2025, finishers: 763, slug_resultado: 'acapulco/2025' },
    ],
    proximos_latam: ['mexico-city', 'puebla'],
    faqs: [
      { q: '¿Cuándo es Hyrox Acapulco 2026?', a: 'El 5 de septiembre de 2026.' },
      { q: '¿Cuántos finishers tuvo Acapulco 2025?', a: '763 finishers en su primera edición completa.' },
      { q: '¿Cómo afecta el calor de Acapulco al rendimiento?', a: 'A nivel del mar con 30-34°C y humedad alta, los tiempos son similares o un poco más lentos que en altitud media. El calor compensa la ventaja del oxígeno.' },
      { q: '¿Cómo llego a Acapulco?', a: 'En auto desde CDMX (4-5h) o en vuelo desde el aeropuerto Juan N. Álvarez. Los vuelos tienen opciones limitadas.' },
      { q: '¿Necesito clasificar?', a: 'No. Hyrox es abierto a cualquier atleta.' },
    ],
    articulosBlog: ['que-es-hyrox', 'como-prepararte-para-tu-primer-hyrox'],
  },
]

export function getCiudadBySlug(slug: string): Ciudad | null {
  return ciudades.find((c) => c.slug === slug) ?? null
}

export function getStatusLabel(status: CiudadStatus): string {
  const map: Record<CiudadStatus, string> = {
    'on-sale': 'Inscripciones abiertas',
    'sold-out': 'Agotado',
    upcoming: 'Próximamente',
    past: 'Finalizado',
  }
  return map[status]
}

export function getStatusColor(status: CiudadStatus) {
  const map: Record<CiudadStatus, { bg: string; text: string }> = {
    'on-sale': { bg: '#EAF3DE', text: '#3B6D11' },
    'sold-out': { bg: '#FCEBEB', text: '#A32D2D' },
    upcoming: { bg: '#FAEEDA', text: '#854F0B' },
    past: { bg: '#F1EFE8', text: '#5F5E5A' },
  }
  return map[status]
}

export const pesos = {
  openHombres: { sledPush: '152 kg', sledPull: '103 kg', farmerCarry: '2×24 kg', wallBalls: '9 kg / 100 reps' },
  openMujeres: { sledPush: '102 kg', sledPull: '78 kg', farmerCarry: '2×16 kg', wallBalls: '6 kg / 75 reps' },
  proHombres: { sledPush: '152 kg', sledPull: '103 kg', farmerCarry: '2×32 kg', wallBalls: '9 kg / 100 reps' },
  proMujeres: { sledPush: '102 kg', sledPull: '78 kg', farmerCarry: '2×24 kg', wallBalls: '6 kg / 75 reps' },
}

/** Artículos del blog para linking interno */
export const blogArticulos = [
  { slug: 'que-es-hyrox', titulo: '¿Qué es Hyrox? La guía completa' },
  { slug: 'hyrox-buenos-aires-2026', titulo: 'Hyrox Buenos Aires 2026' },
  { slug: 'como-prepararte-para-tu-primer-hyrox', titulo: 'Cómo prepararte para tu primer Hyrox' },
  { slug: 'hyrox-vs-crossfit', titulo: 'Hyrox vs CrossFit' },
  { slug: 'las-8-estaciones-de-hyrox', titulo: 'Las 8 estaciones de Hyrox' },
]
