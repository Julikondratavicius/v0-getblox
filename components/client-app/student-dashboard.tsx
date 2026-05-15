'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from './student-auth-screen'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import Link from 'next/link'
import {
  ChevronRight, Dumbbell, Flame,
  MessageCircle, Play,
} from 'lucide-react'
import { RpeQuickCard } from './rpe-quick-card'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type ClientProfile = {
  id: string
  name: string
  email: string | null
  client_token: string
  trainer_id: string
  training_days_per_week: number | null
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
}

type ClientPreview = {
  id: string
  name: string
  email: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const utcMs = Date.now() + new Date().getTimezoneOffset() * 60_000
  const h = new Date(utcMs - 3 * 60 * 60_000).getHours()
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

function calcStreak(sessions: SessionLogRow[]): number {
  const days = new Set(sessions.map((s) => new Date(s.logged_at).toISOString().slice(0, 10)))
  let streak = 0
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  for (let i = 0; i < 100; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    if (days.has(key)) {
      streak++
    } else if (i === 0) {
      continue
    } else {
      break
    }
  }
  return streak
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

async function fetchDashboardData(
  supabase: ReturnType<typeof createBrowserSupabase>,
  userId: string,
  token: string,
): Promise<DashboardData | null> {

  let { data: client } = await supabase
    .from('clients')
    .select('id, name, email, client_token, trainer_id, training_days_per_week')
    .eq('user_id', userId)
    .maybeSingle()

  if (!client) {
    const { data: rows } = await supabase.rpc('get_client_by_token', { p_token: token })
    const clientByToken = Array.isArray(rows) ? (rows[0] ?? null) : rows
    if (clientByToken) {
      await supabase.rpc('claim_client_by_token', { p_token: token })
      client = clientByToken as ClientProfile
    }
  }
  if (!client) return null

  const clientId = (client as ClientProfile).id
  const trainerId = (client as ClientProfile).trainer_id

  // Fetch en paralelo: coach, último mensaje, assignments, sesiones
  const [trainerRes, lastMsgRes, assignmentsRes, sessionsRes] = await Promise.all([
    trainerId
      ? supabase.from('trainers').select('name').eq('id', trainerId).maybeSingle()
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
    supabase
      .from('routine_assignments')
      .select('routine_id')
      .eq('client_id', clientId)
      .is('unassigned_at', null)
      .limit(1),
    supabase
      .from('session_logs')
      .select('*')
      .eq('client_id', clientId)
      .order('logged_at', { ascending: false })
      .limit(60),
  ])

  let coachName = 'Tu entrenador'
  if (trainerRes.data?.name) coachName = (trainerRes.data as { name: string }).name

  const assignments = assignmentsRes.data

  let routine: Routine | null = null
  if (assignments && assignments.length > 0) {
    const routineId = (assignments[0] as { routine_id: string }).routine_id
    const { data: routineRow } = await supabase
      .from('routines')
      .select('id, name, duration_weeks')
      .eq('id', routineId)
      .neq('status', 'archived')
      .maybeSingle()

    if (routineRow) {
      const { data: days } = await supabase
        .from('routine_days')
        .select('id, name, order_index')
        .eq('routine_id', routineId)
        .order('order_index')

      const dayRows = (days ?? []) as Array<{ id: string; name: string | null; order_index: number }>
      const { data: sections } = dayRows.length
        ? await supabase.from('routine_sections').select('id, day_id, name').in('day_id', dayRows.map((d) => d.id)).order('order_index')
        : { data: [] }
      const { data: exercises } = sections && sections.length
        ? await supabase.from('routine_exercises').select('id, section_id, name, sets, reps').in('section_id', (sections ?? []).map((s: { id: string }) => s.id)).order('order_index')
        : { data: [] }

      const exBySection = new Map<string, typeof exercises>()
      ;(exercises ?? []).forEach((ex: { section_id: string }) => {
        const arr = exBySection.get(ex.section_id) ?? []
        arr.push(ex)
        exBySection.set(ex.section_id, arr)
      })
      const secByDay = new Map<string, typeof sections>()
      ;(sections ?? []).forEach((s: { day_id: string; id: string }) => {
        const arr = secByDay.get(s.day_id) ?? []
        arr.push({ ...s, exercises: exBySection.get(s.id) ?? [] })
        secByDay.set(s.day_id, arr)
      })

      routine = {
        ...(routineRow as { id: string; name: string; duration_weeks: number | null }),
        days: dayRows.map((d) => ({ ...d, sections: (secByDay.get(d.id) ?? []) as RoutineDay['sections'] })),
      }
    }
  }

  return {
    client: client as ClientProfile,
    routine,
    sessions: (sessionsRes.data ?? []) as SessionLogRow[],
    coachName,
    lastCoachMsg: lastMsgRes.data as LastCoachMsg | null,
  }
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function StudentDashboard({ token }: { token: string }) {
  const [authState, setAuthState] = useState<'loading' | 'unauthenticated' | 'authenticated'>('loading')
  const [user, setUser]           = useState<User | null>(null)
  const [data, setData]           = useState<DashboardData | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError]     = useState(false)
  const [rpeSubmitted, setRpeSubmitted] = useState(false)
  const [clientPreview, setClientPreview] = useState<ClientPreview | null>(null)

  // UI de perfil / logout
  const [showProfileSheet, setShowProfileSheet]   = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut]               = useState(false)

  // Crear supabase una sola vez para evitar re-renders innecesarios
  const supabase = useRef(createBrowserSupabase()).current

  const loadData = useCallback(
    async (authUser: User) => {
      setDataLoading(true)
      setDataError(false)
      try {
        const result = await fetchDashboardData(supabase, authUser.id, token)
        setData(result)
        if (!result) setDataError(true)
      } catch {
        setDataError(true)
      } finally {
        setDataLoading(false)
      }
    },
    [supabase, token],
  )

  useEffect(() => {
    void supabase.rpc('get_client_by_token', { p_token: token }).then(({ data: rows }) => {
      const row = Array.isArray(rows) ? (rows[0] ?? null) : rows
      if (row) setClientPreview({ id: row.id as string, name: row.name as string, email: row.email as string | null })
    })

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
        setClientPreview(null)
        setShowProfileSheet(false)
        setShowLogoutConfirm(false)
      }
    })
    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogoutConfirmed() {
    setLoggingOut(true)
    await supabase.auth.signOut()
    // El onAuthStateChange se encarga de limpiar el estado.
    setLoggingOut(false)
  }

  // ── Estados de carga / auth ────────────────────────────────────────────────

  if (authState === 'loading' || dataLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)' }}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
          <p className="text-[13px] font-semibold text-white/40">Cargando tu app…</p>
        </div>
      </div>
    )
  }

  if (authState === 'unauthenticated') {
    return (
      <StudentAuthScreen
        token={token}
        clientName={clientPreview?.name}
        clientEmail={clientPreview?.email ?? undefined}
        onSuccess={() => {}}
      />
    )
  }

  if (dataError || !data) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <p className="text-4xl">🔗</p>
        <p className="mt-4 text-[18px] font-bold text-[#302f2b]">Este link no es válido o expiró</p>
        <p className="mt-2 max-w-xs text-[14px] text-[#8f8e8b]">Pedile a tu entrenador que te reenvíe el link.</p>
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className="mt-6 text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
        >
          Cerrar sesión
        </button>
      </div>
    )
  }

  const { client, routine, sessions, coachName, lastCoachMsg } = data
  const firstName = client.name.split(' ')[0] ?? client.name

  const pendingRpeSession =
    !rpeSubmitted && sessions.length > 0 && sessions[0]!.rpe === null &&
    Date.now() - new Date(sessions[0]!.logged_at).getTime() < 3 * 86_400_000
      ? sessions[0]! : null

  const nextDayResult  = getNextDay(routine, sessions)
  const streak         = calcStreak(sessions)
  const monthSessions  = sessionsThisMonth(sessions)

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
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden px-5 pb-7"
        style={{
          background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
          paddingTop: 'max(40px, env(safe-area-inset-top, 40px))',
        }}
      >
        {/* Decorative blobs */}
        <div
          className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.07), transparent)' }}
        />
        <div
          className="pointer-events-none absolute -left-10 bottom-0 size-48 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.04), transparent)' }}
        />

        {/* Top row: greeting + avatar */}
        <div className="relative flex items-center justify-between gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-widest text-white/40">
            {getGreeting()}
          </p>
          {/* Avatar → abre sheet de perfil, NO desloguea directamente */}
          <button
            onClick={() => setShowProfileSheet(true)}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-white/90 transition-opacity active:opacity-70"
            style={{ background: 'rgba(255,255,255,0.10)' }}
            aria-label="Mi perfil"
          >
            {nameInitials(client.name)}
          </button>
        </div>

        {/* Nombre grande */}
        <div className="relative mt-2">
          <h1 className="text-[38px] font-black leading-none tracking-tight text-white">
            {firstName}
          </h1>
        </div>

        {/* Stats chips */}
        <div className="relative mt-5 grid grid-cols-2 gap-2">
          <div
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-3"
            style={{ background: 'rgba(255,255,255,0.07)' }}
          >
            <Dumbbell className="size-4 shrink-0 text-[#72e0a0]" />
            <div>
              <p className="text-[17px] font-black leading-none text-white">{monthSessions}</p>
              <p className="mt-0.5 text-[10px] text-white/40">sesiones este mes</p>
            </div>
          </div>
          <div
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-3"
            style={{ background: 'rgba(255,255,255,0.07)' }}
          >
            <Flame className="size-4 shrink-0 text-[#72e0a0]" />
            <div>
              <p className="text-[17px] font-black leading-none text-white">{streak}</p>
              <p className="mt-0.5 text-[10px] text-white/40">días de racha</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Contenido ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 px-4 pt-4">

        {/* RPE pendiente */}
        {pendingRpeSession && (
          <RpeQuickCard
            alreadyLogged={false}
            existingRpe={null}
            dateLabel={new Date(pendingRpeSession.logged_at).toLocaleDateString('es-AR', { weekday: 'long' })}
            onSave={async (rpe, comment) => {
              await supabase.from('session_logs').update({ rpe, comments: comment || null }).eq('id', pendingRpeSession.id)
              setRpeSubmitted(true)
            }}
          />
        )}

        {/* ── Próximo entrenamiento ──────────────────────────────────────── */}
        {routine && nextDayResult ? (
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white shadow-sm">
            {/* Header del día */}
            <div
              className="relative overflow-hidden px-5 py-5"
              style={{ background: 'linear-gradient(135deg, #1a3829 0%, #2a6b4a 100%)' }}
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
                  {routine.name}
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
                        style={{ background: '#f0f9f4', color: '#2a6b4a' }}
                      >
                        {i + 1}
                      </div>
                      <span className="flex-1 truncate text-[13px] text-[#302f2b]">{ex.name}</span>
                      {ex.sets && ex.reps && (
                        <span className="shrink-0 text-[11px] font-semibold text-[#8f8e8b]">
                          {ex.sets}×{ex.reps}
                        </span>
                      )}
                    </li>
                  ))}
                  {totalExercises > 4 && (
                    <li className="text-[12px] font-medium text-[#8f8e8b]">
                      +{totalExercises - 4} ejercicios más…
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col gap-2 px-5 py-4">
              <Link
                href={`/c/${token}/sesion`}
                className="group flex h-[50px] w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-[15px] font-black text-white transition-all active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
              >
                <Play className="size-4 fill-white" strokeWidth={0} />
                Comenzar entrenamiento
              </Link>
              <Link
                href={`/c/${token}/rutina`}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#edece7] text-[13px] font-semibold text-[#302f2b] transition-colors hover:bg-[#f9f9f7]"
              >
                Ver plan completo
                <ChevronRight className="size-4 text-[#c1c0bb]" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-8 text-center">
            <div
              className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl"
              style={{ background: '#f0f9f4' }}
            >
              <Dumbbell className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <p className="text-[15px] font-bold text-[#302f2b]">Sin rutina asignada</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">
              {coachName.split(' ')[0]} todavía no te asignó una rutina.
            </p>
          </div>
        )}

        {/* ── Mensaje del coach ──────────────────────────────────────────── */}
        {lastCoachMsg && (
          <Link
            href={`/c/${token}/mensajes`}
            className="group flex items-center gap-3 rounded-2xl border border-[#edece7] bg-white px-4 py-4 transition-all active:scale-[0.98]"
          >
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-[#2a6b4a]"
              style={{ background: '#f0f9f4' }}
            >
              {nameInitials(coachName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-bold text-[#302f2b]">{coachName.split(' ')[0]}</p>
                <span className="shrink-0 text-[11px] text-[#c1c0bb]">{relativeTime(lastCoachMsg.sent_at)}</span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-[#8f8e8b]">{lastCoachMsg.body}</p>
            </div>
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-full"
              style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
            >
              <MessageCircle className="size-4 text-white" strokeWidth={1.75} />
            </div>
          </Link>
        )}

        {/* ── Motivación ────────────────────────────────────────────────── */}
        {!pendingRpeSession && sessions.length > 0 && !lastCoachMsg && (
          <div
            className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
            style={{ background: 'linear-gradient(135deg, #f0f9f4, #e6f7ee)', border: '1px solid #c8eeda' }}
          >
            <span className="text-[22px] leading-none">🔥</span>
            <p className="text-[13px] font-semibold text-[#1f5233]">
              {monthSessions > 0
                ? `${monthSessions} sesión${monthSessions > 1 ? 'es' : ''} este mes. ¡Seguí así!`
                : 'Empezá el mes con todo. Tu entrenamiento te espera.'}
            </p>
          </div>
        )}

      </div>

      {/* ── Sheet de perfil ────────────────────────────────────────────────── */}
      {showProfileSheet && (
        <div className="fixed inset-0 z-50 flex items-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setShowProfileSheet(false)}
          />
          {/* Panel */}
          <div
            className="relative w-full rounded-t-3xl bg-white"
            style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-1">
              <div className="h-1 w-10 rounded-full bg-[#e2e1dc]" />
            </div>

            {/* Avatar + info */}
            <div className="flex flex-col items-center gap-2 px-6 py-5">
              <div
                className="flex size-16 items-center justify-center rounded-full text-[20px] font-black text-[#2a6b4a]"
                style={{ background: '#f0f9f4' }}
              >
                {nameInitials(client.name)}
              </div>
              <div className="text-center">
                <p className="text-[18px] font-black text-[#302f2b]">{client.name}</p>
                <p className="mt-0.5 text-[13px] text-[#8f8e8b]">{user?.email ?? ''}</p>
              </div>
            </div>

            <div className="mx-6 border-t border-[#f0efea]" />

            {/* Acciones */}
            <div className="flex flex-col gap-2 px-6 pt-4">
              <button
                type="button"
                onClick={() => { setShowProfileSheet(false); setShowLogoutConfirm(true) }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 text-[14px] font-bold text-red-600 transition-colors active:bg-red-100"
              >
                Cerrar sesión
              </button>
              <button
                type="button"
                onClick={() => setShowProfileSheet(false)}
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#edece7] bg-white text-[14px] font-semibold text-[#302f2b] transition-colors active:bg-[#f5f5f3]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal confirmación logout ──────────────────────────────────────── */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => !loggingOut && setShowLogoutConfirm(false)}
          />
          {/* Card */}
          <div className="relative w-full max-w-[320px] overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="px-6 pb-2 pt-6 text-center">
              <div
                className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl"
                style={{ background: '#fef2f2' }}
              >
                <span className="text-[22px]">👋</span>
              </div>
              <p className="text-[17px] font-black text-[#302f2b]">¿Cerrar sesión?</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#8f8e8b]">
                Vas a tener que volver a ingresar con tu email y contraseña para acceder a tu app.
              </p>
            </div>
            <div className="flex flex-col gap-2 px-6 pb-6 pt-4">
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogoutConfirmed}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-[14px] font-bold text-white transition-colors active:bg-red-700 disabled:opacity-60"
              >
                {loggingOut ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : 'Sí, cerrar sesión'}
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setShowLogoutConfirm(false)}
                className="flex h-12 w-full items-center justify-center rounded-xl border border-[#edece7] bg-white text-[14px] font-semibold text-[#302f2b] transition-colors active:bg-[#f5f5f3] disabled:opacity-60"
              >
                No, quedarme
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
