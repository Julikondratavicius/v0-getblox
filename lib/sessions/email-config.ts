/**
 * Blox Sessions — configuración de correo, en un solo lugar.
 *
 * La API de inscripción y el panel de HQ leen de acá, así lo que el panel
 * informa es exactamente lo que la API hace. Se lee en cada llamada (no en el
 * import) para que el valor sea el del entorno real de ejecución.
 */

/**
 * Remitente compartido de Resend. Tiene un límite duro documentado por Resend:
 * sólo puede escribirle a la casilla dueña de la cuenta. Sirve para probar,
 * no para producción — y además suele caer en spam en Gmail, porque el dominio
 * `resend.dev` lo comparten miles de cuentas y no está alineado con Blox.
 */
export const SHARED_RESEND_SENDER = 'onboarding@resend.dev'
export const DEFAULT_SESSIONS_FROM = 'Blox Sessions <noreply@getblox.io>'
export const DEFAULT_SESSIONS_NOTIFICATION_EMAIL = 'getbloxapp@gmail.com'

/** Remitente efectivo de los mails de Sessions. */
export function sessionsFrom(): string {
  return process.env.SESSIONS_EMAIL_FROM?.trim() || DEFAULT_SESSIONS_FROM
}

/** Casilla interna que recibe el aviso de cada inscripción. */
export function sessionsNotificationEmail(): string {
  return process.env.SESSIONS_NOTIFICATION_EMAIL?.trim() || DEFAULT_SESSIONS_NOTIFICATION_EMAIL
}

/** Remitente del aviso operativo que recibe el equipo por cada inscripción. */
export function sessionsNotificationFrom(): string {
  return sessionsFrom()
}

/**
 * ¿Podemos escribirle a quien se anota?
 *
 * Sólo con un dominio propio verificado. Con el remitente compartido, Resend
 * rechaza cualquier destinatario que no sea el dueño de la cuenta.
 */
export function canEmailRegistrant(): boolean {
  return !sessionsFrom().includes(SHARED_RESEND_SENDER)
}
