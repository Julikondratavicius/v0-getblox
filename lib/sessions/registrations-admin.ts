import { hqSupabase } from '@/lib/hq/source'
import { listSessionSlugs, getSession } from './events'
import {
  canEmailRegistrant,
  sessionsFrom,
  sessionsNotificationEmail,
  sessionsNotificationFrom,
  SHARED_RESEND_SENDER,
} from './email-config'

/**
 * Lectura de inscripciones para HQ.
 *
 * Existe porque el mail no puede ser el registro de quién se anotó: si Resend
 * lo manda a spam o lo rechaza, la información se pierde. Acá la fuente de
 * verdad es Postgres, y el panel dice además por qué un aviso no salió.
 */

export type SessionRegistrationRow = {
  id: string
  eventId: string
  firstName: string
  lastName: string
  email: string
  createdAt: string | null
  /** null = el aviso interno nunca se confirmó como enviado. */
  notifiedAt: string | null
}

export type RegistrationsDiagnostics = {
  supabaseReady: boolean
  /** false = falta correr la migración; la landing rechaza inscripciones. */
  tableExists: boolean
  resendConfigured: boolean
  from: string
  notificationFrom: string
  notificationEmail: string
  /** Con remitente compartido, quien se anota no puede recibir confirmación. */
  usingSharedSender: boolean
  canEmailRegistrant: boolean
  problems: string[]
}

export type RegistrationsReport = {
  diagnostics: RegistrationsDiagnostics
  rows: SessionRegistrationRow[]
  byEvent: { eventId: string; edition: string; total: number; sinAviso: number }[]
  fetchedAt: string
}

type DbRow = {
  id: string
  event_id: string
  first_name: string
  last_name: string
  email: string
  created_at: string | null
  notified_at: string | null
}

export async function loadSessionRegistrations(): Promise<RegistrationsReport> {
  const problems: string[] = []
  const supabase = hqSupabase()

  const diagnostics: RegistrationsDiagnostics = {
    supabaseReady: Boolean(supabase),
    tableExists: false,
    resendConfigured: Boolean(process.env.RESEND_API_KEY),
    from: sessionsFrom(),
    notificationFrom: sessionsNotificationFrom(),
    notificationEmail: sessionsNotificationEmail(),
    usingSharedSender: sessionsFrom().includes(SHARED_RESEND_SENDER),
    canEmailRegistrant: canEmailRegistrant(),
    problems,
  }

  if (!diagnostics.resendConfigured) {
    problems.push('Falta RESEND_API_KEY: las inscripciones se guardan pero no sale ningún aviso.')
  }

  if (diagnostics.usingSharedSender) {
    problems.push(
      `La confirmación al inscripto sigue usando el remitente compartido (${SHARED_RESEND_SENDER}), ` +
        'por eso está bloqueada hasta configurar SESSIONS_EMAIL_FROM. ' +
        `El aviso interno sale por separado desde ${diagnostics.notificationFrom}.`,
    )
  }

  if (!supabase) {
    problems.push('Falta SUPABASE_SERVICE_ROLE_KEY o NEXT_PUBLIC_SUPABASE_URL: no se puede leer nada.')
    return { diagnostics, rows: [], byEvent: [], fetchedAt: new Date().toISOString() }
  }

  const { data, error } = await supabase
    .from('session_registrations')
    .select('id, event_id, first_name, last_name, email, created_at, notified_at')
    .order('created_at', { ascending: false })
    .limit(1000)

  if (error) {
    const missing =
      error.code === 'PGRST205' || error.code === '42P01' || /not found/i.test(error.message)
    if (missing) {
      problems.push(
        'La tabla session_registrations NO existe. Correr supabase/migrations/20260814170000_session_registrations.sql. ' +
          'Hasta entonces la landing rechaza las inscripciones en vez de perderlas en silencio.',
      )
    } else {
      problems.push(`Error leyendo session_registrations: ${error.message}`)
    }
    return { diagnostics, rows: [], byEvent: [], fetchedAt: new Date().toISOString() }
  }

  diagnostics.tableExists = true

  const rows: SessionRegistrationRow[] = ((data ?? []) as DbRow[]).map((r) => ({
    id: r.id,
    eventId: r.event_id,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    createdAt: r.created_at,
    notifiedAt: r.notified_at,
  }))

  const eventIds = Array.from(new Set([...listSessionSlugs(), ...rows.map((r) => r.eventId)]))
  const byEvent = eventIds
    .map((eventId) => {
      const mine = rows.filter((r) => r.eventId === eventId)
      return {
        eventId,
        edition: getSession(eventId)?.edition ?? eventId,
        total: mine.length,
        sinAviso: mine.filter((r) => !r.notifiedAt).length,
      }
    })
    .filter((e) => e.total > 0 || getSession(e.eventId))

  const sinAviso = rows.filter((r) => !r.notifiedAt).length
  if (sinAviso > 0) {
    problems.push(
      `${sinAviso} inscripción(es) sin aviso confirmado: están guardadas, pero el mail no salió. Contactalas a mano.`,
    )
  }

  return { diagnostics, rows, byEvent, fetchedAt: new Date().toISOString() }
}
