'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { IconBook as BookOpen, IconMessageCircle as MessageCircle, IconPhone as Phone, IconMail as Mail, IconCalendar as Calendar, IconBarbell as Dumbbell, IconTrendingUp as TrendingUp, IconBolt as Zap, IconClock as Clock, IconPencil as Pencil, IconCheck as Check, IconX as XIcon, IconArchive as Archive, IconAlertTriangle as AlertTriangle, IconArrowsLeftRight as ArrowLeftRight, IconLock as Lock } from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useFeatures } from '@/hooks/useFeatures'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'
import { AssignRoutineModal } from '@/components/blox-admin/assign-routine-modal'
import { duplicateRoutine, listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { localDateKey } from '@/lib/timezone'
import { RpeTrendChart } from '@/components/shared/rpe-trend-chart'
import { TrainingLoadPanel } from '@/components/shared/training-load-panel'

// ── Tipos ────────────────────────────────────────────────────────────────────

type RoutineAssignment = {
  routine_id: string
  assigned_at: string
  starts_on: string | null
  end_date: string | null
  routine_name: string
}

type ProfileData = {
  client: ClientRow
  sessions: SessionLogRow[]
  assignment: RoutineAssignment | null
  totalSessions: number
}

type TabKey = 'progreso' | 'datos'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'progreso', label: 'Progreso' },
  { key: 'datos', label: 'Datos del atleta' },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = parts[0]?.[0] ?? ''
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

function formatRelative(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  if (diff < 7) return `Hace ${diff} días`
  if (diff < 30) return `Hace ${Math.floor(diff / 7)} sem.`
  return `Hace ${Math.floor(diff / 30)} mes${Math.floor(diff / 30) > 1 ? 'es' : ''}`
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function formatAssignedAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Asignada hoy'
  if (diff === 1) return 'Asignada ayer'
  if (diff < 7) return `Asignada hace ${diff} días`
  const weeks = Math.floor(diff / 7)
  return `Asignada hace ${weeks} semana${weeks > 1 ? 's' : ''}`
}

function todayDateKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function assignmentStartKey(a: Pick<RoutineAssignment, 'assigned_at' | 'starts_on'>): string {
  return a.starts_on ?? a.assigned_at.slice(0, 10)
}

function pickVisibleAssignment(rows: RoutineAssignment[]): RoutineAssignment | null {
  const today = todayDateKey()
  const active = rows
    .filter((a) => assignmentStartKey(a) <= today && (!a.end_date || a.end_date.slice(0, 10) >= today))
    .sort((a, b) => assignmentStartKey(b).localeCompare(assignmentStartKey(a)) || b.assigned_at.localeCompare(a.assigned_at))
  if (active[0]) return active[0]

  return rows
    .filter((a) => assignmentStartKey(a) > today)
    .sort((a, b) => assignmentStartKey(a).localeCompare(assignmentStartKey(b)) || b.assigned_at.localeCompare(a.assigned_at))[0] ?? null
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

/** Genera los últimos N días como strings YYYY-MM-DD (más antiguo primero) */
function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(localDateKey(d))
  }
  return days
}

/** Días de semana abreviados (Lun = índice 0) */
const DOW_LABELS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

function getDow(iso: string): number {
  // JS: 0=Dom, so remap to Lun=0
  const raw = new Date(iso + 'T12:00:00').getDay()
  return (raw + 6) % 7
}

function rpeColor(rpe: number): string {
  if (rpe <= 4) return '#22c55e'  // verde intenso
  if (rpe <= 6) return '#2a6b4a'  // verde oscuro
  if (rpe <= 7) return '#d97706'  // amarillo
  if (rpe <= 8) return '#ea580c'  // naranja
  return '#dc2626'                // rojo
}

function rpeBg(rpe: number): string {
  if (rpe <= 4) return '#f0fdf4'
  if (rpe <= 6) return '#f0f9f4'
  if (rpe <= 7) return '#fffbeb'
  if (rpe <= 8) return '#fff7ed'
  return '#fef2f2'
}

/**
 * Carga de la sesión (método sRPE de Foster): tiempo de trabajo × esfuerzo
 * percibido. Null si falta alguno de los dos datos — no hay UA sin ambos.
 */
function sessionUA(s: Pick<SessionLogRow, 'rpe' | 'duration_minutes'>): number | null {
  if (s.rpe == null || s.duration_minutes == null || s.duration_minutes <= 0) return null
  return s.rpe * s.duration_minutes
}

function formatUA(ua: number): string {
  return `${ua.toLocaleString('es-AR')} UA`
}

// ── Componente principal ─────────────────────────────────────────────────────

export function ClientePerfilClient({ clientId }: { clientId: string }) {
  const { supabase, trainerId, is_superadmin } = useCoach()
  const router = useRouter()
  const features = useFeatures()
  const { setItems } = useBreadcrumb()
  const [data, setData] = React.useState<ProfileData | null>(null)
  const [loading, setLoading] = React.useState(true)

  const clientName = data?.client.name
  React.useEffect(() => {
    if (!clientName) return
    setItems([
      { label: 'Mis atletas', href: '/blox/admin/clientes' },
      { label: clientName },
    ])
    return () => setItems([])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientName])

  // Notes editing
  const [notes, setNotes] = React.useState('')
  const [notesEditing, setNotesEditing] = React.useState(false)
  const [notesSaving, setNotesSaving] = React.useState(false)

  // Tabs
  const [tab, setTab] = React.useState<TabKey>('progreso')

  // Client data editing (modal — sólo días/semana es editable desde el admin)
  const [clientEditing, setClientEditing] = React.useState(false)
  const [editDays, setEditDays] = React.useState(3)
  const [clientSaving, setClientSaving] = React.useState(false)

  // Archive (soft-delete)
  const [showArchiveConfirm, setShowArchiveConfirm] = React.useState(false)
  const [archiving, setArchiving] = React.useState(false)

  // Change routine modal
  const [changeOpen, setChangeOpen] = React.useState(false)
  const [routines, setRoutines] = React.useState<RoutineRow[] | null>(null)
  const [routinesLoading, setRoutinesLoading] = React.useState(false)
  const [selectedRoutineId, setSelectedRoutineId] = React.useState('')
  const [durationWeeks, setDurationWeeks] = React.useState(4)
  const [startDate, setStartDate] = React.useState(todayDateKey)
  const [assigning, setAssigning] = React.useState(false)
  const [renewing, setRenewing] = React.useState(false)

  React.useEffect(() => {
    if (data) {
      setNotes(data.client.notes ?? '')
      setEditDays(data.client.training_days_per_week ?? 3)
    }
  }, [data])

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)

      // Cliente
      const { data: client } = await supabase
        .from('clients')
        .select('*')
        .eq('id', clientId)
        .eq('trainer_id', trainerId)
        .maybeSingle()

      if (!client || cancelled) { setLoading(false); return }

      // Total de sesiones (count exacto)
      const { count: totalSessions } = await supabase
        .from('session_logs')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId)

      // Sesiones (últimas 84)
      const { data: sessions } = await supabase
        .from('session_logs')
        .select('*')
        .eq('client_id', clientId)
        .order('logged_at', { ascending: false })
        .limit(84)

      // Asignación activa
      const { data: assignments } = await supabase
        .from('routine_assignments')
        .select('routine_id, assigned_at, starts_on, end_date, routines(name)')
        .eq('client_id', clientId)
        .is('unassigned_at', null)
        .order('assigned_at', { ascending: false })
        .limit(10)

      let assignment: RoutineAssignment | null = null

      if (assignments && assignments.length > 0) {
        type AssignmentJoin = {
          routine_id: string
          assigned_at: string
          starts_on: string | null
          end_date: string | null
          routines: { name: string } | null
        }
        assignment = pickVisibleAssignment(
          ((assignments ?? []) as unknown as AssignmentJoin[]).map((row) => ({
            routine_id: row.routine_id,
            assigned_at: row.assigned_at,
            starts_on: row.starts_on,
            end_date: row.end_date,
            routine_name: row.routines?.name ?? '',
          })).filter((row) => row.routine_name),
        )
      }

      if (!assignment && (client as ClientRow).current_routine_name) {
        const { data: matchingRoutine } = await supabase
          .from('routines')
          .select('id, name, created_at')
          .eq('trainer_id', trainerId)
          .eq('name', (client as ClientRow).current_routine_name ?? '')
          .neq('status', 'archived')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        assignment = {
          routine_id: (matchingRoutine as { id: string } | null)?.id ?? '',
          assigned_at: (client as ClientRow).created_at,
          starts_on: null,
          end_date: null,
          routine_name: (client as ClientRow).current_routine_name ?? '',
        }
      }

      if (!cancelled) {
        setData({
          client: client as ClientRow,
          sessions: (sessions ?? []) as SessionLogRow[],
          assignment,
          totalSessions: totalSessions ?? 0,
        })
        setLoading(false)
      }
    }

    void load()
    return () => { cancelled = true }
  }, [clientId, trainerId, supabase])

  async function openChangeRoutine() {
    if (!data) return
    setSelectedRoutineId(data.assignment?.routine_id ?? '')
    setStartDate(todayDateKey())
    setChangeOpen(true)
    if (routines === null) {
      setRoutinesLoading(true)
      try {
        const list = await listRoutinesByTrainer(supabase, trainerId)
        setRoutines(list)
      } catch (err) {
        console.error('[perfil] listRoutinesByTrainer:', err)
        toast.error('No se pudieron cargar las rutinas')
      } finally {
        setRoutinesLoading(false)
      }
    }
  }

  function closeChangeRoutine() {
    setChangeOpen(false)
    setSelectedRoutineId('')
    setStartDate(todayDateKey())
  }

  async function confirmChangeRoutine() {
    if (!data || !selectedRoutineId || assigning) return
    const routine = routines?.find((r) => r.id === selectedRoutineId)
    if (!routine) return

    setAssigning(true)
    try {
      const { error } = await supabase.rpc('assign_routine_to_client', {
        p_routine_id: selectedRoutineId,
        p_client_id: clientId,
        p_routine_name: routine.name,
        p_duration_weeks: durationWeeks,
        p_starts_on: startDate,
      })
      if (error) throw new Error(error.message)

      toast.success(`Rutina "${routine.name}" asignada`)
      closeChangeRoutine()

      if (startDate <= todayDateKey()) {
        // Refrescar localmente el assignment solo si reemplaza hoy.
        setData((prev) => prev ? {
          ...prev,
          assignment: {
            routine_id: selectedRoutineId,
            assigned_at: new Date().toISOString(),
            starts_on: startDate,
            end_date: null,
            routine_name: routine.name,
          },
        } : prev)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo asignar la rutina: ${msg}`)
    } finally {
      setAssigning(false)
    }
  }

  async function programNextRoutine() {
    if (!data?.assignment || renewing) return
    setRenewing(true)
    try {
      const created = await duplicateRoutine(supabase, data.assignment.routine_id, trainerId)
      toast.success('Copia creada. Editala y asignala con fecha de inicio.')
      router.push(`/blox/admin/rutinas/${created.id}/editar`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo crear la próxima rutina: ${msg}`)
      setRenewing(false)
    }
  }

  async function saveNotes() {
    if (!data) return
    setNotesSaving(true)
    const { error } = await supabase
      .from('clients')
      .update({ notes: notes.trim() || null })
      .eq('id', clientId)
    setNotesSaving(false)
    if (error) {
      toast.error('No se pudieron guardar las notas')
    } else {
      setNotesEditing(false)
      toast.success('Notas guardadas')
    }
  }

  async function saveClientData() {
    if (!data) return
    setClientSaving(true)
    const { error } = await supabase
      .from('clients')
      .update({ training_days_per_week: editDays })
      .eq('id', clientId)
    setClientSaving(false)
    if (error) {
      toast.error('No se pudieron guardar los datos')
    } else {
      setClientEditing(false)
      toast.success('Datos actualizados')
      // Refrescar data local
      setData((prev) => prev ? {
        ...prev,
        client: { ...prev.client, training_days_per_week: editDays },
      } : prev)
    }
  }

  async function archiveClient() {
    setArchiving(true)
    const { error } = await supabase
      .from('clients')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', clientId)
    setArchiving(false)
    if (error) {
      // La columna archived_at todavía no existe en la BD (migración pendiente)
      const needsMigration =
        error.message?.toLowerCase().includes('archived_at') ||
        (error as { code?: string }).code === '42703'
      toast.error(
        needsMigration
          ? 'Aplicá la migración 20260515230000 en Supabase para habilitar esta función.'
          : 'No se pudo archivar al atleta'
      )
    } else {
      toast.success('Atleta archivado')
      router.push('/blox/admin/clientes')
    }
  }

  const font = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center" style={font}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E7EAE6] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3" style={font}>
        <p className="text-[15px] font-semibold text-[#0C0E0C]">Atleta no encontrado</p>
        <Link href="/blox/admin/clientes" className="text-[13px] text-[#2a6b4a] hover:underline">
          ← Volver a atletas
        </Link>
      </div>
    )
  }

  const { client, sessions, assignment } = data

  // ── Métricas clave ─────────────────────────────────────────────────────────

  const last28 = lastNDays(28)
  const last84 = lastNDays(84)

  const sessionDays = new Set(
    sessions.map((s) => localDateKey(s.logged_at))
  )

  const sessionsInLast28 = last28.filter((d) => sessionDays.has(d)).length
  const trainingDaysPerWeek = client.training_days_per_week ?? 3
  const expectedIn28 = trainingDaysPerWeek * 4
  const adherencia = expectedIn28 > 0
    ? Math.min(100, Math.round((sessionsInLast28 / expectedIn28) * 100))
    : null

  const lastSession = sessions[0] ?? null

  // RPE promedio (últimas 10 sesiones con RPE)
  const sessionsWithRpe = sessions.filter((s) => s.rpe != null).slice(0, 10)
  const avgRpe = sessionsWithRpe.length > 0
    ? (sessionsWithRpe.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / sessionsWithRpe.length).toFixed(1)
    : null

  // Carga semanal (UA = tiempo × RPE, método sRPE): suma de los últimos 7 días.
  const last7Set = new Set(last28.slice(-7))
  const weeklyUA = sessions
    .filter((s) => last7Set.has(localDateKey(s.logged_at)))
    .reduce((sum, s) => sum + (sessionUA(s) ?? 0), 0)
  const weeklySessionsWithUA = sessions.filter(
    (s) => last7Set.has(localDateKey(s.logged_at)) && sessionUA(s) != null,
  ).length

  // Adherencia visual
  const adherenciaColor =
    adherencia == null ? '#667069'
    : adherencia >= 80 ? '#2a6b4a'
    : adherencia >= 50 ? '#d97706'
    : '#dc2626'

  // ── Heatmap 12 semanas ──────────────────────────────────────────────────────

  // Alinear al lunes de la semana más antigua para que quede prolijo
  const startDow = getDow(last84[0]) // 0=Lun
  // Rellenar días antes del primer día para completar la semana
  const paddedDays: (string | null)[] = Array(startDow).fill(null).concat(last84)
  // Organizar en semanas (columnas)
  const heatmapWeeks: (string | null)[][] = []
  for (let i = 0; i < paddedDays.length; i += 7) {
    heatmapWeeks.push(paddedDays.slice(i, i + 7))
  }
  // Asegurar que la última semana tenga 7 elementos
  const lastWeek = heatmapWeeks[heatmapWeeks.length - 1]
  if (lastWeek && lastWeek.length < 7) {
    while (lastWeek.length < 7) lastWeek.push(null)
  }

  function heatColor(day: string | null): string {
    if (!day) return 'transparent'
    if (sessionDays.has(day)) return '#2a6b4a'
    return '#eeecea'
  }

  // ── Links ──────────────────────────────────────────────────────────────────

  const whatsappLink = client.whatsapp
    ? `https://wa.me/${client.whatsapp.replace(/\D/g, '')}`
    : null

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-5 p-5 pb-12 md:p-6" style={font}>

      {/* ── Hero del cliente ──────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-lg border border-[#E7EAE6] bg-white">
        <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:gap-5">
          {/* Avatar */}
          <div
            className="flex size-16 shrink-0 items-center justify-center rounded-lg text-[22px] font-black tracking-tight text-[#2a6b4a] sm:size-20 sm:text-[26px]"
            style={{ background: '#e8f5ee' }}
          >
            {initials(client.name)}
          </div>

          {/* Info */}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="text-[22px] font-black leading-tight text-[#0C0E0C] sm:text-[26px]">
              {client.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#667069]">
              {client.email && (
                <span className="flex items-center gap-1">
                  <Mail className="size-3.5 shrink-0" />
                  {client.email}
                </span>
              )}
              {client.whatsapp && (
                <span className="flex items-center gap-1">
                  <Phone className="size-3.5 shrink-0" />
                  {client.whatsapp}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Dumbbell className="size-3.5 shrink-0" />
                {trainingDaysPerWeek} días/semana
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="size-3.5 shrink-0" />
                Desde {formatFullDate(client.created_at)}
              </span>
            </div>
          </div>

          {/* Acciones rápidas */}
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#22c55e] px-3.5 text-[13px] font-bold text-white transition-colors hover:bg-[#16a34a]"
              >
                <MessageCircle className="size-4" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      {/* ── Segmented control ─────────────────────────────────────────────────── */}
      <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
        <div
          role="tablist"
          aria-label="Secciones del perfil"
          className="inline-flex w-max min-w-full gap-1 rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-1 sm:w-auto sm:min-w-0"
        >
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex-1 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-bold transition-colors ${
                tab === key
                  ? 'bg-white text-[#0C0E0C]'
                  : 'text-[#667069] hover:text-[#0C0E0C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab: Progreso ─────────────────────────────────────────────────────── */}
      {tab === 'progreso' && (
      <div className="flex flex-col gap-4">

      {/* métricas clave — tira compacta (la carga es superadmin-only por ahora) */}
      <div className={`grid grid-cols-2 gap-3 ${is_superadmin ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>

        {/* Adherencia */}
        <div className="flex flex-col gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3.5 py-3">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="size-3.5 shrink-0 text-[#667069]" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667069]">Adherencia</span>
          </div>
          <p className="text-[22px] font-black leading-none" style={{ color: adherenciaColor }}>
            {adherencia !== null ? `${adherencia}%` : '—'}
          </p>
          <p className="text-[10px] text-[#8A928C]">últimas 4 sem.</p>
        </div>

        {/* Última sesión */}
        <div className="flex flex-col gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3.5 py-3">
          <div className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0 text-[#667069]" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667069]">Última sesión</span>
          </div>
          <p className="text-[17px] font-black leading-tight text-[#0C0E0C]">
            {lastSession ? formatRelative(lastSession.logged_at) : '—'}
          </p>
          <p className="text-[10px] text-[#8A928C]">
            {lastSession ? formatFullDate(lastSession.logged_at) : 'sin registros'}
          </p>
        </div>

        {/* Total sesiones */}
        <div className="flex flex-col gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3.5 py-3">
          <div className="flex items-center gap-1.5">
            <Dumbbell className="size-3.5 shrink-0 text-[#667069]" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667069]">Sesiones</span>
          </div>
          <p className="text-[22px] font-black leading-none text-[#0C0E0C]">
            {data.totalSessions}
          </p>
          <p className="text-[10px] text-[#8A928C]">totales registradas</p>
        </div>

        {/* RPE promedio */}
        <div className="flex flex-col gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3.5 py-3">
          <div className="flex items-center gap-1.5">
            <Zap className="size-3.5 shrink-0 text-[#667069]" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667069]">RPE prom.</span>
          </div>
          <p
            className="text-[22px] font-black leading-none"
            style={{ color: avgRpe ? rpeColor(parseFloat(avgRpe)) : '#8A928C' }}
          >
            {avgRpe ?? '—'}
          </p>
          <p className="text-[10px] text-[#8A928C]">últ. 10 sesiones</p>
        </div>

        {/* Carga semanal (UA = tiempo × RPE, método sRPE) — superadmin-only por ahora */}
        {is_superadmin && (
        <div className="col-span-2 flex flex-col gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3.5 py-3 sm:col-span-1">
          <div className="flex items-center gap-1.5">
            <Zap className="size-3.5 shrink-0 text-[#667069]" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#667069]">Carga semanal</span>
          </div>
          <p className="text-[22px] font-black leading-none text-[#0C0E0C]">
            {weeklySessionsWithUA > 0 ? weeklyUA.toLocaleString('es-AR') : '—'}
          </p>
          <p className="text-[10px] text-[#8A928C]">
            {weeklySessionsWithUA > 0 ? 'UA · últ. 7 días' : 'sin tiempo+RPE esta semana'}
          </p>
        </div>
        )}
      </div>

      {/* Tendencia de esfuerzo + Rutina actual — vista rápida a dos columnas */}
      <div className="grid gap-4 lg:grid-cols-2">

      {/* Tendencia de esfuerzo (RPE) — filtro semanal/mensual */}
      {sessions.some((s) => s.rpe != null) ? (
        <RpeTrendChart
          sessions={sessions
            .filter((s) => s.rpe != null)
            .map((s) => ({ id: s.id, rpe: s.rpe!, logged_at: s.logged_at }))}
          title="Tendencia de esfuerzo"
          showFilter
        />
      ) : (
        <div className="flex flex-col items-center justify-center rounded-lg border border-[#E7EAE6] bg-white p-5 text-center">
          <Zap className="size-8 text-[#8A928C]" strokeWidth={1.5} />
          <p className="mt-2 text-[13px] font-semibold text-[#0C0E0C]">Sin RPE cargado</p>
          <p className="mt-1 text-[12px] text-[#667069]">
            Cuando el atleta registre el esfuerzo de sus sesiones, la tendencia aparece acá.
          </p>
        </div>
      )}

      {/* Rutina actual */}
      <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
        <p className="mb-4 text-[13px] font-bold text-[#0C0E0C]">Rutina actual</p>

        {assignment ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-xl border border-[#e8f5ee] bg-[#f5fbf7] px-4 py-3">
              <p className="text-[15px] font-bold text-[#1a3829]">{assignment.routine_name}</p>
              <p className="mt-0.5 text-[12px] text-[#2a6b4a]">
                {assignment.starts_on && assignment.starts_on > todayDateKey()
                  ? `Programada para ${formatFullDate(assignment.starts_on)}`
                  : formatAssignedAgo(assignment.assigned_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/blox/admin/rutinas/${assignment.routine_id}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E7EAE6] bg-white py-2.5 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                Ver detalle →
              </Link>
              <button
                type="button"
                onClick={() => void programNextRoutine()}
                disabled={renewing}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#d7efdf] bg-[#f0faf4] px-3.5 py-2.5 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a] hover:bg-[#e0f5eb] disabled:cursor-wait disabled:opacity-60"
                title="Crear próxima rutina sin cambiar la actual"
              >
                <Calendar className="size-3.5" />
                {renewing ? 'Creando...' : 'Próxima'}
              </button>
              <button
                type="button"
                onClick={openChangeRoutine}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E7EAE6] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#667069] transition-colors hover:border-[#2a6b4a] hover:bg-[#f0f9f4] hover:text-[#2a6b4a]"
                title="Cambiar rutina"
              >
                <ArrowLeftRight className="size-3.5" />
                Cambiar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <BookOpen className="mx-auto size-8 text-[#8A928C]" strokeWidth={1.5} />
            <p className="mt-3 text-[14px] font-semibold text-[#0C0E0C]">Sin rutina asignada</p>
            <p className="mt-1 text-[12px] text-[#667069]">
              Elegí una rutina existente para este alumno.
            </p>
            <button
              type="button"
              onClick={openChangeRoutine}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              Asignar rutina →
            </button>
          </div>
        )}
      </div>

      </div>

          {/* Evolución de la carga (sRPE) — superadmin-only por ahora */}
          {is_superadmin && <TrainingLoadPanel sessions={sessions} />}

          {/* Heatmap 12 semanas */}
          <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[13px] font-bold text-[#0C0E0C]">Actividad — últimas 12 semanas</p>
              <div className="flex items-center gap-3 text-[11px] text-[#667069]">
                <span className="flex items-center gap-1"><span className="block size-2.5 rounded-sm bg-[var(--admin-btn)]" />Entrenó</span>
                <span className="flex items-center gap-1"><span className="block size-2.5 rounded-sm bg-[#eeecea]" />Sin registro</span>
              </div>
            </div>

            {/* Labels días */}
            <div className="flex gap-1.5">
              {DOW_LABELS.map((label) => (
                <div key={label} className="w-[18px] text-center text-[10px] font-semibold text-[#8A928C]">
                  {label}
                </div>
              ))}
            </div>

            {/* Grid de semanas: cada columna = 1 semana */}
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-1">
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1.5">
                  {week.map((day, di) => (
                    <div
                      key={`${wi}-${di}`}
                      title={day ?? undefined}
                      className="size-[18px] rounded-[3px]"
                      style={{ background: heatColor(day) }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Historial de sesiones */}
          <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
            <p className="mb-4 text-[13px] font-bold text-[#0C0E0C]">
              Historial de sesiones
              {sessions.length > 0 && (
                <span className="ml-2 text-[12px] font-normal text-[#667069]">
                  ({sessions.length} cargadas)
                </span>
              )}
            </p>

            {sessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="size-8 text-[#8A928C]" strokeWidth={1.5} />
                <p className="mt-2 text-[13px] text-[#667069]">Sin sesiones registradas todavía</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {sessions.slice(0, 12).map((s) => {
                  const ua = sessionUA(s)
                  return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#f3f4f6] px-4 py-3 transition-colors hover:border-[#e5e5e0]"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0C0E0C]">
                        {formatRelative(s.logged_at)}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <p className="text-[11px] text-[#667069]">{formatFullDate(s.logged_at)}</p>
                        {s.duration_minutes != null && s.duration_minutes > 0 && (
                          <span className="flex items-center gap-1 text-[11px] text-[#667069]">
                            <Clock className="size-3" strokeWidth={1.75} />
                            {formatDuration(s.duration_minutes)}
                          </span>
                        )}
                        {is_superadmin && ua != null && (
                          <span
                            className="rounded-full bg-[#FAFBF8] px-2 py-0.5 text-[11px] font-semibold text-[#667069]"
                            title="Carga de la sesión: tiempo × RPE (método sRPE)"
                          >
                            {formatUA(ua)}
                          </span>
                        )}
                      </div>
                      {s.comments && (
                        <p className="mt-0.5 truncate text-[12px] text-[#667069]">
                          &ldquo;{s.comments}&rdquo;
                        </p>
                      )}
                    </div>
                    {s.rpe != null && (
                      <div
                        className="shrink-0 rounded-xl px-3 py-1.5 text-center"
                        style={{ background: rpeBg(s.rpe) }}
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: rpeColor(s.rpe) }}>
                          RPE
                        </p>
                        <p className="text-[17px] font-black leading-tight" style={{ color: rpeColor(s.rpe) }}>
                          {s.rpe}
                        </p>
                      </div>
                    )}
                  </div>
                  )
                })}
              </div>
            )}
          </div>

      </div>
      )}

      {/* ── Tab: Datos del atleta ─────────────────────────────────────────────── */}
      {tab === 'datos' && (
      <div className="flex flex-col gap-4">

          {/* Info del cliente */}
          <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13px] font-bold text-[#0C0E0C]">Datos del atleta</p>
              {features.editarCliente && (
                <button
                  type="button"
                  onClick={() => {
                    setEditDays(data.client.training_days_per_week ?? 3)
                    setClientEditing(true)
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                >
                  <Pencil className="size-3.5" /> Editar
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {[
                { label: 'Nombre', value: client.name, readOnly: true },
                { label: 'Email', value: client.email || '—', readOnly: true },
                { label: 'WhatsApp', value: client.whatsapp || '—', readOnly: true },
                { label: 'Días/semana', value: `${trainingDaysPerWeek} días`, readOnly: false },
                { label: 'Atleta desde', value: formatFullDate(client.created_at), readOnly: true },
              ].map(({ label, value, readOnly }) => (
                <div key={label} className="flex items-baseline justify-between gap-2 border-b border-[#F3F5F2] py-1.5 last:border-0">
                  <span className="flex shrink-0 items-center gap-1.5 text-[12px] text-[#667069]">
                    {label}
                    {readOnly && <Lock className="size-3 shrink-0 text-[#8A928C]" />}
                  </span>
                  <span className="truncate text-right text-[13px] font-semibold text-[#0C0E0C]">{value}</span>
                </div>
              ))}
            </div>

            <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-[#FAFBF8] px-3 py-2.5 text-[11px] leading-snug text-[#667069]">
              <Lock className="mt-px size-3.5 shrink-0" />
              Los datos personales son <span className="font-semibold">solo vista</span>. Únicamente el atleta puede editarlos desde su app.
            </p>
          </div>

          {/* Notas del coach */}
          <div className="rounded-lg border border-[#E7EAE6] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13px] font-bold text-[#0C0E0C]">Notas del coach</p>
              {!notesEditing ? (
                <button
                  type="button"
                  onClick={() => setNotesEditing(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                >
                  <Pencil className="size-3.5" /> Editar
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setNotes(data.client.notes ?? ''); setNotesEditing(false) }}
                    className="flex size-7 items-center justify-center rounded-lg border border-[#E7EAE6] text-[#667069] transition-colors hover:bg-[#FAFBF8]"
                  >
                    <XIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={saveNotes}
                    disabled={notesSaving}
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-60"
                  >
                    {notesSaving ? (
                      <div className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <><Check className="size-3.5" /> Guardar</>
                    )}
                  </button>
                </div>
              )}
            </div>

            {notesEditing ? (
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Objetivos, preferencias, contexto, anécdotas relevantes…"
                rows={5}
                maxLength={800}
                className="w-full resize-none rounded-xl border border-[#E7EAE6] px-3 py-2.5 text-[13px] text-[#0C0E0C] placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:outline-none"
                autoFocus
              />
            ) : notes ? (
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#667069]">{notes}</p>
            ) : (
              <p className="text-[13px] italic text-[#8A928C]">
                Sin notas. Escribí objetivos, preferencias, contexto…
              </p>
            )}
          </div>

          {/* ── Zona de peligro ─────────────────────────────────────────────── */}
          <div className="rounded-lg border border-[#fee2e2] bg-[#fff8f8] p-5">
            <p className="mb-1 text-[13px] font-bold text-[#dc2626]">Zona de peligro</p>
            <p className="mb-4 text-[12px] text-[#667069]">
              Al eliminar al atleta dejás de verlo en tu panel. Sus datos quedan guardados y pueden reactivarse.
            </p>
            <button
              type="button"
              onClick={() => setShowArchiveConfirm(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#fecaca] bg-white px-4 py-2 text-[13px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fee2e2]"
            >
              <Archive className="size-4" />
              Eliminar atleta
            </button>
          </div>

      </div>
      )}

      {/* Modal editar datos del atleta */}
      {clientEditing && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={(e) => { if (e.target === e.currentTarget && !clientSaving) setClientEditing(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-client-title"
            className="max-h-[92dvh] w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
            style={font}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#F3F5F2] px-5 py-4 sm:px-6">
              <div>
                <h3 id="edit-client-title" className="text-[18px] font-black text-[#0C0E0C]">
                  Editar datos del atleta
                </h3>
                <p className="mt-1 text-[13px] text-[#667069]">
                  Los datos personales los administra el atleta desde su app.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClientEditing(false)}
                disabled={clientSaving}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#FAFBF8] disabled:opacity-50"
                aria-label="Cerrar"
              >
                <XIcon className="size-4" />
              </button>
            </div>

            <div className="max-h-[calc(92dvh-160px)] overflow-y-auto px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-4">

                {/* Datos personales — solo vista */}
                <div className="rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Lock className="size-3.5 shrink-0 text-[#667069]" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#667069]">
                      Datos personales
                    </span>
                    <span className="rounded-full bg-[#E7EAE6] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#667069]">
                      Solo vista
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {[
                      { label: 'Nombre', value: client.name },
                      { label: 'Email', value: client.email || '—' },
                      { label: 'WhatsApp', value: client.whatsapp || '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-baseline justify-between gap-2">
                        <span className="shrink-0 text-[12px] text-[#667069]">{label}</span>
                        <span className="truncate text-right text-[13px] font-semibold text-[#0C0E0C]">{value}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] leading-snug text-[#8A928C]">
                    Solo el atleta puede modificar esta información desde su aplicación.
                  </p>
                </div>

                {/* Editable */}
                <div>
                  <label className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-[#374151]">
                    Días de entrenamiento por semana
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setEditDays(d)}
                        className={`h-11 w-11 rounded-xl text-[14px] font-bold transition-colors ${
                          editDays === d
                            ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                            : 'border border-[#E7EAE6] bg-white text-[#374151] hover:border-[#2a6b4a] hover:text-[#2a6b4a]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] text-[#8A928C]">
                    Se usa para calcular la adherencia del atleta.
                  </p>
                </div>

              </div>
            </div>

            <div className="flex gap-3 border-t border-[#F3F5F2] px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setClientEditing(false)}
                disabled={clientSaving}
                className="flex-1 rounded-xl border border-[#E7EAE6] py-2.5 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveClientData}
                disabled={clientSaving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-60"
              >
                {clientSaving ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <><Check className="size-4" /> Guardar</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmación de archivado */}
      {showArchiveConfirm && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.45)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowArchiveConfirm(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl"
            style={font}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#fee2e2]">
              <AlertTriangle className="size-6 text-[#dc2626]" />
            </div>
            <h3 className="text-[17px] font-bold text-[#0C0E0C]">¿Eliminar a {client.name}?</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[#667069]">
              Dejará de aparecer en tu panel. Sus rutinas, sesiones y mensajes quedan guardados y se puede reactivar en el futuro.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                disabled={archiving}
                className="flex-1 rounded-xl border border-[#E7EAE6] py-2.5 text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={archiveClient}
                disabled={archiving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#dc2626] py-2.5 text-[14px] font-bold text-white transition-colors hover:bg-[#b91c1c] disabled:opacity-50"
              >
                {archiving ? (
                  <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cambiar / asignar rutina */}
      {changeOpen && (
        <AssignRoutineModal
          client={{ id: clientId, name: client.name }}
          routines={routines}
          loading={routinesLoading}
          selectedId={selectedRoutineId}
          onSelect={(id) => {
            setSelectedRoutineId(id)
            const r = routines?.find((x) => x.id === id)
            if (r) setDurationWeeks(r.duration_weeks ?? 4)
          }}
          durationWeeks={durationWeeks}
          onDurationChange={setDurationWeeks}
          startDate={startDate}
          onStartDateChange={setStartDate}
          onConfirm={confirmChangeRoutine}
          onClose={closeChangeRoutine}
          assigning={assigning}
          title={assignment ? 'Cambiar rutina' : 'Asignar rutina'}
          subtitleOverride={
            assignment ? (
              <>Reemplazará "<span className="font-medium text-[#0C0E0C]">{assignment.routine_name}</span>" como rutina activa.</>
            ) : undefined
          }
        />
      )}
    </div>
  )
}
