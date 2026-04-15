'use client'

import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { getLastClubActivityDay, hasRpeForDate } from '@/lib/club-schedule'
import { StudentAuthScreen } from './student-auth-screen'
import { RpeQuickCard } from './rpe-quick-card'
import type { ClubActivityDay } from '@/lib/club-schedule'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Clock, LogOut } from 'lucide-react'

// ─── Tipos ────────────────────────────────────────────────────────────────────

type ClientProfile = {
  id: string
  name: string
  email: string | null
  client_token: string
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

type DashboardData = {
  client: ClientProfile
  routine: Routine | null
  sessions: SessionLogRow[]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatRelative(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff < 7) return `Hace ${diff} días`
  return `Hace ${Math.floor(diff / 7)} sem.`
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

function rpeColor(rpe: number): string {
  if (rpe <= 3) return '#2a6b4a'
  if (rpe <= 6) return '#d4a024'
  if (rpe <= 8) return '#e07a2a'
  return '#e04a6b'
}

function getGreeting(): string {
  const utcMs = Date.now() + new Date().getTimezoneOffset() * 60_000
  const h = new Date(utcMs - 3 * 60 * 60_000).getHours()
  if (h >= 6 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

// ─── Fetch de datos del alumno (cliente-side) ─────────────────────────────────

async function fetchDashboardData(
  supabase: ReturnType<typeof createBrowserSupabase>,
  userId: string,
  token: string,
): Promise<DashboardData | null> {
  // 1. Buscar cliente por user_id
  let { data: client } = await supabase
    .from('clients')
    .select('id, name, email, client_token')
    .eq('user_id', userId)
    .maybeSingle()

  // Si no está vinculado aún (primer login), vincular ahora via token
  if (!client) {
    const { data: clientByToken } = await supabase
      .from('clients')
      .select('id, name, email, client_token')
      .eq('client_token', token)
      .is('user_id', null)
      .maybeSingle()

    if (clientByToken) {
      await supabase
        .from('clients')
        .update({ user_id: userId })
        .eq('id', clientByToken.id)
      client = clientByToken
    }
  }

  if (!client) return null

  // 2. Rutina activa
  const { data: assignments } = await supabase
    .from('routine_assignments')
    .select('routine_id')
    .eq('client_id', client.id)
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

      // Secciones y ejercicios en bloque
      const { data: sections } = dayRows.length
        ? await supabase
            .from('routine_sections')
            .select('id, day_id, name')
            .in('day_id', dayRows.map((d) => d.id))
            .order('order_index')
        : { data: [] }

      const { data: exercises } = sections && sections.length
        ? await supabase
            .from('routine_exercises')
            .select('id, section_id, name, sets, reps')
            .in('section_id', (sections ?? []).map((s: { id: string }) => s.id))
            .order('order_index')
        : { data: [] }

      const exBySection = new Map<string, typeof exercises>()
      ;(exercises ?? []).forEach((ex: { section_id: string }) => {
        const arr = exBySection.get(ex.section_id) ?? []
        arr.push(ex)
        exBySection.set(ex.section_id, arr)
      })

      const secByDay = new Map<string, typeof sections>()
      ;(sections ?? []).forEach((s: { day_id: string }) => {
        const arr = secByDay.get(s.day_id) ?? []
        arr.push({ ...s, exercises: exBySection.get((s as { id: string }).id) ?? [] })
        secByDay.set(s.day_id, arr)
      })

      routine = {
        ...(routineRow as { id: string; name: string; duration_weeks: number | null }),
        days: dayRows.map((d) => ({ ...d, sections: (secByDay.get(d.id) ?? []) as RoutineDay['sections'] })),
      }
    }
  }

  // 3. Últimas 30 sesiones
  const { data: sessions } = await supabase
    .from('session_logs')
    .select('*')
    .eq('client_id', client.id)
    .order('logged_at', { ascending: false })
    .limit(30)

  return {
    client: client as ClientProfile,
    routine,
    sessions: (sessions ?? []) as SessionLogRow[],
  }
}

// ─── Sub-wrapper para cargar el nombre antes de mostrar auth ─────────────────

function StudentAuthScreenWithName({
  token,
  supabase,
}: {
  token: string
  supabase: ReturnType<typeof createBrowserSupabase>
}) {
  const [name, setName] = useState<string | undefined>(undefined)

  useEffect(() => {
    void supabase
      .from('clients')
      .select('name')
      .eq('client_token', token)
      .maybeSingle()
      .then(({ data }) => setName(data?.name ?? undefined))
  }, [token, supabase])

  return (
    <StudentAuthScreen
      token={token}
      clientName={name}
      onSuccess={() => {
        // onAuthStateChange en el padre se encarga de actualizar el estado
      }}
    />
  )
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function StudentDashboard({ token }: { token: string }) {
  const [authState, setAuthState] = useState<'loading' | 'unauthenticated' | 'authenticated'>('loading')
  const [user, setUser] = useState<User | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [activity, setActivity] = useState<ClubActivityDay | null>(null)

  const supabase = createBrowserSupabase()

  const loadData = useCallback(
    async (authUser: User) => {
      setDataLoading(true)
      const result = await fetchDashboardData(supabase, authUser.id, token)
      setData(result)
      setDataLoading(false)
    },
    [supabase, token],
  )

  useEffect(() => {
    setActivity(getLastClubActivityDay())

    // Verificar sesión existente
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        setAuthState('authenticated')
        void loadData(session.user)
      } else {
        setAuthState('unauthenticated')
      }
    })

    // Escuchar cambios de auth (login/logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user)
        setAuthState('authenticated')
        void loadData(session.user)
      } else {
        setUser(null)
        setAuthState('unauthenticated')
        setData(null)
      }
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSaveRpe(rpe: number, comment: string) {
    if (!data) return
    await supabase.from('session_logs').insert({
      client_id: data.client.id,
      rpe,
      comments: comment.trim() || null,
      exercises_completed: [],
      // logged_at default = now() en Supabase (corresponde al día actual o al día del entrenamiento)
    })
    // Recargar sesiones
    const { data: updated } = await supabase
      .from('session_logs')
      .select('*')
      .eq('client_id', data.client.id)
      .order('logged_at', { ascending: false })
      .limit(30)
    setData((prev) => prev ? { ...prev, sessions: (updated ?? []) as SessionLogRow[] } : prev)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  // ── Loading inicial ──────────────────────────────────────────────────────────
  if (authState === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  // ── Sin autenticación → mostrar login/registro ────────────────────────────
  if (authState === 'unauthenticated') {
    return (
      <StudentAuthScreenWithName token={token} supabase={supabase} />
    )
  }

  // ── Cargando datos ────────────────────────────────────────────────────────
  if (dataLoading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  const { client, routine, sessions } = data
  const firstName = client.name.split(' ')[0]
  const rpeLogged = activity ? hasRpeForDate(sessions, activity.dateStr) : false
  const lastRpe = rpeLogged && activity
    ? sessions.find((s) => {
        const d = new Date(s.logged_at)
        const argMs = d.getTime() - 3 * 60 * 60_000
        const argDate = new Date(argMs)
        const str = `${argDate.getFullYear()}-${String(argDate.getMonth() + 1).padStart(2, '0')}-${String(argDate.getDate()).padStart(2, '0')}`
        return str === activity.dateStr && s.rpe !== null
      })?.rpe
    : null

  // ── Dashboard ─────────────────────────────────────────────────────────────
  return (
    <div className="px-4 pb-8 pt-7">
      {/* Saludo + logout */}
      <header className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-sm text-[#8f8e8b]">{getGreeting()},</p>
          <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-[#302f2b]">
            {firstName} 👋
          </h1>
        </div>
        <button
          onClick={handleLogout}
          className="mt-1 flex items-center gap-1.5 rounded-xl border border-[#edece7] px-3 py-2 text-[12px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#302f2b]"
        >
          <LogOut className="size-3.5" />
          Salir
        </button>
      </header>

      {/* ── Card RPE (lo primero que ve el alumno) ─────────────────────────── */}
      {activity && (
        <RpeQuickCard
          activity={activity}
          alreadyLogged={rpeLogged}
          existingRpe={lastRpe}
          onSave={handleSaveRpe}
        />
      )}

      {/* ── Rutina activa ─────────────────────────────────────────────────── */}
      {routine ? (
        <section className="mb-5 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
          <div className="bg-[#2a6b4a] px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#a8d8bc]">
              Tu rutina activa
            </p>
            <h2 className="mt-1 text-[18px] font-bold text-white">{routine.name}</h2>
            {routine.duration_weeks && (
              <p className="mt-0.5 text-[12px] text-[#a8d8bc]">
                {routine.duration_weeks} semanas · {routine.days.length} días
              </p>
            )}
          </div>
          <div className="px-5 py-4">
            <Link
              href={`/c/${token}/rutina`}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
            >
              Ver rutina completa
              <ArrowRight className="size-5" />
            </Link>
          </div>
        </section>
      ) : (
        <section className="mb-5 rounded-2xl border border-[#edece7] bg-white px-5 py-8 text-center">
          <p className="text-[15px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">
            Tu entrenador todavía no te asignó una rutina.
          </p>
        </section>
      )}

      {/* ── Últimas sesiones ────────────────────────────────────────────────── */}
      {sessions.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#302f2b]">Últimas sesiones</h3>
            <Link href={`/c/${token}/historial`} className="text-[13px] font-semibold text-[#2a6b4a]">
              Ver todas →
            </Link>
          </div>
          <ul className="space-y-2">
            {sessions.slice(0, 3).map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-3 rounded-xl border border-[#edece7] bg-white px-4 py-3"
              >
                <CheckCircle2 className="size-5 shrink-0 text-[#2a6b4a]" />
                <div className="flex-1">
                  <p className="text-[13px] font-semibold capitalize text-[#302f2b]">
                    {formatRelative(s.logged_at)}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#8f8e8b]">
                    {s.duration_minutes != null && s.duration_minutes > 0 && (
                      <span className="flex items-center gap-1">
                        <Clock className="size-3" />
                        {formatDuration(s.duration_minutes)}
                      </span>
                    )}
                    {s.rpe != null && (
                      <span className="font-semibold" style={{ color: rpeColor(s.rpe) }}>
                        RPE {s.rpe}/10
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sessions.length === 0 && (
        <section className="mt-2 rounded-2xl border border-dashed border-[#edece7] px-5 py-8 text-center">
          <p className="text-[14px] font-semibold text-[#302f2b]">Todavía no registraste sesiones</p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">
            Completá tu primer entrenamiento para ver tu historial acá.
          </p>
        </section>
      )}
    </div>
  )
}
