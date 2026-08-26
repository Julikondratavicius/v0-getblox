import type { BloxSession } from './types'

/**
 * Blox Sessions — registro de ediciones.
 *
 * Para lanzar la próxima Session: copiar este objeto, cambiar slug, fecha,
 * sede, partner y copy. La landing se arma sola a partir de acá.
 */

const SESSION_RECOVERY_01: BloxSession = {
  slug: 'session-recovery-01',
  eventId: 'session-recovery-01',
  name: 'Session Recovery',
  edition: 'Session Recovery 01',
  partnerLine: 'Recovery × Performance',

  meta: {
    title: 'Session Recovery 01 — Recovery & Performance',
    description:
      'Una experiencia de rugby performance para potenciar la recuperación, leer las señales del cuerpo y volver mejor al próximo desafío.',
  },

  when: {
    startsAt: '2026-09-05T10:00:00-03:00',
    endsAt: '2026-09-05T12:00:00-03:00',
    shortDate: '05.09',
    weekday: 'Sábado',
    timeRange: '10:00 → 12:00',
    stamp: '05.09 · 10:00 HS',
  },

  venue: {
    name: 'Ubicación a confirmar',
  },

  hero: {
    headline: ['Recuperar también', 'es entrenar.'],
    body: 'Una experiencia de rugby performance para potenciar la recuperación, entender las señales del cuerpo y volver mejor al próximo desafío.',
    primaryCta: 'Confirmar asistencia',
    secondaryCta: 'Conocer la experiencia',
    formatLabel: 'Recovery · Performance',
    media: {
      src: null,
      alt: 'Atletas entrando en calor antes de una experiencia de performance',
    },
  },

  manifesto: {
    headline: 'La performance no termina cuando termina el entrenamiento.',
    lines: [
      'Cómo dormiste.',
      'Cómo recuperaste.',
      'Cómo responde tu cuerpo.',
      'Cómo llegás al próximo estímulo.',
    ],
    closing: 'Cada señal importa.',
    body: 'Session Recovery nace para acercar esas señales al atleta y convertirlas en una experiencia concreta.',
  },

  experiences: {
    headline: 'Una mañana. Cuatro experiencias.',
    body: 'Recovery, conocimiento, performance y competencia en un formato diseñado para participar, no para mirar.',
    items: [
      {
        index: '01',
        name: 'Recovery',
        headline: 'Recuperá mejor.',
        body: 'Experiencias prácticas junto a KSC Recovery para conocer y probar distintas herramientas de recuperación.',
        kicker: 'Probá. Entendé. Recuperá.',
      },
      {
        index: '02',
        name: 'Active Recovery',
        headline: 'Prepará el cuerpo para volver.',
        body: 'Movilidad, descarga y diferentes estrategias aplicables después del entrenamiento y la competencia.',
        kicker: 'Recovery también es movimiento.',
      },
      {
        index: '03',
        name: 'Blox Performance Lab',
        headline: 'Escuchá las señales.',
        body: 'Un espacio para entender cómo llega el atleta a través de señales simples de bienestar, recuperación y readiness.',
        kicker: 'Lo que sentís también es información.',
        tags: ['Sueño', 'Fatiga', 'Soreness', 'Recuperación', 'Disponibilidad'],
      },
      {
        index: '04',
        name: 'Blox Challenge',
        headline: 'Competí.',
        body: 'Una dinámica corta por equipos donde fuerza, estrategia y espíritu competitivo entran en juego.',
        kicker: 'Porque seguimos siendo jugadores de rugby.',
        tags: ['Leaderboard', 'Final', 'Premios'],
      },
    ],
  },

  intelligence: {
    headline: 'El cuerpo deja señales.',
    body: 'Cada entrenamiento genera información. Blox conecta cómo entrenás, cómo recuperás y cómo llegás al próximo estímulo para darle más contexto a cada decisión.',
    // Valores ilustrativos: muestran la forma del dato, no el dato de nadie.
    signals: [
      { label: 'Recovery', value: '78%', level: 0.78 },
      { label: 'Sleep', value: '7.4 h', level: 0.82 },
      { label: 'Fatigue', value: 'Low', level: 0.3 },
      { label: 'Readiness', value: 'Good', level: 0.74 },
      { label: 'Available', value: 'Yes', level: 1 },
    ],
    resolveLabel: 'Athlete context',
    closing: ['Más contexto.', 'Mejores decisiones.', 'Mejor cuidado del atleta.'],
  },

  featuredPartner: {
    eyebrow: 'Recovery partner',
    name: 'KSC Recovery',
    body: [
      'KSC será parte central de la experiencia, acercando herramientas, conocimiento y prácticas de recovery directamente a los jugadores.',
      'La idea no es solamente conocer cómo funciona el recovery. Es experimentarlo.',
    ],
    logo: { src: null, alt: 'Logo de KSC Recovery' },
    image: { src: '/sessions/session-recovery-01/ksc-recovery.png', alt: 'Atleta recuperando en un baño de hielo de KSC Recovery' },
    cta: { label: 'Conocer KSC Recovery', href: 'https://www.instagram.com/ksc.recovery/' },
  },

  partners: {
    headline: 'El ecosistema también forma parte.',
    body: 'Marcas vinculadas al entrenamiento, nutrición, indumentaria y accesorios acompañarán la Session con productos, experiencias y premios.',
    items: [
      // Primera marca real del ecosistema. Sin el archivo del logo se muestra
      // el nombre en versalitas, con la misma altura: la fila no se descuadra.
      {
        name: 'Delites',
        category: 'Indumentaria',
        logoSrc: '/sessions/session-recovery-01/delites.png',
      },
      { name: 'Partner 02', category: 'Nutrición' },
      { name: 'Partner 03', category: 'Entrenamiento' },
      { name: 'Partner 04', category: 'Equipamiento' },
    ],
  },

  details: [
    { label: 'Fecha', value: 'Sábado', hint: '05.09' },
    { label: 'Horario', value: '10:00 → 12:00' },
    { label: 'Formato', value: 'Experiencia', hint: 'presencial' },
    { label: 'Recovery', value: 'Herramientas', hint: 'y práctica' },
    { label: 'Performance', value: 'Señales', hint: 'y contexto' },
    { label: 'Cierre', value: 'Challenge', hint: 'por equipos' },
  ],

  registration: {
    publicUrl: 'https://www.getblox.io/session-recovery-01',
    qr: { src: null, alt: 'Código QR para abrir la Session desde el teléfono' },

    eyebrow: 'Inscripción abierta',
    headline: 'Tu lugar empieza acá.',
    body: 'Sumate a una experiencia práctica de recovery, movimiento y performance. Dejanos tus datos para confirmar tu asistencia.',
    cta: 'Confirmar mi asistencia',
    microcopy: 'Toma menos de 30 segundos. No compartimos tus datos.',
  },

  faq: [
    {
      q: '¿Para quién es esta Session?',
      a: 'Para personas que entrenan, compiten o trabajan alrededor del rugby y quieren incorporar mejores herramientas de recuperación y performance.',
    },
    {
      q: '¿Cuándo es?',
      a: 'Sábado 5 de septiembre, de 10:00 a 12:00 hs.',
    },
    {
      q: '¿Qué vamos a hacer?',
      a: 'La experiencia combina recovery, dinámicas de performance, actividades prácticas, challenge y presencia de marcas vinculadas al deporte.',
    },
    {
      q: '¿Tengo que llevar algo?',
      a: 'Solo indumentaria deportiva cómoda. Si se requiere algún elemento adicional se informa antes del evento.',
    },
    {
      q: '¿Qué pasa si llueve?',
      a: 'Si el clima obliga a cambiar el formato, el horario o la ubicación, te lo vamos a comunicar por email.',
    },
    {
      q: '¿Qué pasa si no puedo asistir?',
      a: 'Avisanos con tiempo para liberar tu lugar y dárselo a otra persona que quiera participar.',
    },
    {
      q: '¿Cómo confirmo asistencia?',
      a: 'Completá tu nombre, apellido y email desde cualquier botón de esta página. Si ese email ya está registrado, no se genera una inscripción duplicada.',
    },
  ],

  finalCta: {
    eyebrow: '05 · 09',
    headline: 'Recovery is part of performance.',
    lines: ['Recovery, movimiento y contexto.', 'Una experiencia para entender mejor tu cuerpo y volver listo para lo que sigue.'],
    cta: 'Quiero estar',
    footnote: 'Session Recovery 01 · Recovery · Performance · Challenge',
    media: { src: null, alt: 'Atletas después de una experiencia de recovery y performance' },
  },
}

const SESSIONS: readonly BloxSession[] = [SESSION_RECOVERY_01]

export function getSession(slug: string): BloxSession | null {
  return SESSIONS.find((s) => s.slug === slug) ?? null
}

export function listSessionSlugs(): string[] {
  return SESSIONS.map((s) => s.slug)
}
