'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, BookOpen, Copy, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'

// ── Tipos ────────────────────────────────────────────────────────────────────

type RoutineAssignment = {
  routine_id: string
  assigned_at: string
  routine_name: string
}

type ProfileData = {
  client: ClientRow
  sessions: SessionLogRow[]
  assignment: RoutineAssignment | null
}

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

function formatAssignedAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (diff === 0) return 'Asignada hoy'
  if (diff === 1) return 'Asignada ayer'
  if (diff < 7) return `Asignada hace ${diff} días`
  const weeks = Math.floor(diff / 7)
  return `Asignada hace ${weeks} semana${weeks > 1 ? 's' : ''}`
}

/** Genera los últimos N días como strings YYYY-MM-DD */
function lastNDays(n: number): string[] {
  const days: string[] = []
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    days.push(d.toISOString().slice(0, 10))
  }
  return days
}

// ── Componente principal ─────────────────────────────────────────────────────

export function ClientePerfilClient({ clientId }: { clientId: string }) {
  const { supabase, trainerId } = useCoach()
  const router = useRouter()
  const [data, setData] = React.useState<ProfileData | null>(null)
  const [loading, setLoading] = React.useState(true)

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

      // Sesiones (últimas 60)
      const { data: sessions } = await supabase
        .from('session_logs')
        .select('*')
        .eq('client_id', clientId)
        .order('logged_at', { ascending: false })
        .limit(60)

      // Asignación activa: buscar en routine_assignments primero
      const { data: assignments } = await supabase
        .from('routine_assignments')
        .select('routine_id, assigned_at')
        .eq('client_id', clientId)
        .is('unassigned_at', null)
        .order('assigned_at', { ascending: false })
        .limit(1)

      let assignment: RoutineAssignment | null = null

      if (assignments && assignments.length > 0) {
        const row = assignments[0] as { routine_id: string; assigned_at: string }
        const { data: routine } = await supabase
          .from('routines')
          .select('name')
          .eq('id', row.routine_id)
          .maybeSingle()

        if (routine) {
          assignment = {
            routine_id: row.routine_id,
            assigned_at: row.assigned_at,
            routine_name: (routine as { name: string }).name,
          }
        }
      }

      // Fallback: si routine_assignments está vacío pero current_routine_name está seteado
      // (puede pasar cuando la asignación se hizo por el camino viejo sin insertar en la tabla)
      if (!assignment && (client as ClientRow).current_routine_name) {
        // Buscar la rutina activa del coach que coincida con ese nombre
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
          routine_name: (client as ClientRow).current_routine_name ?? '',
        }
      }

      if (!cancelled) {
        setData({
          client: client as ClientRow,
          sessions: (sessions ?? []) as SessionLogRow[],
          assignment,
        })
        setLoading(false)
      }
    }

    void load()
    return () => { cancelled = true }
  }, [clientId, trainerId, supabase])

  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center" style={font}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3" style={font}>
        <p className="text-[15px] font-semibold text-[#302f2b]">Cliente no encontrado</p>
        <Link href="/blox/admin/clientes" className="text-[13px] text-[#2a6b4a] hover:underline">
          ← Volver a clientes
        </Link>
      </div>
    )
  }

  const { client, sessions, assignment } = data

  // ── Stats ──────────────────────────────────────────────────────────────────

  const last28 = lastNDays(28)
  const sessionDays = new Set(
    sessions.map((s) => new Date(s.logged_at).toISOString().slice(0, 10))
  )

  const sessionsInLast28 = last28.filter((d) => sessionDays.has(d)).length
  const trainingDaysPerWeek = client.training_days_per_week ?? 3
  const expectedIn28 = trainingDaysPerWeek * 4
  const adherencia = expectedIn28 > 0
    ? Math.min(100, Math.round((sessionsInLast28 / expectedIn28) * 100))
    : null

  const lastSession = sessions[0] ?? null

  // ── Heatmap ────────────────────────────────────────────────────────────────

  // Agrupar días en semanas (4 semanas × 7 días)
  const weeks: string[][] = []
  for (let w = 0; w < 4; w++) {
    weeks.push(last28.slice(w * 7, w * 7 + 7))
  }

  function dayColor(day: string): string {
    if (sessionDays.has(day)) return '#2a6b4a' // completó
    const d = new Date(day)
    const dow = d.getDay() // 0=Dom,6=Sáb
    if (dow === 0 || dow === 6) return '#eeecea' // fin de semana = descanso
    return '#eeecea' // sin datos = neutro
  }

  const clientLink = client.client_token
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://www.getblox.io'}/c/${client.client_token}`
    : null

  return (
    <div className="p-6" style={font}>
      {/* Breadcrumb */}
      <div className="mb-5 flex items-center gap-2 text-[14px]">
        <button
          type="button"
          onClick={() => router.back()}
          className="flex items-center gap-1 text-[#8f8e8b] transition-colors hover:text-[#302f2b]"
        >
          <ArrowLeft className="size-4" />
        </button>
        <Link href="/blox/admin/clientes" className="text-[#8f8e8b] hover:text-[#302f2b]">
          Mis clientes
        </Link>
        <span className="text-[#c1c0bb]">/</span>
        <span className="font-medium text-[#302f2b]">{client.name}</span>
      </div>

      {/* Card principal del cliente */}
      <div className="mb-4 flex items-center gap-4 rounded-xl border border-[#edece7] bg-white px-5 py-4">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-[#2a6b4a]"
          style={{ background: '#f0f9f4' }}
        >
          {initials(client.name)}
        </span>
        <div className="min-w-0">
          <p className="text-[20px] font-bold text-[#302f2b]">{client.name}</p>
          <p className="text-[12px] text-[#8f8e8b]">
            {client.email || '—'}
            {client.whatsapp ? ` · ${client.whatsapp}` : ''}
          </p>
        </div>
        {client.client_token && (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (clientLink) {
                  void navigator.clipboard.writeText(clientLink)
                  toast.success('Link copiado')
                }
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-[12px] font-medium text-[#374151] transition-colors hover:bg-[#f3f4f6]"
            >
              <Copy className="size-3.5" />
              Copiar link
            </button>
          </div>
        )}
      </div>

      {/* Stats row */}
      <div className="mb-4 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#edece7] bg-white px-5 py-4">
          <p className="text-[12px] text-[#8f8e8b]">Adherencia</p>
          <p className="mt-1 text-[18px] font-semibold text-[#2a6b4a]">
            {adherencia !== null ? `${adherencia}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-[#edece7] bg-white px-5 py-4">
          <p className="text-[12px] text-[#8f8e8b]">Última sesión</p>
          <p className="mt-1 text-[18px] font-semibold text-[#2a6b4a]">
            {lastSession ? formatRelative(lastSession.logged_at) : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-[#edece7] bg-white px-5 py-4">
          <p className="text-[12px] text-[#8f8e8b]">Pago</p>
          <p className="mt-1 text-[18px] font-semibold text-[#8f8e8b]">—</p>
        </div>
      </div>

      {/* Panels row */}
      <div className="grid gap-4 md:grid-cols-[1fr_1.4fr]">

        {/* Panel adherencia */}
        <div className="rounded-xl border border-[#edece7] bg-white p-5">
          <p className="mb-4 text-[12px] text-[#8f8e8b]">Adherencia — últimas 4 semanas</p>
          <div className="space-y-1.5">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex gap-1.5">
                {week.map((day) => (
                  <div
                    key={day}
                    title={day}
                    className="size-[18px] rounded-[3px]"
                    style={{ background: dayColor(day) }}
                  />
                ))}
              </div>
            ))}
          </div>
          {/* Leyenda */}
          <div className="mt-4 flex gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-[#8f8e8b]">
              <span className="block size-2.5 rounded-sm bg-[#2a6b4a]" />
              Completó
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-[#8f8e8b]">
              <span className="block size-2.5 rounded-sm bg-[#eeecea]" />
              Sin registro
            </span>
          </div>
        </div>

        {/* Panel rutina actual */}
        <div className="rounded-xl border border-[#edece7] bg-white p-5">
          <p className="mb-4 text-[12px] text-[#8f8e8b]">Rutina actual</p>

          {assignment ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-semibold text-[#111827]">
                    {assignment.routine_name}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#8f8e8b]">
                    {formatAssignedAgo(assignment.assigned_at)}
                  </p>
                </div>
                <Link
                  href={`/blox/admin/rutinas/${assignment.routine_id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f0f9f4] px-3 py-1.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#dcfce7]"
                >
                  Ver detalle →
                </Link>
              </div>

              {/* Link del cliente */}
              {clientLink && (
                <div className="flex items-stretch overflow-hidden rounded-lg border border-[#e5e7eb] bg-[#f9fafb] text-[12px]">
                  <span className="flex-1 truncate px-3 py-2 font-mono text-[#6b7280]">
                    {clientLink}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(clientLink)
                      toast.success('Link copiado')
                    }}
                    className="flex shrink-0 items-center gap-1.5 border-l border-[#e5e7eb] bg-[#eeecea] px-4 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#e5e5e0]"
                  >
                    <Copy className="size-3" />
                    Copiar
                  </button>
                </div>
              )}

              {/* Ver rutina en la app del alumno */}
              {client.client_token && (
                <Link
                  href={`/c/${client.client_token}/rutina`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#2a6b4a] hover:underline"
                >
                  <ExternalLink className="size-3.5" />
                  Ver como lo ve el alumno
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BookOpen className="mx-auto size-8 text-[#c1c0bb]" strokeWidth={1.5} />
              <p className="mt-3 text-[14px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
              <p className="mt-1 text-[12px] text-[#8f8e8b]">
                Asignale una rutina desde el listado de clientes.
              </p>
              <Link
                href="/blox/admin/clientes"
                className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2a6b4a] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
              >
                Ir a clientes
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Historial de sesiones */}
      {sessions.length > 0 && (
        <div className="mt-4 rounded-xl border border-[#edece7] bg-white p-5">
          <p className="mb-4 text-[12px] text-[#8f8e8b]">Últimas sesiones</p>
          <div className="space-y-2">
            {sessions.slice(0, 5).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-[#f3f4f6] px-4 py-2.5 text-[13px]"
              >
                <span className="text-[#302f2b]">{formatRelative(s.logged_at)}</span>
                <div className="flex items-center gap-3 text-[#8f8e8b]">
                  {s.rpe != null && (
                    <span className="font-semibold" style={{
                      color: s.rpe <= 5 ? '#2a6b4a' : s.rpe <= 7 ? '#d4a024' : '#e04a6b'
                    }}>
                      RPE {s.rpe}/10
                    </span>
                  )}
                  {s.comments && (
                    <span className="max-w-[200px] truncate text-[12px]">{s.comments}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
