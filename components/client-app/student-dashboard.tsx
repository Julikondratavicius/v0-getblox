'use client'

import { useCallback, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from './student-auth-screen'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import Link from 'next/link'
import { ArrowRight, LogOut } from 'lucide-react'
import { RpeQuickCard } from './rpe-quick-card'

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

// Información mínima del cliente que se pre-carga por token (sin auth)
type ClientPreview = {
  id: string
  name: string
  email: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDayLabel(iso: string): string {
  const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  return DAYS[new Date(iso).getDay()]
}

function getNextDay(
  routine: Routine | null,
  sessions: SessionLogRow[],
): { day: RoutineDay; index: number } | null {
  if (!routine || routine.days.length === 0) return null
  const lastDayId = sessions.find((s) => s.routine_day_id)?.routine_day_id
  if (!lastDayId) return { day: routine.days[0], index: 0 }
  const idx = routine.days.findIndex((d) => d.id === lastDayId)
  const nextIdx = idx >= 0 ? (idx + 1) % routine.days.length : 0
  return { day: routine.days[nextIdx], index: nextIdx }
}

function getGreeting(): string {
  const utcMs = Date.now() + new Date().getTimezoneOffset() * 60_000
  const h = new Date(utcMs - 3 * 60 * 60_000).getHours()
  if (h >= 6 && h < 13) return 'Buenos días'
  if (h >= 13 && h < 20) return 'Buenas tardes'
  return 'Buenas noches'
}

// ─── Fetch de datos del alumno ────────────────────────────────────────────────

async function fetchDashboardData(
  supabase: ReturnType<typeof createBrowserSupabase>,
  userId: string,
  token: string,
): Promise<DashboardData | null> {
  // 1. Buscar cliente por user_id (ya vinculado)
  let { data: client } = await supabase
    .from('clients')
    .select('id, name, email, client_token')
    .eq('user_id', userId)
    .maybeSingle()

  // Si no está vinculado aún, usar la función SECURITY DEFINER para buscar por token
  // (la RLS bloquea la búsqueda directa cuando user_id IS NULL)
  if (!client) {
    const { data: rows } = await supabase
      .rpc('get_client_by_token', { p_token: token })
    const clientByToken = Array.isArray(rows) ? (rows[0] ?? null) : rows

    if (clientByToken) {
      // Vincular el usuario autenticado a este cliente
      await supabase.rpc('claim_client_by_token', { p_token: token })
      client = clientByToken as ClientProfile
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

// ─── Componente principal ─────────────────────────────────────────────────────

export function StudentDashboard({ token }: { token: string }) {
  const [authState, setAuthState] = useState<'loading' | 'unauthenticated' | 'authenticated'>('loading')
  const [user, setUser] = useState<User | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [dataError, setDataError] = useState(false)
  const [rpeSubmitted, setRpeSubmitted] = useState(false)
  // Vista previa del cliente (nombre + email) para personalizar el auth screen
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
    // Pre-cargar info del cliente por token (sin auth) para personalizar la pantalla
    // Usa la función SECURITY DEFINER que bypasa RLS
    void supabase.rpc('get_client_by_token', { p_token: token }).then(({ data: rows }) => {
      const row = Array.isArray(rows) ? (rows[0] ?? null) : rows
      if (row) {
        setClientPreview({ id: row.id as string, name: row.name as string, email: row.email as string | null })
      }
    })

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
        setDataError(false)
      }
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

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

  // ── Sin autenticación → pantalla de auth personalizada ────────────────────
  if (authState === 'unauthenticated') {
    return (
      <StudentAuthScreen
        token={token}
        clientName={clientPreview?.name}
        clientEmail={clientPreview?.email ?? undefined}
        onSuccess={() => {
          // onAuthStateChange se encarga de actualizar el estado
        }}
      />
    )
  }

  // ── Cargando datos tras auth ───────────────────────────────────────────────
  if (dataLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  // ── Link inválido o cliente no encontrado ─────────────────────────────────
  if (dataError || !data) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center bg-[#fafaf8] px-6 text-center"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <p className="text-4xl">🔗</p>
        <p className="mt-4 text-[18px] font-bold text-[#302f2b]">
          Este link no es válido o expiró
        </p>
        <p className="mt-2 max-w-xs text-[14px] text-[#8f8e8b]">
          Pedile a tu entrenador que te reenvíe el link actualizado.
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-6 text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
        >
          Cerrar sesión
        </button>
      </div>
    )
  }

  const { client, routine, sessions } = data
  const firstName = client.name.split(' ')[0]

  const pendingRpeSession =
    !rpeSubmitted &&
    sessions.length > 0 &&
    sessions[0].rpe === null &&
    Date.now() - new Date(sessions[0].logged_at).getTime() < 3 * 86_400_000
      ? sessions[0]
      : null

  const nextDayResult = getNextDay(routine, sessions)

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

      {/* ── RPE pendiente ─────────────────────────────────────────────────── */}
      {pendingRpeSession && (
        <RpeQuickCard
          alreadyLogged={false}
          existingRpe={null}
          dateLabel={formatDayLabel(pendingRpeSession.logged_at)}
          onSave={async (rpe, comment) => {
            await supabase
              .from('session_logs')
              .update({ rpe, comments: comment || null })
              .eq('id', pendingRpeSession.id)
            setRpeSubmitted(true)
          }}
        />
      )}

      {/* ── Próximo entrenamiento ──────────────────────────────────────────── */}
      {routine && nextDayResult ? (
        <section className="mb-5 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
          <div className="bg-[#2a6b4a] px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#a8d8bc]">
              Próximo entrenamiento
            </p>
            <h2 className="mt-1 text-[18px] font-bold text-white">
              {nextDayResult.day.name || `Día ${nextDayResult.index + 1}`}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#a8d8bc]">
              {routine.name} ·{' '}
              {nextDayResult.day.sections.reduce((n, s) => n + s.exercises.length, 0)} ejercicios
            </p>
          </div>
          <div className="space-y-2 px-5 py-4">
            <Link
              href={`/c/${token}/sesion`}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
            >
              Comenzar entrenamiento
              <ArrowRight className="size-5" />
            </Link>
            <Link
              href={`/c/${token}/rutina`}
              className="flex h-11 w-full items-center justify-center rounded-xl border border-[#edece7] text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#f9f9f7]"
            >
              Ver mi plan completo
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
    </div>
  )
}
