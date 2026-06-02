export type CiudadStatus = 'on-sale' | 'sold-out' | 'upcoming' | 'past'

export type EventoPrevio = {
  año: number
  finishers: number
  slug_resultado: string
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
  dato_local: string | null
  eventos_previos: EventoPrevio[]
  proximos_latam: string[]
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
    status: 'on-sale',
    ticketsUrl: 'https://hyrox.com/find-my-race/',
    temperatura: '10–15°C (invierno)',
    transporte:
      'Subte línea D (Scalabrini Ortiz o Plaza Italia, 5 min caminando). Buses 15, 29, 55, 64.',
    descripcion:
      'Buenos Aires recibe a Hyrox por primera vez en La Rural, el predio ferial icónico de Palermo. Junio es invierno porteño — temperaturas frescas, ideales para correr. El venue tiene fácil acceso en transporte público desde cualquier punto de la ciudad.',
    dato_local:
      'La Rural tiene más de 40.000 m² cubiertos. El Pabellón Azul, donde se monta la pista, tiene techo de 14 metros de altura.',
    eventos_previos: [],
    proximos_latam: ['sao-paulo', 'mexico-city'],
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
    transporte:
      'Metro línea 2-Verde (Consolação) o Línea 4-Amarilla (Higienópolis-Mackenzie) según venue definitivo.',
    descripcion:
      'São Paulo es el evento más grande de Hyrox en Sudamérica. La ciudad más poblada de LATAM tiene una comunidad de fitness funcional muy activa — los resultados anteriores muestran niveles competitivos comparables a eventos europeos.',
    dato_local:
      'Brasil tiene el mayor número de finishers de Hyrox en LATAM. São Paulo 2025 tuvo 223 finishers, Fortaleza 199.',
    eventos_previos: [{ año: 2025, finishers: 223, slug_resultado: 'sao-paulo/2025' }],
    proximos_latam: ['rio-de-janeiro', 'buenos-aires'],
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
    descripcion:
      'Río de Janeiro suma su edición 2026 en noviembre. El calor húmedo de verano carioca es un factor a tener en cuenta en la preparación — los splits de carrera suelen ser más lentos que en venues de invierno europeo.',
    dato_local:
      'Río 2025 tuvo 403 finishers. Es el segundo evento más grande de Hyrox en Brasil después de São Paulo.',
    eventos_previos: [{ año: 2025, finishers: 403, slug_resultado: 'rio-de-janeiro/2025' }],
    proximos_latam: ['sao-paulo', 'buenos-aires'],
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
    descripcion:
      'Fortaleza es el evento de Hyrox más al norte de Sudamérica. Clima tropical todo el año — la preparación para atletas locales requiere adaptación al calor húmedo permanente.',
    dato_local:
      'Fortaleza 2026 tuvo 199 finishers — el evento más pequeño de Brasil pero en crecimiento.',
    eventos_previos: [{ año: 2026, finishers: 199, slug_resultado: 'fortaleza/2026' }],
    proximos_latam: ['sao-paulo', 'rio-de-janeiro'],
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
    transporte:
      'Metro línea 7 (El Rosario) + Metrobús. La altitud (2.240 msnm) afecta el rendimiento aeróbico.',
    descripcion:
      'Ciudad de México es el evento más grande de Hyrox en México. El factor altitud (2.240 msnm) es clave: los tiempos de carrera son sistemáticamente más lentos que a nivel del mar. Si venís de otra ciudad, llegá 2-3 días antes para aclimatarte.',
    dato_local:
      'CDMX 2025 tuvo 1.250 finishers — el evento más grande de México. La altitud hace que los splits de running sean 10-15% más lentos que en eventos a nivel del mar.',
    eventos_previos: [
      { año: 2025, finishers: 1250, slug_resultado: 'mexico-city/2025' },
      { año: 2024, finishers: 550, slug_resultado: 'ciudad-de-mexico/2024' },
    ],
    proximos_latam: ['guadalajara', 'monterrey'],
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
    transporte: 'Tren Ligero o Macrobús según venue. La ciudad es más manejable que CDMX.',
    descripcion:
      'Guadalajara es la segunda ciudad más grande de México y uno de los centros de fitness funcional más activos del país. La altitud moderada (1.560 msnm) tiene efecto sobre el rendimiento aeróbico, aunque menor que CDMX.',
    dato_local:
      'Guadalajara 2025 tuvo 344 finishers y 551 en la edición 2026 ya completada — crecimiento del 60% interanual.',
    eventos_previos: [
      { año: 2026, finishers: 551, slug_resultado: 'guadalajara/2026' },
      { año: 2025, finishers: 344, slug_resultado: 'guadalajara/2025' },
    ],
    proximos_latam: ['mexico-city', 'monterrey'],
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
    descripcion:
      'Monterrey es el evento de Hyrox más al norte de México. La ciudad industrial más importante del país tiene una comunidad fitness muy activa y resultados competitivos consistentes con los de CDMX.',
    dato_local:
      'Monterrey 2026 tuvo 2.129 finishers — el evento más grande de México en la temporada actual, superando ampliamente a CDMX.',
    eventos_previos: [
      { año: 2026, finishers: 2129, slug_resultado: 'monterrey/2026' },
      { año: 2025, finishers: 555, slug_resultado: 'monterrey/2025' },
    ],
    proximos_latam: ['mexico-city', 'guadalajara'],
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
    descripcion:
      'Cancún añade el factor caribeño a Hyrox: calor húmedo, atletas internacionales (muchos turistas de fitness que combinan viaje y competencia) y una atmósfera diferente a los eventos urbanos. El calor es el principal factor de rendimiento.',
    dato_local:
      'Cancún 2026 tuvo 784 finishers — número significativo para una ciudad turística, con alta proporción de atletas internacionales.',
    eventos_previos: [{ año: 2026, finishers: 784, slug_resultado: 'cancun/2026' }],
    proximos_latam: ['mexico-city', 'puebla'],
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
    descripcion:
      'Puebla comparte con CDMX el factor altitud (2.135 msnm) pero tiene un ambiente más tranquilo y organizado. Es una de las ciudades de Hyrox con más crecimiento interanual en México.',
    dato_local:
      'Puebla 2026 tuvo 551 finishers. La altitud similar a CDMX implica splits de running consistentemente más lentos que a nivel del mar.',
    eventos_previos: [{ año: 2026, finishers: 551, slug_resultado: 'puebla/2026' }],
    proximos_latam: ['mexico-city', 'acapulco'],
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
    descripcion:
      'Acapulco a nivel del mar significa una variable diferente: el calor costero y la humedad pueden ser los factores de rendimiento más importantes. Los splits de running a nivel del mar son más rápidos que en ciudades de altitud, pero el calor los equilibra.',
    dato_local:
      'Acapulco 2025 tuvo 763 finishers — uno de los eventos más grandes de México en su primera edición completa.',
    eventos_previos: [{ año: 2025, finishers: 763, slug_resultado: 'acapulco/2025' }],
    proximos_latam: ['mexico-city', 'puebla'],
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
