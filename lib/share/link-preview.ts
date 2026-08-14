/**
 * Preview de los links que se comparten (WhatsApp, Telegram, iMessage).
 *
 * Todo lo que el coach copia y pega —rutina, plan, partido, entrenamiento— sale
 * de acá con el mismo criterio: el que recibe el link tiene que entender QUÉ es
 * antes de abrirlo. Un link pelado en un grupo de 40 personas no se abre.
 *
 * Reglas del formato (aprendidas a los golpes):
 *  - WhatsApp corta el título alrededor de los 65 caracteres y la descripción
 *    alrededor de los 120. Escribimos para ese ancho, no para el ideal.
 *  - Lo primero que se lee tiene que decir el tipo de cosa ("Tu rutina",
 *    "Convocatoria"), no la marca. La marca ya va en el dominio y en la imagen.
 *  - Nada personal: estos links viajan a grupos y se reenvían.
 */

import type { Metadata } from 'next'

export const CLUB_TZ = 'America/Argentina/Buenos_Aires'

/** Cómo se ve el preview, en las dos superficies: metadata y tarjeta OG. */
export type SharePreview = {
  /** Etiqueta corta arriba de todo en la imagen ("RUTINA", "CONVOCATORIA"). */
  kicker: string
  /** Título del preview. Empieza por el tipo de cosa. */
  title: string
  /** Una línea, ~120 caracteres. Contexto + qué hacer al abrirlo. */
  description: string
  /** Renglones de contexto para la imagen (fecha, volumen, lugar). */
  lines: string[]
  /** Pie de la imagen: quién lo manda. */
  footer?: string
}

// ── Rutina / plan ────────────────────────────────────────────────────────────

export type RoutineShareInfo = {
  name?: string | null
  duration_weeks?: number | null
  day_count?: number | null
  exercise_count?: number | null
  coach_name?: string | null
  club_name?: string | null
}

/**
 * Una rutina de más de una semana ya no es "la rutina de hoy": es un plan.
 * El preview lo dice, porque cambia lo que el atleta espera al abrirlo.
 */
export function routinePreview(info: RoutineShareInfo | null): SharePreview {
  const name = clean(info?.name)
  const weeks = num(info?.duration_weeks)
  const days = num(info?.day_count)
  const exercises = num(info?.exercise_count)
  const author = clean(info?.club_name) ?? clean(info?.coach_name)

  const esPlan = (weeks ?? 0) > 1
  const kicker = esPlan ? 'PLAN DE ENTRENAMIENTO' : 'RUTINA'

  if (!name) {
    return {
      kicker: 'RUTINA',
      title: 'Tu rutina',
      description: 'Abrila, seguila y registrá cómo te fue.',
      lines: [],
    }
  }

  const lines = [
    esPlan && weeks ? plural(weeks, 'semana', 'semanas') : null,
    days ? plural(days, 'día', 'días') : null,
    exercises ? plural(exercises, 'ejercicio', 'ejercicios') : null,
  ].filter(isText)

  const volumen = lines.join(' · ')
  // El plan es masculino y la rutina femenina: "te lo comparte" / "te la comparte".
  const quien = author ? `Te ${esPlan ? 'lo' : 'la'} comparte ${author}.` : null
  const abrir = esPlan ? 'Abrilo y registrá cómo te va.' : 'Abrila y registrá cómo te fue.'

  return {
    kicker,
    title: truncate(`${esPlan ? 'Tu plan' : 'Tu rutina'}: ${name}`, 65),
    description: truncate(
      [volumen ? `${volumen}.` : null, quien, abrir].filter(isText).join(' '),
      120,
    ),
    lines,
    footer: author ?? undefined,
  }
}

// ── Evento de club (partido, entrenamiento, viaje…) ──────────────────────────

export type EventShareInfo = {
  type?: string | null
  title?: string | null
  starts_at?: string | null
  time_tbd?: boolean | null
  location?: string | null
  opponent?: string | null
  is_home?: boolean | null
  club_name?: string | null
}

const EVENT_KICKER: Record<string, string> = {
  partido: 'CONVOCATORIA',
  entrenamiento: 'ENTRENAMIENTO',
  gimnasio: 'GIMNASIO',
  fisio: 'FISIO',
  viaje: 'VIAJE',
  institucional: 'INSTITUCIONAL',
  reunion: 'REUNIÓN',
  evaluacion: 'EVALUACIÓN',
  recuperacion: 'RECUPERACIÓN',
  medica: 'MÉDICA',
  personalizado: 'AGENDA',
}

/** Qué se le pide al que abre el link, según el tipo de evento. */
const EVENT_CTA: Record<string, string> = {
  partido: 'Entrá y confirmá si estás.',
  entrenamiento: 'Entrá y confirmá tu disponibilidad.',
}

export function eventPreview(info: EventShareInfo | null): SharePreview {
  // Evento borrado, link mal copiado o base caída: preview neutro antes que uno
  // que invente un entrenamiento que no existe.
  if (!info) {
    return {
      kicker: 'AGENDA',
      title: 'Agenda del equipo',
      description: 'Entrá para ver el detalle y responder.',
      lines: [],
    }
  }

  const type = clean(info?.type) ?? 'entrenamiento'
  const kicker = EVENT_KICKER[type] ?? 'AGENDA'
  const club = clean(info?.club_name)
  const opponent = clean(info?.opponent)
  const location = clean(info?.location)
  const when = info?.starts_at ? formatEventWhen(info.starts_at, info.time_tbd) : ''
  const cta = EVENT_CTA[type] ?? 'Entrá y mirá los detalles.'

  // El partido se nombra por el cruce; el resto, por su título.
  const nombre =
    type === 'partido' && opponent
      ? `${club ?? 'Tu equipo'} vs ${opponent}`
      : clean(info?.title) ?? (kicker.charAt(0) + kicker.slice(1).toLowerCase())

  const encabezado =
    type === 'partido'
      ? `Convocatoria: ${nombre}`
      : club
        ? `${nombre} — ${club}`
        : nombre

  const lines = [when || null, location, type === 'partido' && info?.is_home === false ? 'De visitante' : null].filter(isText)

  return {
    kicker,
    title: truncate(encabezado, 65),
    description: truncate([...lines, cta].filter(isText).join(' · '), 120),
    lines,
    footer: club ?? undefined,
  }
}

/**
 * Fecha del evento en hora de Argentina.
 *
 * Se formatea con Intl y zona explícita porque esto corre en el server de
 * Vercel (UTC): sin la zona, un partido de las 20:00 del sábado aparece como
 * domingo en el preview.
 */
export function formatEventWhen(iso: string, timeTbd?: boolean | null): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  // Intl mete una coma después del día ("domingo, 16 de agosto"); en el preview
  // se lee mejor corrida.
  const fecha = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: CLUB_TZ,
  }).format(date).replace(',', '')

  if (timeTbd) return `${cap(fecha)} · Horario a definir`

  const hora = new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: CLUB_TZ,
  }).format(date)

  return `${cap(fecha)} · ${hora} hs`
}

// ── Blox Session (evento presencial, landing pública) ────────────────────────

export type SessionShareInfo = {
  edition?: string | null
  headline?: string | null
  stamp?: string | null
  venue?: string | null
  description?: string | null
}

export function sessionPreview(info: SessionShareInfo | null): SharePreview {
  const edition = clean(info?.edition)
  const stamp = clean(info?.stamp)
  const venue = clean(info?.venue)

  if (!edition) {
    return {
      kicker: 'BLOX SESSIONS',
      title: 'Blox Sessions',
      description: 'Experiencias presenciales de performance. Mirá la próxima edición.',
      lines: [],
    }
  }

  return {
    kicker: 'BLOX SESSIONS',
    title: truncate(edition, 65),
    description: truncate(
      [stamp, venue, clean(info?.description)].filter(isText).join(' · '),
      120,
    ),
    lines: [stamp, venue].filter(isText),
  }
}

// ── App del atleta ───────────────────────────────────────────────────────────

/**
 * Link personal del atleta (/c/[token]). A propósito no dice el nombre de
 * nadie: el coach lo manda uno a uno, pero después se reenvía.
 */
export const ATHLETE_APP_PREVIEW: SharePreview = {
  kicker: 'TU ESPACIO',
  title: 'Tu entrenamiento en Blox',
  description: 'Tus rutinas, tu agenda y tus marcas, en un solo lugar. Entrá y arrancá.',
  lines: ['Rutinas', 'Agenda', 'Marcas'],
  footer: 'BLOX',
}

// ── Metadata de Next ─────────────────────────────────────────────────────────

/**
 * Metadata completa para una página compartible.
 *
 * Tres cosas que no son obvias:
 *
 * 1. Sin `og:image` NO hay preview. WhatsApp no arma la tarjeta solo con
 *    título y descripción: muestra la URL pelada, que es lo que veníamos
 *    viendo. La imagen tiene que ser ≥1200×630, PNG o JPG, menos de 300 KB y
 *    responder 200 SIN redirects.
 *
 * 2. `openGraph` en una página PISA el del layout raíz (Next no hace merge
 *    profundo). Por eso repetimos siteName y locale acá: sin esto, el preview
 *    pierde el "Blox" del pie.
 *
 * 3. La URL de la imagen sale absoluta contra `metadataBase` (www.getblox.io),
 *    así el crawler no come el redirect de apex a www.
 */
export function shareMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string
  description: string
  /** Path absoluto dentro del sitio, ej: `/r/abc123`. */
  path: string
  /** Path de la imagen 1200×630, ej: `/og/rutina/abc123`. */
  image: string
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: 'Blox',
      locale: 'es_AR',
      url: path,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    // Fuera de los buscadores: son links con token, no páginas del sitio. No
    // afecta al preview — los crawlers de mensajería no miran esta directiva.
    robots: { index: false, follow: false },
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function clean(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function plural(count: number, singular: string, plural_: string): string {
  return `${count} ${count === 1 ? singular : plural_}`
}

function cap(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1).trimEnd()}…`
}
