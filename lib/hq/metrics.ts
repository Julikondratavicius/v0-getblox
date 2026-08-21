/**
 * HQ — Motor de métricas.
 *
 * Blox no tiene tabla de eventos de producto. La buena noticia es que no la
 * necesita: cada acción que mueve la aguja YA deja una fila con timestamp
 * (una rutina creada, un RSVP, un Pulse, una nota del cuerpo técnico). Este
 * módulo reconstruye un stream de actividad a partir de esas filas y calcula
 * todo lo demás encima.
 *
 * Consecuencia de diseño, a propósito: acá no hay page views ni sesiones de
 * navegación. Solo cosas que alguien HIZO. Es lo que se quería medir.
 *
 * Es una función pura: entra `RawData`, sale el árbol de métricas.
 */

import {
  AT_RISK_DAYS,
  DORMANT_DAYS,
  LAB_CLUB_SLUGS,
  LAB_TRAINER_IDS,
  classifyEmail,
  type AccountTier,
} from './config'
import type { RawData, Row } from './source'

// ── Helpers de lectura tolerante ────────────────────────────────────────────
const str = (r: Row, k: string): string | null => (typeof r[k] === 'string' ? (r[k] as string) : null)
const isTrue = (r: Row, k: string): boolean => r[k] === true

/** Primer valor no nulo entre varias columnas candidatas. */
const firstStr = (r: Row, ...keys: string[]): string | null => {
  for (const k of keys) {
    const v = str(r, k)
    if (v) return v
  }
  return null
}

// ── Tiempo (todo en hora de Argentina, UTC−3) ───────────────────────────────
const TZ_OFFSET_MS = 3 * 3600_000
const DAY_MS = 86_400_000

function localDate(iso: string): Date {
  return new Date(new Date(iso).getTime() - TZ_OFFSET_MS)
}

/** Lunes de la semana (YYYY-MM-DD) a la que pertenece un instante. */
export function weekKey(iso: string): string {
  const d = localDate(iso)
  const dow = (d.getUTCDay() + 6) % 7 // 0 = lunes
  const monday = new Date(d.getTime() - dow * DAY_MS)
  return monday.toISOString().slice(0, 10)
}

/** Las últimas `n` semanas, de más vieja a más nueva, terminando en la actual. */
function lastWeeks(n: number, now: Date): string[] {
  const current = weekKey(now.toISOString())
  const base = new Date(`${current}T00:00:00.000Z`).getTime()
  return Array.from({ length: n }, (_, i) =>
    new Date(base - (n - 1 - i) * 7 * DAY_MS).toISOString().slice(0, 10),
  )
}

function weekLabel(week: string): string {
  const [, m, d] = week.split('-')
  return `${d}/${m}`
}

const daysBetween = (a: string, b: string): number =>
  (new Date(b).getTime() - new Date(a).getTime()) / DAY_MS

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((x, y) => x - y)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

// ── Modelo ──────────────────────────────────────────────────────────────────

export type Side = 'admin' | 'atleta'

export type ActivityEvent = {
  at: string
  /** Tipo de acción. Es el vocabulario con el que se lee todo el dashboard. */
  type: string
  side: Side
  /** Quién la hizo: user id (admin) o athlete key (atleta). */
  actor: string
  /** A qué cuenta se imputa. */
  account: string
}

export type Account = {
  key: string
  kind: 'club' | 'coach'
  id: string
  name: string
  email: string | null
  plan: string
  tier: AccountTier
  createdAt: string | null
  operators: string[]
  athletes: string[]
}

export type AthleteMeta = {
  key: string
  name: string
  account: string
  createdAt: string | null
  userId: string | null
  archived: boolean
}

/** Acciones del atleta que cuentan como "respondió al club" (la NSM: WARP). */
const RESPONSE_TYPES = new Set(['rsvp', 'confirmacion', 'pulse'])

/** Acciones del admin que significan "puso trabajo adentro del producto". */
const WORK_TYPES = new Set(['rutina_creada', 'evento_creado', 'testeo', 'wod', 'programa', 'nota'])

export const TYPE_LABELS: Record<string, string> = {
  atleta_alta: 'Alta de atleta',
  rutina_creada: 'Rutina creada',
  rutina_asignada: 'Rutina asignada',
  evento_creado: 'Evento creado',
  convocatoria: 'Convocatoria decidida',
  nota: 'Nota del cuerpo técnico',
  testeo: 'Testeo',
  wod: 'WOD publicado',
  programa: 'Planificación',
  mensaje: 'Mensaje al atleta',
  decision_intel: 'Decisión sobre alerta',
  invitacion: 'Invitación a staff',
  rsvp: 'Respuesta de disponibilidad',
  confirmacion: 'Confirmación de convocatoria',
  pulse: 'Pulse post-entrenamiento',
  sesion: 'Sesión registrada',
  marca: 'Marca cargada',
  wod_score: 'Score de WOD',
  checkin: 'Check-in de bienestar',
  mensaje_atleta: 'Mensaje del atleta',
  feedback: 'Feedback enviado',
}

// ── Construcción del universo ───────────────────────────────────────────────

type Universe = {
  accounts: Map<string, Account>
  athletes: Map<string, AthleteMeta>
  events: ActivityEvent[]
}

function buildUniverse(raw: RawData): Universe {
  const accounts = new Map<string, Account>()
  const athletes = new Map<string, AthleteMeta>()
  const events: ActivityEvent[] = []

  const push = (
    at: string | null,
    type: string,
    side: Side,
    actor: string | null,
    account: string | null,
  ) => {
    if (!at || !account) return
    events.push({ at, type, side, actor: actor ?? 'desconocido', account })
  }

  // ── Cuentas de coach (una por trainer) ────────────────────────────────────
  for (const t of raw.trainers) {
    const id = str(t, 'id')
    if (!id) continue

    const email = str(t, 'email')
    const features = (t.features ?? {}) as Record<string, unknown>
    const isLab = LAB_TRAINER_IDS.includes(id) || isTrue(t, 'is_superadmin') || features.lab === true
    const tier: AccountTier = isLab ? 'lab' : classifyEmail(email)

    accounts.set(`coach:${id}`, {
      key: `coach:${id}`,
      kind: 'coach',
      id,
      name: str(t, 'name') ?? email ?? 'Coach sin nombre',
      email,
      plan: str(t, 'plan') ?? 'free',
      tier,
      createdAt: str(t, 'created_at'),
      operators: [id],
      athletes: [],
    })
  }

  // ── Cuentas de club ───────────────────────────────────────────────────────
  for (const c of raw.clubs) {
    const id = str(c, 'id')
    if (!id) continue
    const slug = str(c, 'slug') ?? ''
    accounts.set(`club:${id}`, {
      key: `club:${id}`,
      kind: 'club',
      id,
      name: str(c, 'name') ?? slug,
      email: null,
      plan: str(c, 'plan') ?? 'club',
      tier: LAB_CLUB_SLUGS.includes(slug) ? 'lab' : 'real',
      createdAt: str(c, 'created_at'),
      operators: [],
      athletes: [],
    })
  }

  // Staff del club → operadores de la cuenta de club.
  const squadClub = new Map<string, string>()
  for (const s of raw.squads) {
    const id = str(s, 'id')
    const club = str(s, 'club_id')
    if (id && club) squadClub.set(id, club)
  }
  const addOperator = (accountKey: string, userId: string | null) => {
    const acc = accounts.get(accountKey)
    if (!acc || !userId) return
    if (!acc.operators.includes(userId)) acc.operators.push(userId)
  }
  for (const s of raw.squadStaff) {
    const club = squadClub.get(str(s, 'squad_id') ?? '')
    if (club) addOperator(`club:${club}`, str(s, 'user_id'))
  }
  for (const m of raw.memberships) {
    if (str(m, 'workspace_type') !== 'club') continue
    addOperator(`club:${str(m, 'workspace_id')}`, str(m, 'user_id'))
  }

  const clubHasPlayers = new Set(
    raw.players.map((p) => str(p, 'club_id')).filter(Boolean) as string[],
  )

  // ── Atletas ───────────────────────────────────────────────────────────────
  // Identidad unificada: el jugador de club y el "cliente" del coach que están
  // linkeados son UNA persona. Sin esto, Caranchos contaría doble.
  const keyByPlayer = new Map<string, string>()
  const keyByClient = new Map<string, string>()
  const keyByUser = new Map<string, string>()
  const clientById = new Map<string, Row>()
  for (const c of raw.clients) {
    const id = str(c, 'id')
    if (id) clientById.set(id, c)
  }

  const registerAthlete = (meta: AthleteMeta) => {
    athletes.set(meta.key, meta)
    const acc = accounts.get(meta.account)
    if (acc && !acc.athletes.includes(meta.key)) acc.athletes.push(meta.key)
    if (meta.userId) keyByUser.set(meta.userId, meta.key)
  }

  for (const p of raw.players) {
    const id = str(p, 'id')
    const club = str(p, 'club_id')
    if (!id || !club) continue
    const clientId = str(p, 'client_id')
    const key = clientId ? `a:${clientId}` : `a:p${id}`
    const client = clientId ? clientById.get(clientId) : undefined
    const created = [str(p, 'created_at'), client ? str(client, 'created_at') : null]
      .filter(Boolean)
      .sort()[0] as string | undefined

    registerAthlete({
      key,
      name: str(p, 'full_name') ?? (client ? str(client, 'name') : null) ?? 'Atleta',
      account: `club:${club}`,
      createdAt: created ?? null,
      userId: str(p, 'user_id') ?? (client ? str(client, 'user_id') : null),
      archived: false,
    })
    keyByPlayer.set(id, key)
    if (clientId) keyByClient.set(clientId, key)
  }

  for (const c of raw.clients) {
    const id = str(c, 'id')
    const trainer = str(c, 'trainer_id')
    if (!id || !trainer || keyByClient.has(id)) continue
    const key = `a:${id}`
    registerAthlete({
      key,
      name: str(c, 'name') ?? 'Atleta',
      account: `coach:${trainer}`,
      createdAt: str(c, 'created_at'),
      userId: str(c, 'user_id'),
      archived: Boolean(str(c, 'archived_at')),
    })
    keyByClient.set(id, key)
  }

  const athleteAccount = (key: string | undefined): string | null =>
    key ? (athletes.get(key)?.account ?? null) : null

  // Clubes vacíos (sin staff, sin jugadores) → laboratorio.
  for (const acc of accounts.values()) {
    if (acc.kind !== 'club') continue
    if (acc.operators.length === 0 && !clubHasPlayers.has(acc.id)) acc.tier = 'lab'
  }

  // ── Stream de actividad del ADMIN ─────────────────────────────────────────
  for (const c of raw.clients) {
    const trainer = str(c, 'trainer_id')
    push(str(c, 'created_at'), 'atleta_alta', 'admin', trainer, trainer ? `coach:${trainer}` : null)
  }

  const routineTrainer = new Map<string, string>()
  for (const r of raw.routines) {
    const id = str(r, 'id')
    const trainer = str(r, 'trainer_id')
    if (id && trainer) routineTrainer.set(id, trainer)
    push(str(r, 'created_at'), 'rutina_creada', 'admin', trainer, trainer ? `coach:${trainer}` : null)
  }

  for (const a of raw.assignments) {
    const trainer = routineTrainer.get(str(a, 'routine_id') ?? '') ?? null
    // La rutina puede ser de un coach pero el atleta vivir en un club: se imputa
    // a la cuenta del atleta cuando existe, que es donde se ve el trabajo.
    const account =
      athleteAccount(keyByClient.get(str(a, 'client_id') ?? '')) ?? (trainer ? `coach:${trainer}` : null)
    push(str(a, 'assigned_at'), 'rutina_asignada', 'admin', trainer, account)
  }

  const eventClub = new Map<string, string>()
  for (const e of raw.clubEvents) {
    const id = str(e, 'id')
    const club = str(e, 'club_id')
    if (id && club) eventClub.set(id, club)
    push(str(e, 'created_at'), 'evento_creado', 'admin', str(e, 'created_by'), club ? `club:${club}` : null)
  }

  for (const n of raw.clubNotes) {
    if (str(n, 'deleted_at')) continue
    const club = str(n, 'club_id')
    push(str(n, 'created_at'), 'nota', 'admin', str(n, 'author_id'), club ? `club:${club}` : null)
  }

  for (const t of raw.testSessions) {
    const club = str(t, 'club_id')
    const trainer = str(t, 'trainer_id')
    const account = club ? `club:${club}` : trainer ? `coach:${trainer}` : null
    push(str(t, 'created_at'), 'testeo', 'admin', firstStr(t, 'created_by', 'trainer_id'), account)
  }

  for (const w of raw.wods) {
    const coach = str(w, 'coach_id')
    push(firstStr(w, 'published_at', 'created_at'), 'wod', 'admin', coach, coach ? `coach:${coach}` : null)
  }

  for (const p of raw.programs) {
    const club = str(p, 'club_id')
    const trainer = str(p, 'trainer_id')
    push(
      str(p, 'created_at'),
      'programa',
      'admin',
      trainer,
      club ? `club:${club}` : trainer ? `coach:${trainer}` : null,
    )
  }

  for (const m of raw.messages) {
    if (str(m, 'direction') !== 'outbound') continue
    const trainer = str(m, 'trainer_id')
    const account =
      athleteAccount(keyByClient.get(str(m, 'client_id') ?? '')) ?? (trainer ? `coach:${trainer}` : null)
    push(firstStr(m, 'sent_at', 'created_at'), 'mensaje', 'admin', trainer, account)
  }

  for (const d of raw.intelligenceDecisions) {
    const club = str(d, 'club_id')
    push(str(d, 'created_at'), 'decision_intel', 'admin', str(d, 'author_id'), club ? `club:${club}` : null)
  }

  for (const i of raw.clubInvitations) {
    const club = str(i, 'club_id')
    push(str(i, 'created_at'), 'invitacion', 'admin', str(i, 'invited_by'), club ? `club:${club}` : null)
  }

  // ── Stream de actividad del ATLETA ────────────────────────────────────────
  for (const l of raw.sessionLogs) {
    const key = keyByClient.get(str(l, 'client_id') ?? '')
    push(str(l, 'logged_at'), 'sesion', 'atleta', key ?? null, athleteAccount(key))
  }

  for (const cu of raw.callUps) {
    const key = keyByPlayer.get(str(cu, 'player_id') ?? '')
    const club = eventClub.get(str(cu, 'event_id') ?? '')
    const account = club ? `club:${club}` : athleteAccount(key)
    push(str(cu, 'availability_declared_at'), 'rsvp', 'atleta', key ?? null, account)
    if (str(cu, 'status')) push(str(cu, 'responded_at'), 'confirmacion', 'atleta', key ?? null, account)
    if (str(cu, 'call_up_decided_at')) {
      push(str(cu, 'call_up_decided_at'), 'convocatoria', 'admin', str(cu, 'call_up_decided_by'), account)
    }
  }

  for (const ch of raw.checkins) {
    if (str(ch, 'status') !== 'responded') continue
    const key = keyByPlayer.get(str(ch, 'player_id') ?? '')
    const club = str(ch, 'club_id')
    push(
      firstStr(ch, 'responded_at', 'created_at'),
      'pulse',
      'atleta',
      key ?? null,
      club ? `club:${club}` : athleteAccount(key),
    )
  }

  for (const m of raw.playerMarks) {
    const key = keyByPlayer.get(str(m, 'player_id') ?? '')
    const club = str(m, 'club_id')
    push(str(m, 'created_at'), 'marca', 'atleta', key ?? null, club ? `club:${club}` : athleteAccount(key))
  }

  for (const s of raw.wodScores) {
    const key = keyByUser.get(str(s, 'athlete_id') ?? '')
    push(str(s, 'created_at'), 'wod_score', 'atleta', key ?? null, athleteAccount(key))
  }

  for (const c of raw.programCheckins) {
    const key = keyByClient.get(str(c, 'client_id') ?? '')
    push(str(c, 'created_at'), 'checkin', 'atleta', key ?? null, athleteAccount(key))
  }

  for (const m of raw.messages) {
    if (str(m, 'direction') !== 'inbound') continue
    const key = keyByClient.get(str(m, 'client_id') ?? '')
    push(firstStr(m, 'sent_at', 'created_at'), 'mensaje_atleta', 'atleta', key ?? null, athleteAccount(key))
  }

  for (const f of raw.feedback) {
    if (str(f, 'source') !== 'athlete') continue
    const key = keyByUser.get(str(f, 'user_id') ?? '')
    push(str(f, 'created_at'), 'feedback', 'atleta', key ?? null, athleteAccount(key))
  }

  events.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
  return { accounts, athletes, events }
}

// ── Salida ──────────────────────────────────────────────────────────────────

export type WeekPoint = {
  week: string
  label: string
  cuentasNuevas: number
  atletasNuevos: number
  cuentasActivas: number
  atletasActivos: number
  warp: number
  accionesAdmin: number
  accionesAtleta: number
  sesiones: number
  eventos: number
}

export type Kpi = {
  id: string
  label: string
  value: number
  unit?: string
  previous: number | null
  /** Por qué esta métrica importa y qué hacer si se mueve. */
  why: string
  section: string
}

export type FunnelStep = { label: string; count: number; hint: string; medianDays: number | null }

export type CohortRow = { cohort: string; label: string; size: number; retention: (number | null)[] }

export type AccountRow = {
  key: string
  name: string
  kind: 'club' | 'coach'
  plan: string
  tier: AccountTier
  email: string | null
  createdAt: string | null
  atletas: number
  atletasActivos7: number
  accionesAdmin7: number
  accionesAdmin28: number
  respuestasAtleta28: number
  ultimaAccionAdmin: string | null
  ultimaAccionAtleta: string | null
  estado: 'activa' | 'en riesgo' | 'dormida' | 'sin arrancar'
  diasHastaValor: number | null
}

export type AthleteRow = {
  key: string
  name: string
  account: string
  accountName: string
  createdAt: string | null
  tieneCuenta: boolean
  acciones28: number
  ultimaAccion: string | null
  estado: 'activo' | 'dormido' | 'nunca activó'
}

export type VoiceItem = {
  at: string
  text: string
  source: string
  who: string
  accountName: string
}

export type TimelineEvent = ActivityEvent & { actorName: string; accountName: string }

export type Metrics = {
  fetchedAt: string
  warnings: string[]
  filters: { equipo: boolean; lab: boolean }
  totals: {
    cuentas: number
    cuentasClub: number
    cuentasCoach: number
    atletas: number
    atletasConCuenta: number
    eventosTotales: number
  }
  kpis: Kpi[]
  series: WeekPoint[]
  funnelCuentas: FunnelStep[]
  funnelAtletas: FunnelStep[]
  cohortesAtletas: CohortRow[]
  cohortesCuentas: CohortRow[]
  loopClub: {
    eventos28: number
    eventosConRespuesta: number
    tasaRespuesta: number | null
    medianaHorasPrimeraRespuesta: number | null
    pulseEnviados: number
    pulseRespondidos: number
    tasaPulse: number | null
    convocatorias28: number
  }
  adopcion: { type: string; label: string; cuentas: number; atletas: number; acciones: number }[]
  accounts: AccountRow[]
  athletes: AthleteRow[]
  riesgo: {
    cuentasEnRiesgo: AccountRow[]
    cuentasSinArrancar: AccountRow[]
    atletasDormidos: AthleteRow[]
    atletasNuncaActivados: AthleteRow[]
  }
  adquisicion: {
    waitlist28: number
    waitlistTotal: number
    inscripcionesSessions28: number
    inscripcionesSessionsTotal: number
    invitacionesEnviadas: number
    invitacionesAceptadas: number
    tasaAceptacion: number | null
    pushActivos: number
  }
  voz: VoiceItem[]
  eventosRecientes: TimelineEvent[]
  ttv: { medianaDias: number | null; cuentasConValor: number; cuentasTotales: number }
}

export type AccountDetail = {
  account: Account
  athletes: AthleteRow[]
  timeline: TimelineEvent[]
  series: WeekPoint[]
  resumen: {
    acciones28: number
    accionesAtleta28: number
    atletasActivos7: number
    primeraAccion: string | null
    ultimaAccion: string | null
    diasHastaValor: number | null
  }
}

/** Ficha de una cuenta: para pasar de "algo se apagó" a "esto pasó". */
export function buildAccountDetail(
  raw: RawData,
  key: string,
  opts: { weeks: number; now?: Date },
): AccountDetail | null {
  const now = opts.now ?? new Date()
  const { accounts, athletes, events } = buildUniverse(raw)
  const account = accounts.get(key)
  if (!account) return null

  const own = events.filter((e) => e.account === key)
  const weeks = lastWeeks(opts.weeks, now)
  const weekIndex = new Map(weeks.map((w, i) => [w, i]))
  const d7 = new Date(now.getTime() - 7 * DAY_MS).toISOString()
  const d14 = new Date(now.getTime() - 14 * DAY_MS).toISOString()
  const d28 = new Date(now.getTime() - 28 * DAY_MS).toISOString()

  const series: WeekPoint[] = weeks.map((w) => ({
    week: w,
    label: weekLabel(w),
    cuentasNuevas: 0,
    atletasNuevos: 0,
    cuentasActivas: 0,
    atletasActivos: 0,
    warp: 0,
    accionesAdmin: 0,
    accionesAtleta: 0,
    sesiones: 0,
    eventos: 0,
  }))
  const activePerWeek = weeks.map(() => new Set<string>())

  const lastByAthlete = new Map<string, string>()
  const actions28 = new Map<string, number>()
  const activos7 = new Set<string>()
  let accionesAdmin28 = 0
  let accionesAtleta28 = 0

  for (const e of own) {
    const i = weekIndex.get(weekKey(e.at))
    if (i !== undefined) {
      const p = series[i]!
      if (e.side === 'admin') p.accionesAdmin++
      else {
        p.accionesAtleta++
        activePerWeek[i]!.add(e.actor)
      }
    }
    if (e.side === 'atleta') {
      lastByAthlete.set(e.actor, e.at)
      if (e.at >= d28) {
        accionesAtleta28++
        actions28.set(e.actor, (actions28.get(e.actor) ?? 0) + 1)
      }
      if (e.at >= d7) activos7.add(e.actor)
    } else if (e.at >= d28) {
      accionesAdmin28++
    }
  }
  series.forEach((p, i) => {
    p.atletasActivos = activePerWeek[i]!.size
  })

  const athleteRows: AthleteRow[] = account.athletes
    .map((k) => athletes.get(k))
    .filter((a): a is AthleteMeta => Boolean(a))
    .map((a): AthleteRow => {
      const last = lastByAthlete.get(a.key) ?? null
      return {
        key: a.key,
        name: a.name,
        account: a.account,
        accountName: account.name,
        createdAt: a.createdAt,
        tieneCuenta: Boolean(a.userId),
        acciones28: actions28.get(a.key) ?? 0,
        ultimaAccion: last,
        estado: last ? (last >= d14 ? 'activo' : 'dormido') : 'nunca activó',
      }
    })
    .sort((a, b) => b.acciones28 - a.acciones28)

  const nameByUser = new Map<string, string>()
  for (const t of raw.trainers) {
    const id = str(t, 'id')
    if (id) nameByUser.set(id, str(t, 'name') ?? str(t, 'email') ?? 'Staff')
  }
  for (const u of raw.authUsers) if (!nameByUser.has(u.id)) nameByUser.set(u.id, u.email ?? 'Usuario')

  const timeline: TimelineEvent[] = [...own]
    .reverse()
    .slice(0, 120)
    .map((e) => ({
      ...e,
      actorName:
        e.side === 'admin' ? (nameByUser.get(e.actor) ?? 'Staff') : (athletes.get(e.actor)?.name ?? 'Atleta'),
      accountName: account.name,
    }))

  const primeraAccion = own[0]?.at ?? null
  const ultimaAccion = own[own.length - 1]?.at ?? null
  const primeraRespuesta = own.find((e) => e.side === 'atleta')?.at ?? null

  return {
    account,
    athletes: athleteRows,
    timeline,
    series,
    resumen: {
      acciones28: accionesAdmin28,
      accionesAtleta28,
      atletasActivos7: activos7.size,
      primeraAccion,
      ultimaAccion,
      diasHastaValor:
        account.createdAt && primeraRespuesta
          ? Math.max(0, Math.round(daysBetween(account.createdAt, primeraRespuesta)))
          : null,
    },
  }
}

export function buildMetrics(
  raw: RawData,
  opts: { equipo: boolean; lab: boolean; weeks: number; now?: Date },
): Metrics {
  const now = opts.now ?? new Date()
  const nowMs = now.getTime()
  const universe = buildUniverse(raw)

  const allowed = new Set<AccountTier>(['real'])
  if (opts.equipo) allowed.add('equipo')
  if (opts.lab) allowed.add('lab')

  const accounts = [...universe.accounts.values()].filter((a) => allowed.has(a.tier))
  const accountByKey = new Map(accounts.map((a) => [a.key, a]))
  const athletes = [...universe.athletes.values()].filter((a) => accountByKey.has(a.account))
  const athleteByKey = new Map(athletes.map((a) => [a.key, a]))
  const events = universe.events.filter((e) => accountByKey.has(e.account))

  const weeks = lastWeeks(opts.weeks, now)
  const weekIndex = new Map(weeks.map((w, i) => [w, i]))
  const since = (days: number) => new Date(nowMs - days * DAY_MS).toISOString()
  const d7 = since(7)
  const d14 = since(14)
  const d28 = since(28)
  const prev7 = since(14)

  // ── Índices de actividad ──────────────────────────────────────────────────
  const adminEvents = events.filter((e) => e.side === 'admin')
  const athleteEvents = events.filter((e) => e.side === 'atleta')

  const lastByAccountAdmin = new Map<string, string>()
  const lastByAccountAthlete = new Map<string, string>()
  const lastByAthlete = new Map<string, string>()
  const firstByAthlete = new Map<string, string>()
  const firstByAccountWork = new Map<string, string>()
  const firstByAccountResponse = new Map<string, string>()

  for (const e of events) {
    if (e.side === 'admin') {
      lastByAccountAdmin.set(e.account, e.at)
      if (WORK_TYPES.has(e.type) && !firstByAccountWork.has(e.account)) firstByAccountWork.set(e.account, e.at)
    } else {
      lastByAccountAthlete.set(e.account, e.at)
      lastByAthlete.set(e.actor, e.at)
      if (!firstByAthlete.has(e.actor)) firstByAthlete.set(e.actor, e.at)
      if (!firstByAccountResponse.has(e.account)) firstByAccountResponse.set(e.account, e.at)
    }
  }

  const countIn = (list: ActivityEvent[], from: string, pred?: (e: ActivityEvent) => boolean): number =>
    list.filter((e) => e.at >= from && (!pred || pred(e))).length

  // ── Serie semanal ─────────────────────────────────────────────────────────
  const series: WeekPoint[] = weeks.map((w) => ({
    week: w,
    label: weekLabel(w),
    cuentasNuevas: 0,
    atletasNuevos: 0,
    cuentasActivas: 0,
    atletasActivos: 0,
    warp: 0,
    accionesAdmin: 0,
    accionesAtleta: 0,
    sesiones: 0,
    eventos: 0,
  }))
  const activeAccountsPerWeek = weeks.map(() => new Set<string>())
  const activeAthletesPerWeek = weeks.map(() => new Set<string>())
  const warpPerWeek = weeks.map(() => new Set<string>())

  for (const a of accounts) {
    if (!a.createdAt) continue
    const i = weekIndex.get(weekKey(a.createdAt))
    if (i !== undefined) series[i]!.cuentasNuevas++
  }
  for (const a of athletes) {
    if (!a.createdAt) continue
    const i = weekIndex.get(weekKey(a.createdAt))
    if (i !== undefined) series[i]!.atletasNuevos++
  }
  for (const e of events) {
    const i = weekIndex.get(weekKey(e.at))
    if (i === undefined) continue
    const point = series[i]!
    if (e.side === 'admin') {
      point.accionesAdmin++
      activeAccountsPerWeek[i]!.add(e.account)
      if (e.type === 'evento_creado') point.eventos++
    } else {
      point.accionesAtleta++
      activeAthletesPerWeek[i]!.add(e.actor)
      if (e.type === 'sesion') point.sesiones++
      if (RESPONSE_TYPES.has(e.type)) warpPerWeek[i]!.add(e.actor)
    }
  }
  series.forEach((p, i) => {
    p.cuentasActivas = activeAccountsPerWeek[i]!.size
    p.atletasActivos = activeAthletesPerWeek[i]!.size
    p.warp = warpPerWeek[i]!.size
  })

  // ── Actividad por cuenta / atleta ─────────────────────────────────────────
  const adminByAccount7 = new Map<string, number>()
  const adminByAccount28 = new Map<string, number>()
  const athleteRespByAccount28 = new Map<string, number>()
  const activeAthletesByAccount7 = new Map<string, Set<string>>()
  const athleteActions28 = new Map<string, number>()

  const bump = (map: Map<string, number>, key: string) => map.set(key, (map.get(key) ?? 0) + 1)

  for (const e of events) {
    if (e.side === 'admin') {
      if (e.at >= d7) bump(adminByAccount7, e.account)
      if (e.at >= d28) bump(adminByAccount28, e.account)
    } else {
      if (e.at >= d28) {
        bump(athleteRespByAccount28, e.account)
        bump(athleteActions28, e.actor)
      }
      if (e.at >= d7) {
        const set = activeAthletesByAccount7.get(e.account) ?? new Set<string>()
        set.add(e.actor)
        activeAthletesByAccount7.set(e.account, set)
      }
    }
  }

  const accountRows: AccountRow[] = accounts.map((a) => {
    const lastAdmin = lastByAccountAdmin.get(a.key) ?? null
    const lastAthlete = lastByAccountAthlete.get(a.key) ?? null
    const lastAny = [lastAdmin, lastAthlete].filter(Boolean).sort().pop() ?? null
    const firstResponse = firstByAccountResponse.get(a.key) ?? null

    let estado: AccountRow['estado']
    if (!lastAny) estado = 'sin arrancar'
    else {
      const days = (nowMs - new Date(lastAny).getTime()) / DAY_MS
      estado = days <= AT_RISK_DAYS ? 'activa' : days <= DORMANT_DAYS ? 'en riesgo' : 'dormida'
    }

    return {
      key: a.key,
      name: a.name,
      kind: a.kind,
      plan: a.plan,
      tier: a.tier,
      email: a.email,
      createdAt: a.createdAt,
      atletas: a.athletes.filter((k) => athleteByKey.has(k)).length,
      atletasActivos7: activeAthletesByAccount7.get(a.key)?.size ?? 0,
      accionesAdmin7: adminByAccount7.get(a.key) ?? 0,
      accionesAdmin28: adminByAccount28.get(a.key) ?? 0,
      respuestasAtleta28: athleteRespByAccount28.get(a.key) ?? 0,
      ultimaAccionAdmin: lastAdmin,
      ultimaAccionAtleta: lastAthlete,
      estado,
      diasHastaValor:
        a.createdAt && firstResponse
          ? Math.max(0, Math.round(daysBetween(a.createdAt, firstResponse)))
          : null,
    }
  })

  // Los "cascarones" (cuenta de coach vacía de alguien que en realidad opera un
  // club) ensucian toda tabla donde aparezcan. Se filtran acá, una sola vez.
  const meaningfulAccounts = accountRows.filter(
    (r) => r.atletas > 0 || r.accionesAdmin28 > 0 || r.estado !== 'sin arrancar',
  )

  const athleteRows: AthleteRow[] = athletes.map((a) => {
    const last = lastByAthlete.get(a.key) ?? null
    let estado: AthleteRow['estado'] = 'nunca activó'
    if (last) estado = last >= d14 ? 'activo' : 'dormido'
    return {
      key: a.key,
      name: a.name,
      account: a.account,
      accountName: accountByKey.get(a.account)?.name ?? '—',
      createdAt: a.createdAt,
      tieneCuenta: Boolean(a.userId),
      acciones28: athleteActions28.get(a.key) ?? 0,
      ultimaAccion: last,
      estado,
    }
  })

  // ── KPIs ──────────────────────────────────────────────────────────────────
  const uniqueActors = (list: ActivityEvent[], from: string, to?: string): number => {
    const set = new Set<string>()
    for (const e of list) if (e.at >= from && (!to || e.at < to)) set.add(e.actor)
    return set.size
  }

  const responseEvents = athleteEvents.filter((e) => RESPONSE_TYPES.has(e.type))
  const warpNow = uniqueActors(responseEvents, d7)
  const warpPrev = uniqueActors(responseEvents, prev7, d7)
  const atletasActivos7 = uniqueActors(athleteEvents, d7)
  const atletasActivosPrev = uniqueActors(athleteEvents, prev7, d7)
  const atletasActivos28 = uniqueActors(athleteEvents, d28)

  const cuentasActivas7 = new Set(adminEvents.filter((e) => e.at >= d7).map((e) => e.account)).size
  const cuentasActivasPrev = new Set(
    adminEvents.filter((e) => e.at >= prev7 && e.at < d7).map((e) => e.account),
  ).size

  const nuevasCuentas28 = accounts.filter((a) => a.createdAt && a.createdAt >= d28).length
  const nuevasCuentasPrev28 = accounts.filter(
    (a) => a.createdAt && a.createdAt >= since(56) && a.createdAt < d28,
  ).length

  const ttvValues = accountRows.map((r) => r.diasHastaValor).filter((v): v is number => v !== null)
  const ttvMedian = median(ttvValues)

  const stickiness = atletasActivos28 > 0 ? Math.round((atletasActivos7 / atletasActivos28) * 100) : 0

  // Tasa de respuesta a eventos (28 días) — el loop del club, en un número.
  const recentEventIds = new Set(
    raw.clubEvents
      .filter((e) => {
        const club = str(e, 'club_id')
        if (!club || !accountByKey.has(`club:${club}`)) return false
        const created = firstStr(e, 'created_at', 'starts_at')
        return Boolean(created && created >= d28)
      })
      .map((e) => str(e, 'id'))
      .filter(Boolean) as string[],
  )
  const recentCallUps = raw.callUps.filter((c) => recentEventIds.has(str(c, 'event_id') ?? ''))
  const respondidos = recentCallUps.filter((c) => str(c, 'availability_declared')).length
  const tasaRespuesta = recentCallUps.length > 0 ? Math.round((respondidos / recentCallUps.length) * 100) : null

  const eventOpenedAt = new Map<string, string>()
  for (const e of raw.clubEvents) {
    const id = str(e, 'id')
    const created = firstStr(e, 'availability_opens_at', 'created_at')
    if (id && created) eventOpenedAt.set(id, created)
  }
  const horasPrimeraRespuesta = median(
    recentCallUps
      .map((c) => {
        const declared = str(c, 'availability_declared_at')
        const opened = eventOpenedAt.get(str(c, 'event_id') ?? '')
        if (!declared || !opened) return null
        const hours = (new Date(declared).getTime() - new Date(opened).getTime()) / 3600_000
        return hours >= 0 ? hours : null
      })
      .filter((v): v is number => v !== null),
  )

  const checkins28 = raw.checkins.filter((c) => {
    const club = str(c, 'club_id')
    const at = firstStr(c, 'responded_at', 'created_at')
    return Boolean(club && accountByKey.has(`club:${club}`) && at && at >= d28)
  })
  const pulseRespondidos = checkins28.filter((c) => str(c, 'status') === 'responded').length

  const kpis: Kpi[] = [
    {
      id: 'warp',
      label: 'WARP — atletas que respondieron',
      value: warpNow,
      previous: warpPrev,
      section: 'North Star',
      why: 'La North Star del beachhead: atletas únicos que respondieron a un evento del club en los últimos 7 días. Si sube, el loop del club vive sin que nadie lo empuje. Si baja dos semanas seguidas, mirá primero el canal de aviso, no el producto.',
    },
    {
      id: 'atletas_activos',
      label: 'Atletas activos (7d)',
      value: atletasActivos7,
      previous: atletasActivosPrev,
      section: 'Uso',
      why: 'Cualquier acción real del atleta: RSVP, Pulse, sesión, marca. Es el numerador de todo. Un atleta cargado que no aparece acá todavía no existe para el negocio.',
    },
    {
      id: 'cuentas_activas',
      label: 'Cuentas activas (7d)',
      value: cuentasActivas7,
      previous: cuentasActivasPrev,
      section: 'Uso',
      why: 'Cuentas donde alguien del staff hizo algo esta semana. Es lo que un inversor lee como "clientes vivos". Cae antes que el churn: sirve de alerta temprana.',
    },
    {
      id: 'stickiness',
      label: 'Stickiness atletas (7d/28d)',
      value: stickiness,
      unit: '%',
      previous: null,
      section: 'Uso',
      why: 'De los atletas que usaron el producto en el mes, qué porción lo usó esta semana. Arriba de 40% hay hábito semanal; abajo de 20%, la app se abre solo cuando el coach empuja.',
    },
    {
      id: 'tasa_respuesta',
      label: 'Tasa de respuesta a eventos (28d)',
      value: tasaRespuesta ?? 0,
      unit: '%',
      previous: null,
      section: 'Loop del club',
      why: 'De todos los atletas a los que se les pidió responder, cuántos respondieron. Es la promesa central del producto para el cuerpo técnico. Abajo de 60% el coach vuelve al grupo de WhatsApp.',
    },
    {
      id: 'nuevas_cuentas',
      label: 'Cuentas nuevas (28d)',
      value: nuevasCuentas28,
      previous: nuevasCuentasPrev28,
      section: 'Crecimiento',
      why: 'Cuentas creadas en el último mes contra el mes anterior. Sin monetización todavía, este es el número de tracción que se muestra afuera.',
    },
    {
      id: 'ttv',
      label: 'Días hasta el primer valor',
      value: ttvMedian !== null ? Math.round(ttvMedian * 10) / 10 : 0,
      unit: 'd',
      previous: null,
      section: 'Activación',
      why: 'Mediana de días entre que se crea la cuenta y que el primer atleta responde algo. Es el tiempo hasta que el producto se demuestra solo. Bajarlo es la palanca más barata de retención.',
    },
    {
      id: 'atletas_totales',
      label: 'Atletas en la plataforma',
      value: athletes.length,
      previous: null,
      section: 'Crecimiento',
      why: 'Personas cargadas por sus coaches o clubes. Es el techo de la NSM: si esto sube y WARP no, el problema es activación, no adquisición.',
    },
  ]

  // ── Embudos ───────────────────────────────────────────────────────────────
  const cuentasConAtleta = accounts.filter((a) => a.athletes.some((k) => athleteByKey.has(k)))
  const cuentasConTrabajo = accounts.filter((a) => firstByAccountWork.has(a.key))
  const cuentasConRespuesta = accounts.filter((a) => firstByAccountResponse.has(a.key))

  const firstAthleteAt = new Map<string, string>()
  for (const a of athletes) {
    if (!a.createdAt) continue
    const current = firstAthleteAt.get(a.account)
    if (!current || a.createdAt < current) firstAthleteAt.set(a.account, a.createdAt)
  }

  const medianStep = (list: Account[], target: Map<string, string>): number | null =>
    median(
      list
        .map((a) => {
          const to = target.get(a.key)
          return a.createdAt && to ? daysBetween(a.createdAt, to) : null
        })
        .filter((v): v is number => v !== null && v >= 0),
    )

  const round1 = (v: number | null): number | null => (v === null ? null : Math.round(v * 10) / 10)

  const funnelCuentas: FunnelStep[] = [
    { label: 'Cuenta creada', count: accounts.length, hint: 'Todo club o coach dado de alta', medianDays: 0 },
    {
      label: 'Cargó su primer atleta',
      count: cuentasConAtleta.length,
      hint: 'Sin plantel no hay producto',
      medianDays: round1(medianStep(cuentasConAtleta, firstAthleteAt)),
    },
    {
      label: 'Puso trabajo adentro',
      count: cuentasConTrabajo.length,
      hint: 'Rutina, evento, testeo, nota o planificación',
      medianDays: round1(medianStep(cuentasConTrabajo, firstByAccountWork)),
    },
    {
      label: 'Un atleta le respondió',
      count: cuentasConRespuesta.length,
      hint: 'El momento en que el producto se demuestra solo',
      medianDays: round1(medianStep(cuentasConRespuesta, firstByAccountResponse)),
    },
  ]

  const atletasConCuenta = athletes.filter((a) => a.userId)
  const atletasConAccion = athletes.filter((a) => firstByAthlete.has(a.key))
  const atletasActivosAhora = athleteRows.filter((r) => r.estado === 'activo')

  const firstAthleteActionDelay = median(
    athletes
      .map((a) => {
        const first = firstByAthlete.get(a.key)
        return a.createdAt && first ? daysBetween(a.createdAt, first) : null
      })
      .filter((v): v is number => v !== null && v >= 0),
  )

  const funnelAtletas: FunnelStep[] = [
    { label: 'Cargado por su coach', count: athletes.length, hint: 'Está en el plantel', medianDays: 0 },
    {
      label: 'Tiene cuenta propia',
      count: atletasConCuenta.length,
      hint: 'Creó usuario y puede entrar solo',
      medianDays: null,
    },
    {
      label: 'Hizo algo alguna vez',
      count: atletasConAccion.length,
      hint: 'Respondió, registró o cargó algo',
      medianDays: round1(firstAthleteActionDelay),
    },
    {
      label: 'Sigue activo (14d)',
      count: atletasActivosAhora.length,
      hint: 'No se apagó después del primer uso',
      medianDays: null,
    },
  ]

  // ── Cohortes ──────────────────────────────────────────────────────────────
  const activityWeeksByActor = new Map<string, Set<string>>()
  const activityWeeksByAccount = new Map<string, Set<string>>()
  for (const e of events) {
    const w = weekKey(e.at)
    const byActor = activityWeeksByActor.get(e.actor) ?? new Set<string>()
    byActor.add(w)
    activityWeeksByActor.set(e.actor, byActor)
    const byAccount = activityWeeksByAccount.get(e.account) ?? new Set<string>()
    byAccount.add(w)
    activityWeeksByAccount.set(e.account, byAccount)
  }

  const buildCohorts = (
    entries: { key: string; firstAt: string | null }[],
    weeksByKey: Map<string, Set<string>>,
    span = 8,
  ): CohortRow[] => {
    const byCohort = new Map<string, string[]>()
    for (const e of entries) {
      if (!e.firstAt) continue
      const w = weekKey(e.firstAt)
      if (!weekIndex.has(w)) continue
      byCohort.set(w, [...(byCohort.get(w) ?? []), e.key])
    }
    const currentIdx = weeks.length - 1
    return [...byCohort.entries()]
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .map(([cohort, keys]) => {
        const start = weekIndex.get(cohort)!
        const retention = Array.from({ length: span }, (_, n) => {
          const idx = start + n
          if (idx > currentIdx) return null
          const target = weeks[idx]!
          const active = keys.filter((k) => weeksByKey.get(k)?.has(target)).length
          return keys.length > 0 ? Math.round((active / keys.length) * 100) : 0
        })
        return { cohort, label: weekLabel(cohort), size: keys.length, retention }
      })
  }

  const cohortesAtletas = buildCohorts(
    athletes.map((a) => ({ key: a.key, firstAt: firstByAthlete.get(a.key) ?? null })),
    activityWeeksByActor,
  )
  const cohortesCuentas = buildCohorts(
    accounts.map((a) => ({ key: a.key, firstAt: a.createdAt })),
    activityWeeksByAccount,
  )

  // ── Adopción por superficie (28 días) ─────────────────────────────────────
  const adopcionMap = new Map<string, { cuentas: Set<string>; atletas: Set<string>; acciones: number }>()
  for (const e of events) {
    if (e.at < d28) continue
    const entry = adopcionMap.get(e.type) ?? {
      cuentas: new Set<string>(),
      atletas: new Set<string>(),
      acciones: 0,
    }
    entry.cuentas.add(e.account)
    if (e.side === 'atleta') entry.atletas.add(e.actor)
    entry.acciones++
    adopcionMap.set(e.type, entry)
  }
  const adopcion = [...adopcionMap.entries()]
    .map(([type, v]) => ({
      type,
      label: TYPE_LABELS[type] ?? type,
      cuentas: v.cuentas.size,
      atletas: v.atletas.size,
      acciones: v.acciones,
    }))
    .sort((a, b) => b.acciones - a.acciones)

  // ── Adquisición ───────────────────────────────────────────────────────────
  const countSince = (rows: Row[], col: string, from: string) =>
    rows.filter((r) => {
      const v = str(r, col)
      return Boolean(v && v >= from)
    }).length

  const invitacionesAceptadas = raw.clubInvitations.filter((i) => str(i, 'status') === 'accepted').length

  // ── Voz del usuario ───────────────────────────────────────────────────────
  const voz: VoiceItem[] = []
  const pushVoice = (
    at: string | null,
    text: string | null,
    source: string,
    who: string,
    account: string | null,
  ) => {
    const clean = (text ?? '').trim()
    if (!at || clean.length < 2) return
    voz.push({
      at,
      text: clean.slice(0, 400),
      source,
      who,
      accountName: account ? (accountByKey.get(account)?.name ?? '—') : '—',
    })
  }

  const metaByClientId = new Map<string, AthleteMeta>()
  const metaByPlayerRowId = new Map<string, AthleteMeta>()
  for (const a of athletes) {
    if (a.key.startsWith('a:p')) metaByPlayerRowId.set(a.key.slice(3), a)
    else metaByClientId.set(a.key.slice(2), a)
  }
  const metaByPlayerId = new Map<string, AthleteMeta>()
  for (const p of raw.players) {
    const pid = str(p, 'id')
    const cid = str(p, 'client_id')
    if (!pid) continue
    const meta = cid ? metaByClientId.get(cid) : metaByPlayerRowId.get(pid)
    if (meta) metaByPlayerId.set(pid, meta)
  }

  for (const l of raw.sessionLogs) {
    const meta = metaByClientId.get(str(l, 'client_id') ?? '')
    if (!meta) continue
    pushVoice(str(l, 'logged_at'), str(l, 'comments'), 'Sesión', meta.name, meta.account)
  }
  for (const c of raw.checkins) {
    const meta = metaByPlayerId.get(str(c, 'player_id') ?? '')
    if (!meta) continue
    pushVoice(firstStr(c, 'responded_at', 'created_at'), str(c, 'note'), 'Pulse', meta.name, meta.account)
  }
  for (const c of raw.callUps) {
    const meta = metaByPlayerId.get(str(c, 'player_id') ?? '')
    if (!meta) continue
    pushVoice(
      str(c, 'availability_declared_at'),
      str(c, 'availability_note'),
      'Disponibilidad',
      meta.name,
      meta.account,
    )
  }
  for (const f of raw.feedback) {
    pushVoice(
      str(f, 'created_at'),
      str(f, 'message'),
      `Feedback ${str(f, 'category') ?? ''}`.trim(),
      str(f, 'source') === 'coach' ? 'Coach' : 'Atleta',
      null,
    )
  }
  voz.sort((a, b) => (a.at < b.at ? 1 : -1))

  // ── Timeline reciente ─────────────────────────────────────────────────────
  const nameByUser = new Map<string, string>()
  for (const t of raw.trainers) {
    const id = str(t, 'id')
    if (id) nameByUser.set(id, str(t, 'name') ?? str(t, 'email') ?? 'Staff')
  }
  for (const u of raw.authUsers) if (!nameByUser.has(u.id)) nameByUser.set(u.id, u.email ?? 'Usuario')

  const eventosRecientes: TimelineEvent[] = [...events]
    .reverse()
    .slice(0, 150)
    .map((e) => ({
      ...e,
      actorName:
        e.side === 'admin' ? (nameByUser.get(e.actor) ?? 'Staff') : (athleteByKey.get(e.actor)?.name ?? 'Atleta'),
      accountName: accountByKey.get(e.account)?.name ?? '—',
    }))

  return {
    fetchedAt: raw.fetchedAt,
    warnings: raw.warnings,
    filters: { equipo: opts.equipo, lab: opts.lab },
    totals: {
      cuentas: meaningfulAccounts.length,
      cuentasClub: meaningfulAccounts.filter((a) => a.kind === 'club').length,
      cuentasCoach: meaningfulAccounts.filter((a) => a.kind === 'coach').length,
      atletas: athletes.length,
      atletasConCuenta: atletasConCuenta.length,
      eventosTotales: events.length,
    },
    kpis,
    series,
    funnelCuentas,
    funnelAtletas,
    cohortesAtletas,
    cohortesCuentas,
    loopClub: {
      eventos28: recentEventIds.size,
      eventosConRespuesta: new Set(
        recentCallUps.filter((c) => str(c, 'availability_declared')).map((c) => str(c, 'event_id')),
      ).size,
      tasaRespuesta,
      medianaHorasPrimeraRespuesta:
        horasPrimeraRespuesta === null ? null : Math.round(horasPrimeraRespuesta * 10) / 10,
      pulseEnviados: checkins28.length,
      pulseRespondidos,
      tasaPulse: checkins28.length > 0 ? Math.round((pulseRespondidos / checkins28.length) * 100) : null,
      convocatorias28: countIn(adminEvents, d28, (e) => e.type === 'convocatoria'),
    },
    adopcion,
    accounts: [...meaningfulAccounts].sort((a, b) => b.accionesAdmin28 - a.accionesAdmin28),
    athletes: [...athleteRows].sort((a, b) => b.acciones28 - a.acciones28),
    riesgo: {
      cuentasEnRiesgo: meaningfulAccounts
        .filter((a) => a.estado === 'en riesgo' || a.estado === 'dormida')
        .sort((a, b) => (b.ultimaAccionAdmin ?? '').localeCompare(a.ultimaAccionAdmin ?? '')),
      cuentasSinArrancar: meaningfulAccounts.filter((a) => a.estado === 'sin arrancar'),
      atletasDormidos: athleteRows.filter((a) => a.estado === 'dormido').slice(0, 200),
      atletasNuncaActivados: athleteRows.filter((a) => a.estado === 'nunca activó').slice(0, 200),
    },
    adquisicion: {
      waitlist28: countSince(raw.waitlist, 'created_at', d28),
      waitlistTotal: raw.waitlist.length,
      inscripcionesSessions28: countSince(raw.sessionRegistrations, 'created_at', d28),
      inscripcionesSessionsTotal: raw.sessionRegistrations.length,
      invitacionesEnviadas: raw.clubInvitations.length,
      invitacionesAceptadas,
      tasaAceptacion:
        raw.clubInvitations.length > 0
          ? Math.round((invitacionesAceptadas / raw.clubInvitations.length) * 100)
          : null,
      pushActivos: new Set(raw.pushSubscriptions.map((p) => str(p, 'user_id')).filter(Boolean)).size,
    },
    voz: voz.slice(0, 60),
    eventosRecientes,
    ttv: {
      medianaDias: ttvMedian === null ? null : Math.round(ttvMedian * 10) / 10,
      cuentasConValor: cuentasConRespuesta.length,
      cuentasTotales: accounts.length,
    },
  }
}
