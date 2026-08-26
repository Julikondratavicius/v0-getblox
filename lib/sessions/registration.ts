import { normalizeSessionEmail } from './email'

/**
 * Blox Sessions — capa de inscripción.
 *
 * La landing no habla con Supabase: habla con un `SessionRegistrationAdapter`.
 * El adapter habla con la API de Sessions, que persiste y deduplica cada alta.
 * El dispositivo conserva solamente una marca local para reconocer al visitante
 * cuando vuelve a abrir la landing.
 */

/** Estado conocido del visitante para esta Session. */
export type SessionRegistrationStatus =
  | 'logged_out'
  | 'confirmed'

/** Campos del formulario. El error viaja etiquetado para poder mostrarlo
 *  debajo del input que lo provocó, nunca como un cartel suelto al final. */
export type RegistrationField = 'firstName' | 'lastName' | 'email'

export type FieldErrors = Partial<Record<RegistrationField, string>>

export type ReserveInput = {
  firstName: string
  lastName: string
  email: string
  /** Honeypot: una persona nunca lo ve ni lo completa. */
  website?: string
}

export type ReserveResult =
  | { ok: true }
  | { ok: false; message: string; field?: RegistrationField }

export interface SessionRegistrationAdapter {
  /** Estado conocido del atleta para esta Session. */
  getStatus(eventId: string): SessionRegistrationStatus
  /** Reserva de lugar para quien todavía no tiene cuenta en Blox. */
  reserve(eventId: string, input: ReserveInput): Promise<ReserveResult>
}

/** Orden de los campos en el formulario: define a cuál mandar el foco primero. */
export const REGISTRATION_FIELD_ORDER: RegistrationField[] = ['firstName', 'lastName', 'email']

/**
 * Valida los tres campos de una sola pasada.
 *
 * Devuelve TODOS los errores juntos —no el primero— para que quien deja dos
 * campos vacíos los vea señalados a la vez y no de a uno por intento.
 */
export function validateRegistration(input: {
  firstName: string
  lastName: string
  email: string
}): FieldErrors {
  const errors: FieldErrors = {}

  if (input.firstName.trim().length < 2) errors.firstName = 'Escribí tu nombre.'
  if (input.lastName.trim().length < 2) errors.lastName = 'Escribí tu apellido.'
  if (!normalizeSessionEmail(input.email)) errors.email = 'Escribí un email válido.'

  return errors
}

// V3 permite reintentar las reservas que la versión anterior confirmó aunque
// Resend hubiera rechazado la notificación.
const STORAGE_PREFIX = 'blox_session_registration_v3_'

type RegistrationResponse = { ok?: boolean; error?: string; field?: RegistrationField }

/** Adapter real: guarda en Supabase a través de una API server-side. */
export function createApiAdapter(): SessionRegistrationAdapter {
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

      // Red de seguridad: el formulario ya validó, pero el adapter es público.
      const errors = validateRegistration({ firstName, lastName, email: input.email })
      const firstInvalid = REGISTRATION_FIELD_ORDER.find((field) => errors[field])
      if (firstInvalid) {
        return { ok: false, message: errors[firstInvalid]!, field: firstInvalid }
      }

      const email = normalizeSessionEmail(input.email)!

      try {
        const response = await fetch('/api/sessions/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            firstName,
            lastName,
            email,
            website: input.website ?? '',
          }),
        })

        const payload = (await response.json().catch(() => ({}))) as RegistrationResponse
        if (!response.ok) {
          return {
            ok: false,
            message: payload.error ?? 'No pudimos reservar tu lugar. Probá de nuevo.',
            field: payload.field,
          }
        }

        try {
          window.localStorage.setItem(
            STORAGE_PREFIX + eventId,
            JSON.stringify({ firstName, lastName, email, at: new Date().toISOString() }),
          )
        } catch {
          // Sin localStorage (modo privado): la inscripción del servidor igual vale.
        }

        return { ok: true }
      } catch {
        return { ok: false, message: 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.' }
      }
    },
  }
}

export function isValidSessionEmail(value: string): boolean {
  return normalizeSessionEmail(value) !== null
}
