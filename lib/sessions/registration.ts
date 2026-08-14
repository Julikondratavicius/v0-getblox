import type { BloxSession } from './types'

/**
 * Blox Sessions — capa de inscripción.
 *
 * La landing no habla con Supabase: habla con un `SessionRegistrationAdapter`.
 * Hoy corre el adapter local (`createLocalAdapter`), que guarda la reserva en
 * el dispositivo. Cuando la Session exista como evento del club, se reemplaza
 * por un adapter que pegue a la API real — sin tocar un componente de UI.
 */

/**
 * Estado del atleta respecto de una Session.
 * Los tres valores del medio son los mismos que usa la convocatoria de club en
 * Blox, para que el día que se enchufe el evento real no haya traducción.
 */
export type SessionRegistrationStatus =
  | 'logged_out'
  | 'available'
  | 'available_with_restriction'
  | 'unavailable'
  | 'confirmed'

export type ReserveInput = {
  firstName: string
  lastName: string
  /** WhatsApp o email — un solo campo, el atleta elige. */
  contact: string
}

export type ReserveResult =
  | { ok: true }
  | { ok: false; message: string }

export interface SessionRegistrationAdapter {
  /** Estado conocido del atleta para esta Session. */
  getStatus(eventId: string): SessionRegistrationStatus
  /** Reserva de lugar para quien todavía no tiene cuenta en Blox. */
  reserve(eventId: string, input: ReserveInput): Promise<ReserveResult>
}

const STORAGE_PREFIX = 'blox_session_'

/**
 * Deep link al evento dentro de Blox.
 *
 * `/e/{id}` es el embudo de convocatoria que ya existe: resuelve la identidad
 * del jugador (token local o email), lo lleva a login si hace falta y lo deja
 * respondiendo disponible / con restricción / no disponible. Devuelve null
 * mientras la Session no tenga evento cargado.
 */
export function buildEventDeepLink(session: BloxSession): string | null {
  const id = session.registration.bloxEventId
  return id ? `/e/${id}` : null
}

/** Adapter local: sin red, sin costo, sin backend. Es el default de la landing. */
export function createLocalAdapter(): SessionRegistrationAdapter {
  return {
    getStatus(eventId) {
      if (typeof window === 'undefined') return 'logged_out'
      try {
        return window.localStorage.getItem(STORAGE_PREFIX + eventId)
          ? 'confirmed'
          : 'logged_out'
      } catch {
        return 'logged_out'
      }
    },

    async reserve(eventId, input) {
      const firstName = input.firstName.trim()
      const lastName = input.lastName.trim()
      const contact = input.contact.trim()

      if (firstName.length < 2) return { ok: false, message: 'Escribí tu nombre.' }
      if (lastName.length < 2) return { ok: false, message: 'Escribí tu apellido.' }
      if (!isValidContact(contact)) {
        return { ok: false, message: 'Dejanos un WhatsApp o un email para avisarte.' }
      }

      try {
        window.localStorage.setItem(
          STORAGE_PREFIX + eventId,
          JSON.stringify({ firstName, lastName, contact, at: new Date().toISOString() }),
        )
      } catch {
        // Sin localStorage (modo privado): la confirmación en pantalla igual vale.
      }

      return { ok: true }
    },
  }
}

/** Email común o teléfono de 8+ dígitos (con o sin +, espacios y guiones). */
export function isValidContact(value: string): boolean {
  const v = value.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true
  const digits = v.replace(/[^\d]/g, '')
  return /^[+\d][\d\s().-]+$/.test(v) && digits.length >= 8 && digits.length <= 15
}
