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
  partnerLine: 'KSC Recovery × Blox',

  meta: {
    title: 'Session Recovery 01 — KSC × Blox | Club Los Caranchos',
    description:
      'Una mañana de recovery, performance y competencia para el plantel superior de rugby de Los Caranchos. Sábado 5 de septiembre, 10:00 a 12:00. 30 lugares.',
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
    name: 'Club Los Caranchos',
  },

  audience: 'Plantel superior de rugby',

  hero: {
    headline: ['Recuperar también', 'es entrenar.'],
    body: 'Una experiencia de recovery y performance creada para el plantel superior de rugby de Los Caranchos.',
    primaryCta: 'Confirmar asistencia',
    secondaryCta: 'Conocer la experiencia',
    capacityLabel: '30 lugares',
    media: {
      src: null,
      alt: 'Plantel superior de Los Caranchos entrando en calor antes de un entrenamiento',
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
    image: { src: null, alt: 'Herramientas de recuperación de KSC Recovery' },
  },

  partners: {
    headline: 'El ecosistema también forma parte.',
    body: 'Marcas vinculadas al entrenamiento, nutrición, indumentaria y accesorios acompañarán la Session con productos, experiencias y premios.',
    items: [
      { name: 'Partner 01', category: 'Nutrition' },
      { name: 'Partner 02', category: 'Training' },
      { name: 'Partner 03', category: 'Apparel' },
      { name: 'Partner 04', category: 'Equipment' },
    ],
  },

  details: [
    { label: 'Fecha', value: 'Sábado', hint: '05.09' },
    { label: 'Horario', value: '10:00 → 12:00' },
    { label: 'Lugar', value: 'Club Los Caranchos' },
    { label: 'Participantes', value: 'Plantel superior', hint: 'Rugby' },
    { label: 'Cupos', value: 'Hasta', hint: '30 jugadores' },
    { label: 'Experiencia', value: 'Recovery · Performance · Challenge' },
  ],

  registration: {
    // ── Punto de integración con Blox ──────────────────────────────────────
    // Cuando la Session exista como evento del club, pegar acá su uuid: el CTA
    // pasa a abrir /e/{uuid} (convocatoria real) en vez de la reserva de lugar.
    bloxEventId: null,
    capacity: 30,
    publicUrl: 'https://www.getblox.io/session-recovery-01',
    qr: { src: null, alt: 'Código QR para abrir la Session desde el teléfono' },

    eyebrow: '30 lugares',
    headline: 'Tu lugar empieza acá.',
    body: 'Session Recovery está dirigida exclusivamente al plantel superior de rugby de Los Caranchos. Los lugares son limitados.',
    cta: 'Confirmar mi asistencia',
    microcopy: 'Toma menos de 30 segundos.',
  },

  faq: [
    {
      q: '¿Quién puede participar?',
      a: 'La Session está dirigida exclusivamente al plantel superior de rugby de Los Caranchos.',
    },
    {
      q: '¿Cuándo es?',
      a: 'Sábado 5 de septiembre, de 10:00 a 12:00 hs.',
    },
    {
      q: '¿Dónde?',
      a: 'En el Club Los Caranchos.',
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
      a: 'La actividad está prevista para realizarse en los espacios definidos del club. Cualquier cambio por condiciones climáticas se comunica previamente.',
    },
    {
      q: '¿Cómo confirmo asistencia?',
      a: 'Desde esta misma página, con tu cuenta de Blox. Si todavía no tenés cuenta, reservás tu lugar y te llega la información antes de la Session.',
    },
  ],

  finalCta: {
    eyebrow: '05 · 09',
    headline: 'Recovery is part of performance.',
    lines: ['Dos horas.', 'Un plantel.', 'Una experiencia diseñada alrededor del atleta.'],
    cta: 'Quiero estar',
    footnote: 'Club Los Caranchos · Plantel Superior Rugby',
    media: { src: null, alt: 'Plantel superior de Los Caranchos después de un partido' },
  },
}

const SESSIONS: readonly BloxSession[] = [SESSION_RECOVERY_01]

export function getSession(slug: string): BloxSession | null {
  return SESSIONS.find((s) => s.slug === slug) ?? null
}

export function listSessionSlugs(): string[] {
  return SESSIONS.map((s) => s.slug)
}
