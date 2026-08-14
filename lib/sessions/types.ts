/**
 * Blox Sessions — tipos del sistema de eventos.
 *
 * Una "Session" es una experiencia presencial de Blox junto a un partner.
 * Todo el contenido de la landing vive en un objeto `BloxSession` (ver
 * `lib/sessions/events.ts`): cambiando ese objeto se lanza la próxima edición
 * sin tocar un solo componente.
 */

/** Slot de imagen. Si `src` es null, el componente dibuja una composición
 *  abstracta de marca en su lugar (nunca un recuadro vacío). */
export type SessionMedia = {
  src: string | null
  /** Alt real de la foto. Obligatorio cuando hay `src`. */
  alt: string
}

/** Un módulo de la experiencia (las cuatro estaciones de la mañana). */
export type SessionExperience = {
  /** '01' … '04' — se muestra como índice editorial. */
  index: string
  /** Nombre corto de la estación. Ej: 'Recovery'. */
  name: string
  /** Verbo en imperativo. Ej: 'Recuperá mejor.' */
  headline: string
  body: string
  /** Microcopy de cierre, en tono de manifiesto. */
  kicker: string
  /** Señales/etiquetas opcionales (las usa el Performance Lab). */
  tags?: readonly string[]
}

/** Partner principal de la Session (hoy: KSC Recovery). */
export type SessionFeaturedPartner = {
  eyebrow: string
  name: string
  /** Párrafos del bloque editorial. */
  body: readonly string[]
  logo: SessionMedia
  image: SessionMedia
  cta?: { label: string; href: string }
}

/** Marca del ecosistema que acompaña la Session. */
export type SessionPartner = {
  name: string
  category: string
  logoSrc?: string
  href?: string
}

/** Una fila del bloque de información del evento. */
export type SessionDetail = {
  label: string
  /** Línea principal, tipográficamente grande. */
  value: string
  /** Línea secundaria opcional. */
  hint?: string
}

/** Métrica ilustrativa del bloque Blox Intelligence.
 *  No son datos reales: representan cómo se lee el contexto de un atleta. */
export type SessionSignal = {
  label: string
  value: string
  /** 0–1. Alimenta la barra de intensidad del gráfico. */
  level: number
}

export type SessionFAQItem = { q: string; a: string }

/**
 * Configuración de inscripción.
 *
 * `bloxEventId` es el punto de integración real: cuando la Session existe como
 * evento del club en Blox, se completa con su uuid y el CTA pasa a abrir
 * `/e/{bloxEventId}` — el mismo embudo de convocatoria que ya usa el club
 * (resuelve identidad, pide login y ofrece disponible / con restricción /
 * no disponible). Mientras esté en null, el CTA abre la reserva de lugar.
 */
export type SessionRegistrationConfig = {
  bloxEventId: string | null
  /** Cupo total de la Session. */
  capacity: number
  /** URL absoluta de la landing — la que codifica el QR de escritorio. */
  publicUrl: string
  /** QR listo para imprimir/escanear. Ver `docs/blox-sessions.md`. */
  qr: SessionMedia
}

/** Una edición de Blox Sessions. */
export type BloxSession = {
  slug: string
  /** Identificador estable del evento dentro del sistema Sessions. */
  eventId: string
  /** 'Session Recovery' */
  name: string
  /** 'SESSION RECOVERY 01' — el rótulo editorial. */
  edition: string
  partnerLine: string

  meta: {
    title: string
    description: string
  }

  when: {
    /** ISO con offset — fuente de verdad para structured data. */
    startsAt: string
    endsAt: string
    /** '05.09' */
    shortDate: string
    /** 'Sábado' */
    weekday: string
    /** '10:00 → 12:00' */
    timeRange: string
    /** '05.09 · 10:00 HS' */
    stamp: string
  }

  venue: {
    name: string
    /** Ciudad/dirección para structured data. Opcional hasta confirmarla. */
    address?: string
  }

  audience: string

  hero: {
    headline: readonly [string, string]
    body: string
    primaryCta: string
    secondaryCta: string
    capacityLabel: string
    media: SessionMedia
  }

  manifesto: {
    headline: string
    lines: readonly string[]
    closing: string
    body: string
  }

  experiences: {
    headline: string
    body: string
    items: readonly SessionExperience[]
  }

  intelligence: {
    headline: string
    body: string
    signals: readonly SessionSignal[]
    resolveLabel: string
    closing: readonly string[]
  }

  featuredPartner: SessionFeaturedPartner

  partners: {
    headline: string
    body: string
    items: readonly SessionPartner[]
  }

  details: readonly SessionDetail[]

  registration: SessionRegistrationConfig & {
    eyebrow: string
    headline: string
    body: string
    cta: string
    microcopy: string
  }

  faq: readonly SessionFAQItem[]

  finalCta: {
    eyebrow: string
    headline: string
    lines: readonly string[]
    cta: string
    footnote: string
    media: SessionMedia
  }
}
