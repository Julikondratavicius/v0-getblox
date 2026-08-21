/**
 * HQ — Fuente de datos.
 *
 * Lee Postgres con service_role (bypasea RLS: es el único modo de ver la
 * plataforma entera). SOLO se puede importar desde código de servidor.
 *
 * Regla de diseño: ninguna consulta puede tirar abajo el dashboard. Si una tabla
 * todavía no existe porque la migración no se corrió a mano, esa fuente vuelve
 * vacía y se reporta como aviso arriba de todo. El resto de las métricas siguen
 * funcionando.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export type Row = Record<string, unknown>

export type RawData = {
  trainers: Row[]
  clubs: Row[]
  squads: Row[]
  squadStaff: Row[]
  memberships: Row[]
  clients: Row[]
  players: Row[]
  routines: Row[]
  assignments: Row[]
  sessionLogs: Row[]
  clubEvents: Row[]
  callUps: Row[]
  checkins: Row[]
  playerMarks: Row[]
  clubNotes: Row[]
  wods: Row[]
  wodScores: Row[]
  testSessions: Row[]
  testResults: Row[]
  programs: Row[]
  programCheckins: Row[]
  feedback: Row[]
  waitlist: Row[]
  sessionRegistrations: Row[]
  clubInvitations: Row[]
  pushSubscriptions: Row[]
  onboardingEmails: Row[]
  messages: Row[]
  intelligenceDecisions: Row[]
  authUsers: AuthUser[]
  /** Fuentes que no respondieron, con el motivo. Se muestran en la UI. */
  warnings: string[]
  fetchedAt: string
}

export type AuthUser = {
  id: string
  email: string | null
  created_at: string | null
  last_sign_in_at: string | null
}

export function hqSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

const PAGE = 1000

/**
 * Trae una tabla completa paginando. Nunca lanza: ante cualquier error devuelve
 * lo que haya juntado y empuja el motivo a `warnings`.
 */
async function table(
  sb: SupabaseClient,
  warnings: string[],
  name: string,
  opts: { since?: { column: string; value: string }; maxRows?: number } = {},
): Promise<Row[]> {
  const max = opts.maxRows ?? 20000
  const out: Row[] = []

  for (let from = 0; from < max; from += PAGE) {
    let q = sb.from(name).select('*').range(from, from + PAGE - 1)
    if (opts.since) q = q.gte(opts.since.column, opts.since.value)

    const { data, error } = await q
    if (error) {
      warnings.push(`${name}: ${error.message}`)
      return out
    }
    const batch = (data ?? []) as Row[]
    out.push(...batch)
    if (batch.length < PAGE) break
  }

  return out
}

/** Usuarios de Auth — da `last_sign_in_at`, la única señal real de "entró". */
async function authUsers(sb: SupabaseClient, warnings: string[]): Promise<AuthUser[]> {
  const out: AuthUser[] = []
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) {
      warnings.push(`auth.users: ${error.message}`)
      return out
    }
    const users = data?.users ?? []
    out.push(
      ...users.map((u) => ({
        id: u.id,
        email: u.email ?? null,
        created_at: u.created_at ?? null,
        last_sign_in_at: u.last_sign_in_at ?? null,
      })),
    )
    if (users.length < 1000) break
  }
  return out
}

/**
 * Carga todo lo que el dashboard necesita, en paralelo.
 *
 * `sinceDays` recorta las tablas de eventos (no las de entidades: para cohortes
 * y antigüedad hace falta la historia completa, y son tablas chicas).
 */
export async function loadRawData(sinceDays = 400): Promise<RawData> {
  const sb = hqSupabase()
  const warnings: string[] = []
  const fetchedAt = new Date().toISOString()

  if (!sb) {
    return {
      ...emptyData(),
      warnings: [
        'Falta SUPABASE_SERVICE_ROLE_KEY (o NEXT_PUBLIC_SUPABASE_URL) en el entorno. Sin esa clave el dashboard no puede leer la plataforma.',
      ],
      fetchedAt,
    }
  }

  const since = new Date(Date.now() - sinceDays * 86400_000).toISOString()
  const t = (name: string, sinceCol?: string) =>
    table(sb, warnings, name, sinceCol ? { since: { column: sinceCol, value: since } } : {})

  const [
    trainers, clubs, squads, squadStaff, memberships,
    clients, players, routines, assignments, sessionLogs,
    clubEvents, callUps, checkins, playerMarks, clubNotes,
    wods, wodScores, testSessions, testResults, programs,
    programCheckins, feedback, waitlist, sessionRegistrations, clubInvitations,
    pushSubscriptions, onboardingEmails, messages, intelligenceDecisions, users,
  ] = await Promise.all([
    t('trainers'), t('clubs'), t('squads'), t('squad_staff'), t('workspace_memberships'),
    t('clients'), t('players'), t('routines'), t('routine_assignments'), t('session_logs', 'logged_at'),
    t('club_events'), t('event_call_ups'), t('event_checkins'), t('player_marks'), t('club_notes'),
    t('wods'), t('wod_scores'), t('test_sessions'), t('test_results'), t('programs'),
    t('program_checkins'), t('feedback'), t('waitlist_signups'), t('session_registrations'), t('club_invitations'),
    t('push_subscriptions'), t('onboarding_emails'), t('messages', 'sent_at'), t('intelligence_decisions'),
    authUsers(sb, warnings),
  ])

  return {
    trainers, clubs, squads, squadStaff, memberships,
    clients, players, routines, assignments, sessionLogs,
    clubEvents, callUps, checkins, playerMarks, clubNotes,
    wods, wodScores, testSessions, testResults, programs,
    programCheckins, feedback, waitlist, sessionRegistrations, clubInvitations,
    pushSubscriptions, onboardingEmails, messages, intelligenceDecisions,
    authUsers: users,
    warnings,
    fetchedAt,
  }
}

function emptyData(): Omit<RawData, 'warnings' | 'fetchedAt'> {
  return {
    trainers: [], clubs: [], squads: [], squadStaff: [], memberships: [],
    clients: [], players: [], routines: [], assignments: [], sessionLogs: [],
    clubEvents: [], callUps: [], checkins: [], playerMarks: [], clubNotes: [],
    wods: [], wodScores: [], testSessions: [], testResults: [], programs: [],
    programCheckins: [], feedback: [], waitlist: [], sessionRegistrations: [], clubInvitations: [],
    pushSubscriptions: [], onboardingEmails: [], messages: [], intelligenceDecisions: [],
    authUsers: [],
  }
}
