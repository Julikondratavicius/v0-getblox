'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from './student-auth-screen'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { IconCalendarClock as CalendarClock, IconChevronRight as ChevronRight, IconBarbell as Dumbbell, IconFlame as Flame, IconMessageCircle as MessageCircle, IconPlayerPlay as Play, IconLayoutGrid as LayoutGrid, IconLogout as LogOut } from '@tabler/icons-react'
import { IconLink, IconFlame } from '@tabler/icons-react'
import { RpeQuickCard } from './rpe-quick-card'
import { PwaInstallPrompt } from './pwa-install-prompt'
import { PlayerWeekAgenda } from './player-week-agenda'
import { HomeShortcuts } from './home-shortcuts'
import { PulseCheckinSlot } from './pulse-checkin-slot'
import { useFeatures } from '@/hooks/useFeatures'
import { usePendingShareClaim } from '@/hooks/usePendingShareClaim'
import { useSplashGate } from '@/lib/ui/splash-gate'
import { localDateKey, todayLocalDateKey } from '@/lib/timezone'
import { computeWeekStateFallback, parseWeekStateRpc, type WeekState } from '@/lib/weekly-streak'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type ClientProfile = {
  id: string
  name: string
  email: string | null
  client_token: string
  trainer_id: string
  training_days: string | null
  avatar_url: string | null
}

type RoutineDay = {
  id: string
  name: string | null
  order_index: number
  sections: Array<{
    id: string
    name: string
    exercises: Array<{ id: string; name: string; sets?: number | null; reps?: number | null }>
  }>
}

type Routine = {
  id: string
  name: string
  duration_weeks: number | null
  start_date: string | null
  starts_on?: string | null
  end_date: string | null
  days: RoutineDay[]
}

type LastCoachMsg = {
  body: string
  sent_at: string
}

type DashboardData = {
  client: ClientProfile
  routine: Routine | null
  sessions: SessionLogRow[]
  coachName: string
  lastCoachMsg: LastCoachMsg | null
  isCoach: boolean
}


// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours()
  if (h >= 6 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

function getNextDay(
  routine: Routine | null,
  sessions: SessionLogRow[],
): { day: RoutineDay; index: number } | null {
  if (!routine || routine.days.length === 0) return null
  const lastDayId = sessions.find((s) => s.routine_day_id)?.routine_day_id
  if (!lastDayId) return { day: routine.days[0]!, index: 0 }
  const idx = routine.days.findIndex((d) => d.id === lastDayId)
  const nextIdx = idx >= 0 ? (idx + 1) % routine.days.length : 0
  return { day: routine.days[nextIdx]!, index: nextIdx }
}

function sessionsThisMonth(sessions: SessionLogRow[]): number {
  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  return sessions.filter((s) => {
    const d = new Date(s.logged_at)
    return d.getFullYear() === y && d.getMonth() === m
  }).length
}

function sessionsThisWeek(sessions: SessionLogRow[]): number {
  const now = new Date()
  const dow = now.getDay()
  const daysSinceMonday = dow === 0 ? 6 : dow - 1
  const monday = new Date(now)
  monday.setDate(now.getDate() - daysSinceMonday)
  monday.setHours(0, 0, 0, 0)
  return sessions.filter((s) => new Date(s.logged_at) >= monday).length
}

function parseTrainingDaysPerWeek(raw: string | null): number | null {
  if (!raw) return null
  const n = parseInt(raw, 10)
  return isNaN(n) ? null : n
}

// ¿La rutina asignada ya venció? (pasó su end_date sin que le reasignen una nueva).
// En ese caso la rutina sale de la Home y se muestra el empty state, aunque desde
// el admin la asignación siga técnicamente activa.
function isRoutineExpired(routine: Routine | null, todayKey: string): boolean {
  if (!routine) return false
  if (routine.end_date) {
    return routine.end_date.slice(0, 10) < todayKey
  }
  // Fallback si el RPC viejo no trajo end_date: start_date + duration_weeks.
  if (routine.start_date && routine.duration_weeks) {
    const end = new Date(routine.start_date + 'T00:00:00')
    end.setDate(end.getDate() + routine.duration_weeks * 7)
    return localDateKey(end) < todayKey
  }
  return false
}

type AssignmentScheduleRow = {
  routine_id: string
  assigned_at: string | null
  starts_on: string | null
  end_date: string | null
}

function assignmentStartKey(a: AssignmentScheduleRow): string {
  return a.starts_on ?? a.assigned_at?.slice(0, 10) ?? todayLocalDateKey()
}

function pickVisibleAssignment(rows: AssignmentScheduleRow[]): AssignmentScheduleRow | null {
  const today = todayLocalDateKey()
  const active = rows
    .filter((a) => assignmentStartKey(a) <= today && (!a.end_date || a.end_date.slice(0, 10) >= today))
    .sort((a, b) => assignmentStartKey(b).localeCompare(assignmentStartKey(a)) || String(b.assigned_at).localeCompare(String(a.assigned_at)))
  if (active[0]) return active[0]

  const future = rows
    .filter((a) => assignmentStartKey(a) > today)
    .sort((a, b) => assignmentStartKey(a).localeCompare(assignmentStartKey(b)) || String(b.assigned_at).localeCompare(String(a.assigned_at)))
  return future[0] ?? null
}

function adherence28(sessions: SessionLogRow[], trainingDays: number): number | null {
  if (!trainingDays) return null
  const cutoff = Date.now() - 28 * 86_400_000
  const count = sessions.filter((s) => new Date(s.logged_at).getTime() >= cutoff).length
  return Math.min(100, Math.round((count / (trainingDays * 4)) * 100))
}

function relativeTime(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (diff < 1) return 'Ahora'
  if (diff < 60) return `Hace ${diff} min`
  if (diff < 1440) return `Hace ${Math.floor(diff / 60)}h`
  const days = Math.floor(diff / 1440)
  if (days === 1) return 'Ayer'
  if (days < 7) return `Hace ${days} días`
  return `Hace ${Math.floor(days / 7)} sem.`
}

function nameInitials(name: string): string {
  return name.split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?'
}

// ─── Fetch de datos ───────────────────────────────────────────────────────────

type FetchResult = DashboardData | { _redirect: string }

type ClientRow = ClientProfile & { user_id: string | null; avatar_url: string | null }

// Lee los session_logs del atleta por RPC (token), con fallback al query directo
// si el RPC aún no está desplegado. Devuelve { data } para encajar en el Promise.all.
async function fetchSessionLogsByToken(
  supabase: ReturnType<typeof createBrowserSupabase>,
  token: string,
  clientId: string,
): Promise<{ data: unknown[] | null }> {
  const { data, error } = await supabase.rpc('get_client_session_logs', { p_token: token, p_limit: 60 })
  const rpcMissing = !!error && /get_client_session_logs|PGRST202|does not exist|Could not find the function/i.test(error.message ?? '')
  if (rpcMissing) {
    return await supabase
      .from('session_logs')
      .select('*')
      .eq('client_id', clientId)
      .order('logged_at', { ascending: false })
      .limit(60)
  }
  return { data: (data as unknown[] | null) ?? [] }
}

// Carga el árbol de la rutina activa del atleta (preview del dashboard) por RPC,
// con fallback a las queries directas si el RPC aún no está desplegado.
async function loadRoutinePreview(
  supabase: ReturnType<typeof createBrowserSupabase>,
  token: string,
  clientId: string,
): Promise<Routine | null> {
  const { data, error } = await supabase.rpc('get_client_routine_preview', { p_token: token })
  const rpcMissing = !!error && /get_client_routine_preview|PGRST202|does not exist|Could not find the function/i.test(error.message ?? '')
  if (!rpcMissing) {
    return (data as Routine | null) ?? null
  }

  // ── Fallback: queries directas (pre-RLS / RPC no desplegado) ──
  const { data: assignments } = await supabase
    .from('routine_assignments').select('routine_id, assigned_at, starts_on, end_date').eq('client_id', clientId).is('unassigned_at', null).order('assigned_at', { ascending: false }).limit(10)
  if (!assignments || assignments.length === 0) return null
  const assignRow = pickVisibleAssignment(assignments as AssignmentScheduleRow[])
  if (!assignRow) return null
  const routineId = assignRow.routine_id
  const { data: routineRow } = await supabase
    .from('routines').select('id, name, duration_weeks, start_date').eq('id', routineId).neq('status', 'archived').maybeSingle()
  if (!routineRow) return null
  const { data: days } = await supabase
    .from('routine_days').select('id, name, order_index').eq('routine_id', routineId).order('order_index')
  const dayRows = (days ?? []) as Array<{ id: string; name: string | null; order_index: number }>
  const { data: sections } = dayRows.length
    ? await supabase.from('routine_sections').select('id, day_id, name').in('day_id', dayRows.map((d) => d.id)).order('order_index')
    : { data: [] }
  type SectionRow = { id: string; day_id: string; name: string | null }
  type ExerciseRow = { id: string; section_id: string; name: string; sets: number | null; reps: number | null }
  const sectionRows = (sections ?? []) as unknown as SectionRow[]
  const { data: exercises } = sectionRows.length
    ? await supabase.from('routine_exercises').select('id, section_id, name, sets, reps').in('section_id', sectionRows.map((s) => s.id)).order('order_index')
    : { data: [] }
  const exerciseRows = (exercises ?? []) as unknown as ExerciseRow[]

  type Section = RoutineDay['sections'][number]
  const exBySection = new Map<string, Section['exercises']>()
  for (const ex of exerciseRows) {
    const arr = exBySection.get(ex.section_id) ?? []
    arr.push({ id: ex.id, name: ex.name, sets: ex.sets, reps: ex.reps })
    exBySection.set(ex.section_id, arr)
  }
  const secByDay = new Map<string, RoutineDay['sections']>()
  for (const s of sectionRows) {
    const arr = secByDay.get(s.day_id) ?? []
    arr.push({ id: s.id, name: s.name ?? '', exercises: exBySection.get(s.id) ?? [] })
    secByDay.set(s.day_id, arr)
  }
  return {
    ...(routineRow as { id: string; name: string; duration_weeks: number | null; start_date: string | null }),
    starts_on: assignRow.starts_on ?? null,
    start_date: assignRow.starts_on ?? (routineRow as { start_date: string | null }).start_date,
    end_date: assignRow.end_date ?? null,
    days: dayRows.map((d) => ({ ...d, sections: secByDay.get(d.id) ?? [] })),
  }
}

async function fetchDashboardData(
  supabase: ReturnType<typeof createBrowserSupabase>,
  userId: string,
  token: string,
): Promise<FetchResult | null> {

  // Usamos un RPC SECURITY DEFINER para leer el cliente sin depender de
  // las políticas SELECT de `authenticated` en clients (que pueden no estar
  // aplicadas todavía en Supabase).
  //
  // El RPC resuelve tres casos:
  //   1. Match:    el usuario tiene este token vinculado → normal
  //   2. Redirect: el usuario tiene otro token → redirigir a su URL
  //   3. Unclaim:  token sin reclamar → reclamar y continuar
  const { data: rpcRows } = await supabase.rpc('get_client_for_dashboard', { p_token: token })
  const rpcRow: ClientRow | null = Array.isArray(rpcRows)
    ? ((rpcRows[0] as ClientRow) ?? null)
    : ((rpcRows as ClientRow | null) ?? null)

  if (!rpcRow) return null

  // Caso 2: el usuario ya tiene un token diferente → redirigir a su URL
  if (rpcRow.client_token !== token) {
    return { _redirect: rpcRow.client_token }
  }

  // Caso 3: token no reclamado aún → reclamar (idempotente, no-op si ya está vinculado)
  if (!rpcRow.user_id) {
    await supabase.rpc('claim_client_by_token', { p_token: token })
  }

  const client: ClientProfile = {
    id: rpcRow.id,
    name: rpcRow.name,
    email: rpcRow.email,
    client_token: rpcRow.client_token,
    trainer_id: rpcRow.trainer_id,
    training_days: rpcRow.training_days,
    avatar_url: rpcRow.avatar_url ?? null,
  }

  const clientId = client.id
  const trainerId = client.trainer_id

  // Fetch en paralelo: coach, último mensaje, sesiones, rol coach.
  // La rutina se carga aparte con loadRoutinePreview (RPC + fallback).
  const [trainerRes, lastMsgRes, sessionsRes, coachCheckRes] = await Promise.all([
    // Coach por RPC (solo nombre/avatar, seguro bajo RLS). Si el RPC no está
    // desplegado, data queda null → se muestra el saludo por defecto (cosmético).
    trainerId
      ? supabase.rpc('get_coach_public_info', { p_trainer_id: trainerId })
      : Promise.resolve({ data: null }),
    supabase
      .from('messages')
      .select('body, sent_at')
      .eq('client_id', clientId)
      .eq('direction', 'outbound')
      .neq('channel', 'note')
      .order('sent_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    fetchSessionLogsByToken(supabase, token, clientId),
    supabase
      .from('trainers')
      .select('id')
      .eq('id', userId)
      .maybeSingle(),
  ])

  let coachName = 'Tu entrenador'
  if (trainerRes.data?.name) coachName = (trainerRes.data as { name: string }).name
  const isCoach = !!coachCheckRes.data

  const routine: Routine | null = await loadRoutinePreview(supabase, token, clientId)

  return {
    client,
    routine,
    sessions: (sessionsRes.data ?? []) as SessionLogRow[],
    coachName,
    lastCoachMsg: lastMsgRes.data as LastCoachMsg | null,
    isCoach,
  }
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function StudentDashboard({ token }: { token: string }) {
  const features = useFeatures()
  const router = useRouter()
  const [authState, setAuthState] = useState<'loading' | 'unauthenticated' | 'authenticated'>('loading')
  const [user, setUser]           = useState<User | null>(null)
  const [data, setData]           = useState<DashboardData | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError]     = useState(false)
  const [rpeSubmitted, setRpeSubmitted] = useState(false)
  const [weekState, setWeekState]     = useState<WeekState | null>(null)
  // ¿Jugador de club? Su semana la fija el calendario del club, no una meta de
  // días por semana: la Home cambia de racha/meta a "Mi semana".
  const [isClubPlayer, setIsClubPlayer] = useState(false)

  // Crear supabase una sola vez para evitar re-renders innecesarios
  const supabase = useRef(createBrowserSupabase()).current

  // El splash de carga espera hasta acá: o resolvimos que no hay sesión, o ya
  // tenemos los datos (o falló). Así al levantarse ya se ve la Home puesta.
  useSplashGate(
    authState === 'unauthenticated' ||
    (authState === 'authenticated' && (data !== null || dataError)),
  )

  // Si el atleta llegó con un link de rutina compartida pendiente, la toma ahora.
  usePendingShareClaim()

  const loadData = useCallback(
    async (authUser: User) => {
      setDataLoading(true)
      setDataError(false)
      try {
        const result = await fetchDashboardData(supabase, authUser.id, token)
        if (result && '_redirect' in result) {
          // El usuario está vinculado a otro token: redirigir silenciosamente a su URL.
          router.replace(`/c/${result._redirect}`)
          return
        }
        setData(result as DashboardData | null)
        if (!result) setDataError(true)
      } catch {
        setDataError(true)
      } finally {
        setDataLoading(false)
      }
    },
    [supabase, token, router],
  )

  useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        setAuthState('authenticated')
        void loadData(session.user)
      } else {
        setAuthState('unauthenticated')
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user)
        setAuthState('authenticated')
        void loadData(session.user)
      } else {
        // Limpiar TODO el estado al desloguearse para que el próximo usuario
        // no vea datos residuales del anterior.
        setUser(null)
        setAuthState('unauthenticated')
        setData(null)
        setDataError(false)
      }
    })
    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogout() {
    await supabase.auth.signOut()
    // onAuthStateChange limpia todo el estado.
  }

  useEffect(() => {
    if (!data) { setIsClubPlayer(false); return }
    let cancelled = false
    void supabase.rpc('player_has_club', { p_token: token }).then(({ data: hasClub }) => {
      if (!cancelled) setIsClubPlayer(hasClub === true)
    })
    return () => { cancelled = true }
  }, [data, supabase, token])

  // Racha semanal: RPC (protege semanas sin rutina) con fallback local.
  // Solo para atletas sin club — en club no hay meta de días que cumplir.
  useEffect(() => {
    if (!data || isClubPlayer) { setWeekState(null); return }
    let cancelled = false
    void supabase.rpc('get_athlete_week_state', { p_token: token }).then(({ data: raw, error }) => {
      if (cancelled) return
      const parsed = error ? null : parseWeekStateRpc(raw)
      setWeekState(
        parsed ?? computeWeekStateFallback(data.sessions, parseTrainingDaysPerWeek(data.client.training_days)),
      )
    })
    return () => { cancelled = true }
  }, [data, isClubPlayer, supabase, token])

  // ── Estados de carga / auth ────────────────────────────────────────────────

  if (authState === 'loading' || dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-(--app-bg)">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-(color:--app-border-3) border-t-(color:--app-accent)" />
          <p className="text-[13px] font-semibold text-(color:--app-text-muted)">Cargando tu entrenamiento…</p>
        </div>
      </div>
    )
  }

  if (authState === 'unauthenticated') {
    return (
      <StudentAuthScreen
        token={token}
        onSuccess={() => {}}
      />
    )
  }

  if (dataError || !data) {
    return (
      // fixed + z-50 para tapar la navbar del shell cuando hay error
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-(--app-bg) px-6 text-center"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        <div
          className="mx-auto mb-4 flex size-16 items-center justify-center rounded-lg"
          style={{ background: 'var(--app-accent-soft)' }}
        >
          <IconLink className="size-8 text-(color:--app-accent-fg)" stroke={1.75} />
        </div>
        <p className="text-[18px] font-bold text-(color:--app-text)">Link sin acceso</p>
        <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-(color:--app-text-muted)">
          Este link no está asociado a tu cuenta. Pedile a tu entrenador que te reenvíe tu link personal.
        </p>
        <button
          onClick={handleLogout}
          className="mt-6 flex h-12 items-center justify-center gap-2 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-6 text-[13px] font-semibold text-(color:--app-text) shadow-sm transition-colors hover:bg-(--app-surface-3)"
        >
          <LogOut className="size-4" strokeWidth={1.75} />
          Cerrar sesión
        </button>
      </div>
    )
  }

  const { client, routine, sessions, coachName, lastCoachMsg, isCoach } = data
  const firstName = client.name.split(' ')[0] ?? client.name

  const pendingRpeSession =
    !rpeSubmitted && sessions.length > 0 && sessions[0]!.rpe === null &&
    Date.now() - new Date(sessions[0]!.logged_at).getTime() < 3 * 86_400_000
      ? sessions[0]! : null

  const todayStr         = todayLocalDateKey()
  // Rutina vencida → para la Home es como si no tuviera ninguna asignada.
  const homeRoutine      = isRoutineExpired(routine, todayStr) ? null : routine
  const nextDayResult    = getNextDay(homeRoutine, sessions)
  const monthSessions    = sessionsThisMonth(sessions)
  const weekSessions     = sessionsThisWeek(sessions)
  const plannedDaysWeek  = parseTrainingDaysPerWeek(client.training_days)
  const isFutureStart    = !!(homeRoutine?.start_date && homeRoutine.start_date > todayStr)

  // Ejercicios del próximo día (preview: hasta 4)
  const previewExercises = nextDayResult
    ? nextDayResult.day.sections.flatMap((s) => s.exercises).slice(0, 4)
    : []
  const totalExercises = nextDayResult
    ? nextDayResult.day.sections.reduce((n, s) => n + s.exercises.length, 0)
    : 0

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      className="flex flex-col"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >

      {/* ── Hero (light) ─────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-5"
        style={{ paddingTop: 'max(28px, env(safe-area-inset-top, 28px))' }}
      >
        {/* Top row: greeting + avatar */}
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-(color:--app-text-muted)">
            {getGreeting()}
          </p>
          {/* Avatar → navega al perfil */}
          <Link
            href={`/c/${token}/perfil`}
            className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--app-accent-soft) text-[12px] font-black text-(color:--app-accent-fg) transition-opacity active:opacity-70"
            aria-label="Mi perfil"
          >
            {client.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={client.avatar_url}
                alt={client.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              nameInitials(client.name)
            )}
          </Link>
        </div>

        {/* Nombre grande */}
        <div className="mt-2">
          <h1 className="text-[34px] font-black leading-none tracking-tight text-(color:--app-text)">
            {firstName}
          </h1>
          {isCoach && (
            // <a> y NO <Link>: el panel de coach vive en otro subdominio.
            // Next prefetchea los <Link> con un header `RSC`, el middleware
            // redirige /blox/admin/* a coach.getblox.io, y ese redirect
            // cross-origin muere en el preflight de CORS ("Request header
            // field rsc is not allowed"). Con <a> no hay prefetch: el
            // redirect solo pasa cuando el usuario realmente hace click.
            <a
              href="/blox/admin/clientes"
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-(--app-accent-soft) px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-(color:--app-accent-fg) transition-opacity active:opacity-70"
            >
              <LayoutGrid className="size-3" strokeWidth={2.5} />
              Panel de coach
            </a>
          )}
        </div>

        {/* Stats chips */}
        {!isClubPlayer && (
        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
            <Dumbbell className="size-4 shrink-0 text-(color:--app-accent-fg)" />
            <div>
              <p className="text-[17px] font-black leading-none text-(color:--app-text)">{monthSessions}</p>
              <p className="mt-0.5 text-[10px] text-(color:--app-text-muted)">sesiones este mes</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
            <Flame className="size-4 shrink-0 text-(color:--app-accent-fg)" />
            <div>
              <p className="text-[17px] font-black leading-none text-(color:--app-text)">
                {plannedDaysWeek ? `${weekSessions}/${plannedDaysWeek}` : weekSessions}
              </p>
              <p className="mt-0.5 text-[10px] text-(color:--app-text-muted)">
                {plannedDaysWeek ? 'días completados' : 'días esta semana'}
              </p>
            </div>
          </div>
        </div>
        )}

        {/* Racha semanal — solo si el coach fijó una meta */}
        {!isClubPlayer && weekState?.goal != null && (
          <div className="mt-2 flex items-center gap-3 rounded-xl border border-(color:--app-border) bg-(--app-surface) px-3.5 py-3">
            <div
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px]"
              style={{ background: 'var(--app-accent-soft)' }}
            >
              <IconFlame className="size-4.5 text-(--app-accent-fg)" stroke={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-black leading-none text-(color:--app-text)">
                {weekState.streakWeeks > 0
                  ? `${weekState.streakWeeks} ${weekState.streakWeeks === 1 ? 'semana' : 'semanas'} de racha`
                  : 'Tu racha arranca esta semana'}
              </p>
              <p className="mt-1 text-[11px] text-(color:--app-text-muted)">
                {weekState.weekProtected
                  ? 'Semana sin plan — tu racha queda protegida'
                  : weekState.weekDone
                    ? 'Semana cumplida. Bien ahí.'
                    : `Cumplí tus ${weekState.goal} días para ${weekState.streakWeeks > 0 ? 'extenderla' : 'encenderla'}`}
              </p>
            </div>
            {/* Segmentos de la semana */}
            <div className="flex shrink-0 gap-1">
              {Array.from({ length: weekState.goal }, (_, i) => (
                <span
                  key={i}
                  className="h-5 w-1.5 rounded-full"
                  style={{
                    background: i < weekState.weekSessions ? 'var(--app-accent)' : 'var(--app-surface-4)',
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Contenido ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 px-4 pt-4">

        {/* Banner instalar app — dismissable y persistente, no aparece si ya está instalada */}
        <PwaInstallPrompt persistKey="blox_pwa_home_dismissed" hideInstalled />

        {/* Pulse — check-in post-evento (se auto-oculta si no hay bloque pendiente) */}
        <PulseCheckinSlot token={token} />

        {/* Timer. Vive acá y no en la barra de abajo: es de uso ocasional y no
            tiene por qué gastar un slot del nav. */}
        <HomeShortcuts token={token} />

        {/* Tu agenda de la semana — eventos del calendario del club. Una rutina
            incluida vive dentro de su evento, no como otra tarjeta del día. */}
        <PlayerWeekAgenda token={token} />

        {/* RPE pendiente */}
        {pendingRpeSession && (
          <RpeQuickCard
            alreadyLogged={false}
            existingRpe={null}
            dateLabel={new Date(pendingRpeSession.logged_at).toLocaleDateString('es-AR', { weekday: 'long' })}
            onSave={async (rpe, comment) => {
              // Por RPC (token). Fallback al update directo si no está desplegado.
              const { error: rpcErr } = await supabase.rpc('update_session_rpe', {
                p_token: token, p_session_id: pendingRpeSession.id, p_rpe: rpe, p_comment: comment || null,
              })
              const rpcMissing = !!rpcErr && /update_session_rpe|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')
              if (rpcMissing) {
                await supabase.from('session_logs').update({ rpe, comments: comment || null }).eq('id', pendingRpeSession.id)
              }
              setRpeSubmitted(true)
            }}
          />
        )}

        {/* La rutina no vive en la Home del jugador de club: ahí manda la
            agenda. Para el resto de los atletas sigue siendo el centro. */}
        {!isClubPlayer && (
        <>

        {/* ── Rutina programada (start_date futuro) ─────────────────────── */}
        {isFutureStart && homeRoutine && (
          <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) shadow-sm">
            <div
              className="flex items-center gap-3 px-5 py-5"
              style={{ background: '#1a3829' }}
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <CalendarClock className="size-5 text-[#72e0a0]" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#72e0a0]">Programada</p>
                <h2 className="mt-0.5 text-[17px] font-black leading-tight text-white">{homeRoutine.name}</h2>
                <p className="mt-0.5 text-[12px] text-white/60">
                  Arranca el{' '}
                  {new Date(homeRoutine.start_date + 'T12:00:00').toLocaleDateString('es-AR', {
                    day: 'numeric',
                    month: 'long',
                  })}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Próximo entrenamiento ──────────────────────────────────────── */}
        {!isFutureStart && homeRoutine && nextDayResult ? (
          <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) shadow-sm">
            {/* Header del día */}
            <div
              className="relative overflow-hidden px-5 py-5"
              style={{ background: '#1a3829' }}
            >
              <div
                className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.12), transparent)' }}
              />
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#72e0a0]">
                Próximo entrenamiento
              </p>
              <h2 className="mt-1.5 text-[20px] font-black leading-tight text-white">
                {nextDayResult.day.name ?? `Día ${nextDayResult.index + 1}`}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
                  {homeRoutine.name}
                </span>
                <span className="text-[11px] text-white/50">
                  {totalExercises} ejercicios
                </span>
              </div>
            </div>

            {/* Preview de ejercicios */}
            {previewExercises.length > 0 && (
              <div className="px-5 pt-4">
                <ul className="space-y-2">
                  {previewExercises.map((ex, i) => (
                    <li key={ex.id} className="flex items-center gap-2">
                      <div
                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black"
                        style={{ background: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
                      >
                        {i + 1}
                      </div>
                      <span className="flex-1 truncate text-[13px] text-(color:--app-text)">{ex.name}</span>
                      {ex.sets && ex.reps && (
                        <span className="shrink-0 text-[11px] font-semibold text-(color:--app-text-muted)">
                          {ex.sets}×{ex.reps}
                        </span>
                      )}
                    </li>
                  ))}
                  {totalExercises > 4 && (
                    <li className="text-[12px] font-medium text-(color:--app-text-muted)">
                      +{totalExercises - 4} ejercicios más…
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col gap-2 px-5 py-4">
              <Link
                href={`/c/${token}/sesion?dia=${nextDayResult.index}`}
                className="group flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-lg px-6 text-[15px] font-black text-(color:--app-btn-fg) transition-transform active:scale-[0.98]"
                style={{ background: 'var(--app-btn)' }}
              >
                <Play className="size-4 fill-current" strokeWidth={0} />
                Comenzar entrenamiento
              </Link>
              <Link
                href={`/c/${token}/rutina`}
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-(color:--app-border) px-6 text-[13px] font-semibold text-(color:--app-text) transition-colors hover:bg-(--app-surface-2)"
              >
                Ver plan completo
                <ChevronRight className="size-4 text-(color:--app-text-faint)" />
              </Link>
            </div>
          </div>
        ) : !homeRoutine ? (
          <>
            <div className="rounded-lg border border-(color:--app-border) bg-(--app-surface) px-5 py-8 text-center">
              <div
                className="mx-auto mb-3 flex size-12 items-center justify-center rounded-lg"
                style={{ background: 'var(--app-accent-soft)' }}
              >
                <Dumbbell className="size-6 text-(color:--app-accent-fg)" strokeWidth={1.75} />
              </div>
              <p className="text-[15px] font-bold text-(color:--app-text)">Sin rutina asignada</p>
              <p className="mt-1 text-[13px] leading-relaxed text-(color:--app-text-muted)">
                {coachName} todavía no te asignó una rutina o planificación. Cuando lo haga, va a aparecer acá.
              </p>
            </div>
          </>
        ) : null}

        </>
        )}

        {/* ── Mensaje del coach ──────────────────────────────────────────── */}
        {features.mensajes && lastCoachMsg && (
          <Link
            href={`/c/${token}/mensajes`}
            className="group flex items-center gap-3 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-4 transition-transform active:scale-[0.98]"
          >
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-(color:--app-accent-fg)"
              style={{ background: 'var(--app-accent-soft)' }}
            >
              {nameInitials(coachName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-bold text-(color:--app-text)">{coachName.split(' ')[0]}</p>
                <span className="shrink-0 text-[11px] text-(color:--app-text-faint)">{relativeTime(lastCoachMsg.sent_at)}</span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-(color:--app-text-muted)">{lastCoachMsg.body}</p>
            </div>
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-full"
              style={{ background: '#1a3829' }}
            >
              <MessageCircle className="size-4 text-white" strokeWidth={1.75} />
            </div>
          </Link>
        )}

      </div>

    </div>
  )
}
