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

export type ReserveInput = {
  firstName: string
  lastName: string
  email: string
  /** Honeypot: una persona nunca lo ve ni lo completa. */
  website?: string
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

// V2 evita tomar como confirmadas las reservas locales de la versión anterior,
// que todavía no habían llegado al backend.
const STORAGE_PREFIX = 'blox_session_registration_v2_'

type RegistrationResponse = { ok?: boolean; error?: string }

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
      const email = normalizeSessionEmail(input.email)

      if (firstName.length < 2) return { ok: false, message: 'Escribí tu nombre.' }
      if (lastName.length < 2) return { ok: false, message: 'Escribí tu apellido.' }
      if (!email) {
        return { ok: false, message: 'Escribí un email válido.' }
      }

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
