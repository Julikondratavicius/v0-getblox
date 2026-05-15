'use client'

import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from './student-auth-screen'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import Link from 'next/link'
import { ArrowRight, MessageCircle, Dumbbell, Flame, TrendingUp, ChevronRight } from 'lucide-react'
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
      continue // hoy puede no tener sesión aún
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

function initials(name: string): string {
  return name.split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?'
}

// ─── Fetch de datos ───────────────────────────────────────────────────────────

async function fetchDashboardData(
  supabase: ReturnType<typeof createBrowserSupabase>,
  userId: string,
  token: string,
): Promise<DashboardData | null> {

  // 1. Cliente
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

  // 2. Nombre del coach
  let coachName = 'Tu entrenador'
  if ((client as ClientProfile).trainer_id) {
    const { data: trainer } = await supabase
      .from('trainers')
      .select('name')
      .eq('id', (client as ClientProfile).trainer_id)
      .maybeSingle()
    if (trainer?.name) coachName = (trainer as { name: string }).name
  }

  // 3. Último mensaje del coach
  const { data: lastMsgRow } = await supabase
    .from('messages')
    .select('body, sent_at')
    .eq('client_id', (client as ClientProfile).id)
    .eq('direction', 'outbound')
    .neq('channel', 'note')
    .order('sent_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  // 4. Rutina activa
  const { data: assignments } = await supabase
    .from('routine_assignments')
    .select('routine_id')
    .eq('client_id', (client as ClientProfile).id)
    .is('unassigned_at', null)
    .limit(1)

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

  // 5. Últimas 60 sesiones
  const { data: sessions } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', (client as ClientProfile).id)
    .order('logged_at', { ascending: false })
    .limit(60)

  return {
    client: client as ClientProfile,
    routine,
    sessions: (sessions ?? []) as SessionLogRow[],
    coachName,
    lastCoachMsg: lastMsgRow as LastCoachMsg | null,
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

  const supabase = createBrowserSupabase()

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
        setUser(null)
        setAuthState('unauthenticated')
        setData(null)
        setDataError(false)
      }
    })
    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleLogout() { await supabase.auth.signOut() }

  // ── Estados de carga / auth ────────────────────────────────────────────────

  if (authState === 'loading' || dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafaf8] px-6 text-center"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
        <p className="text-4xl">🔗</p>
        <p className="mt-4 text-[18px] font-bold text-[#302f2b]">Este link no es válido o expiró</p>
        <p className="mt-2 max-w-xs text-[14px] text-[#8f8e8b]">Pedile a tu entrenador que te reenvíe el link.</p>
        <button onClick={handleLogout} className="mt-6 text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline">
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
  const adh            = adherence28(sessions, client.training_days_per_week ?? 3)

  // ── Dashboard ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden px-5 pb-8 pt-10"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)' }}
      >
        {/* Decorative circle */}
        <div className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #72e0a0, transparent)' }} />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-white/50">{getGreeting()},</p>
            <h1 className="mt-0.5 text-[30px] font-black leading-tight text-white">
              {firstName} 👋
            </h1>
            <p className="mt-1.5 text-[13px] text-white/60">
              Con <span className="font-semibold text-[#72e0a0]">{coachName}</span>
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full text-[15px] font-black text-white/80"
            style={{ background: 'rgba(255,255,255,0.1)' }}
            aria-label="Cerrar sesión"
          >
            {initials(client.name)}
          </button>
        </div>

        {/* Stats row */}
        <div className="relative mt-6 grid grid-cols-3 gap-2">
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div className="flex items-center justify-center gap-1 text-[#72e0a0]">
              <Dumbbell className="size-3.5" />
              <p className="text-[20px] font-black leading-none">{monthSessions}</p>
            </div>
            <p className="mt-1 text-[10px] font-medium text-white/50">este mes</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div className="flex items-center justify-center gap-1 text-[#72e0a0]">
              <TrendingUp className="size-3.5" />
              <p className="text-[20px] font-black leading-none">
                {adh !== null ? `${adh}%` : '—'}
              </p>
            </div>
            <p className="mt-1 text-[10px] font-medium text-white/50">adherencia</p>
          </div>
          <div className="rounded-2xl px-3 py-3 text-center" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <div className="flex items-center justify-center gap-1 text-[#72e0a0]">
              <Flame className="size-3.5" />
              <p className="text-[20px] font-black leading-none">{streak}</p>
            </div>
            <p className="mt-1 text-[10px] font-medium text-white/50">racha días</p>
          </div>
        </div>
      </div>

      {/* ── Contenido ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 px-4 py-5">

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
          <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white">
            {/* Header */}
            <div className="px-5 py-4" style={{ background: 'linear-gradient(135deg, #1a3829, #2a6b4a)' }}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#72e0a0]">
                Próximo entrenamiento
              </p>
              <h2 className="mt-1 text-[20px] font-black leading-tight text-white">
                {nextDayResult.day.name ?? `Día ${nextDayResult.index + 1}`}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
                  {routine.name}
                </span>
                <span className="text-[11px] text-white/60">
                  {nextDayResult.day.sections.reduce((n, s) => n + s.exercises.length, 0)} ejercicios
                </span>
              </div>
            </div>

            {/* Section pills */}
            {nextDayResult.day.sections.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-5 pt-4">
                {nextDayResult.day.sections.slice(0, 4).map((sec) => (
                  <span
                    key={sec.id}
                    className="rounded-full border border-[#edece7] bg-[#f9f9f7] px-2.5 py-1 text-[11px] font-semibold text-[#5e5d5c]"
                  >
                    {sec.name} · {sec.exercises.length}
                  </span>
                ))}
                {nextDayResult.day.sections.length > 4 && (
                  <span className="rounded-full border border-[#edece7] bg-[#f9f9f7] px-2.5 py-1 text-[11px] text-[#8f8e8b]">
                    +{nextDayResult.day.sections.length - 4} más
                  </span>
                )}
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-col gap-2 px-5 py-4">
              <Link
                href={`/c/${token}/sesion`}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-black text-white transition-colors"
                style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
              >
                Comenzar entrenamiento
                <ArrowRight className="size-5" />
              </Link>
              <Link
                href={`/c/${token}/rutina`}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#edece7] text-[13px] font-semibold text-[#302f2b] transition-colors hover:bg-[#f9f9f7]"
              >
                Ver plan completo <ChevronRight className="size-4 text-[#c1c0bb]" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#edece7] bg-white px-5 py-8 text-center">
            <Dumbbell className="mx-auto size-8 text-[#c1c0bb]" strokeWidth={1.5} />
            <p className="mt-3 text-[15px] font-bold text-[#302f2b]">Sin rutina asignada</p>
            <p className="mt-1 text-[13px] text-[#8f8e8b]">
              {coachName} todavía no te asignó una rutina.
            </p>
          </div>
        )}

        {/* ── Mensaje del coach ──────────────────────────────────────────── */}
        {lastCoachMsg && (
          <Link
            href={`/c/${token}/mensajes`}
            className="group flex items-start gap-3 rounded-2xl border border-[#edece7] bg-white px-4 py-4 transition-all hover:border-[#2a6b4a]/30 hover:bg-[#f5fbf7]"
          >
            <div
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full text-[12px] font-black text-[#2a6b4a]"
              style={{ background: '#f0f9f4' }}
            >
              {initials(coachName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-bold text-[#302f2b]">{coachName}</p>
                <span className="shrink-0 text-[11px] text-[#c1c0bb]">{relativeTime(lastCoachMsg.sent_at)}</span>
              </div>
              <p className="mt-0.5 truncate text-[13px] text-[#8f8e8b]">{lastCoachMsg.body}</p>
            </div>
            <MessageCircle className="mt-0.5 size-4 shrink-0 text-[#2a6b4a] opacity-0 transition-opacity group-hover:opacity-100" />
          </Link>
        )}

        {/* ── Motivación si no hay nada pendiente ───────────────────────── */}
        {!pendingRpeSession && sessions.length > 0 && !lastCoachMsg && (
          <div className="rounded-2xl border border-[#e8f5ee] bg-[#f5fbf7] px-4 py-3">
            <p className="text-[13px] font-semibold text-[#2a6b4a]">
              🔥 {monthSessions > 0
                ? `Ya hiciste ${monthSessions} sesión${monthSessions > 1 ? 'es' : ''} este mes. ¡Seguí así!`
                : 'Empezá el mes con todo. Tu entrenamiento te espera.'}
            </p>
          </div>
        )}

      </div>
    </div>
  )
}
