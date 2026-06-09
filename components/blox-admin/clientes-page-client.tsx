'use client'

import * as React from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { AlertTriangle, BookOpen, MoreVertical, Pencil, Plus, Share2, X } from 'lucide-react'
import { NewClientDrawer } from '@/components/blox-admin/new-client-drawer'
import { listClientsByTrainer, type ClientRow as SupabaseClientRow } from '@/lib/supabase/clientsRepo'
import { listLastSessionPerClient, type ClientLastSession } from '@/lib/supabase/sessionLogsRepo'
import { listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import type { BloxClient } from '@/lib/blox-admin/types'

// URL base siempre apunta a getblox.io (no al subdominio coach)
const CLIENT_APP_ORIGIN =
  typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? window.location.origin
    : 'https://getblox.io'

// ── Tipos internos ───────────────────────────────────────────────────────────

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'loaded'; clients: BloxClient[] }
  | { kind: 'error'; msg: string }

// ── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  const a = p[0]?.[0] ?? ''
  const b = p.length > 1 ? p[p.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

function rowToBloxClient(r: SupabaseClientRow): BloxClient {
  return {
    id: r.id,
    name: r.name,
    email: r.email ?? '',
    trainingDaysPerWeek: r.training_days_per_week ?? null,
    whatsapp: r.whatsapp ?? '',
    notes: r.notes ?? '',
    avatarUrl: r.avatar_url ?? undefined,
    currentRoutineName: r.current_routine_name,
    clientToken: r.client_token ?? null,
  }
}

// ── Componente principal ─────────────────────────────────────────────────────

function formatRelativeDate(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays < 7) return `Hace ${diffDays} días`
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem.`
  return `Hace ${Math.floor(diffDays / 30)} mes${Math.floor(diffDays / 30) > 1 ? 'es' : ''}`
}

function rpeColor(rpe: number): string {
  if (rpe <= 4) return '#2a6b4a'
  if (rpe <= 7) return '#d4a024'
  return '#e04a6b'
}

// ── Helpers de riesgo ────────────────────────────────────────────────────────

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24))
}

type RiskLevel = 'activo' | 'riesgo' | 'inactivo' | 'sin_datos'

function riskLevel(s: ClientLastSession | undefined): RiskLevel {
  if (!s) return 'sin_datos'
  const d = daysSince(s.last_logged_at)
  if (d < 6) return 'activo'
  if (d < 14) return 'riesgo'
  return 'inactivo'
}

const RISK_BADGE: Record<RiskLevel, { label: string; bg: string; color: string; dot: string }> = {
  activo:    { label: 'Activo',    bg: '#f0fdf4', color: '#15803d', dot: '#22c55e' },
  riesgo:    { label: 'En riesgo', bg: '#fffbeb', color: '#92400e', dot: '#f59e0b' },
  inactivo:  { label: 'Inactivo',  bg: '#fff1f2', color: '#9f1239', dot: '#f43f5e' },
  sin_datos: { label: 'Sin datos', bg: '#f9fafb', color: '#6b7280', dot: '#d1d5db' },
}

// ── Tipo de asignación activa ─────────────────────────────────────────────────

type AssignmentInfo = { assigned_at: string; end_date: string | null; duration_weeks: number | null }

// ── Estado del CTA de rutina por cliente ─────────────────────────────────────

type ClientCTAState =
  | { kind: 'assign' }
  | { kind: 'view'; url: string }
  | { kind: 'expiring'; daysLeft: number; url: string | null }
  | { kind: 'expired'; url: string | null }

function getClientCTAState(
  client: BloxClient,
  assignment: AssignmentInfo | undefined,
  clientAppOrigin: string,
): ClientCTAState {
  if (!client.currentRoutineName) return { kind: 'assign' }

  const viewUrl = client.clientToken
    ? `${clientAppOrigin}/c/${client.clientToken}/rutina`
    : null

  if (assignment?.end_date) {
    const daysLeft = Math.ceil(
      (new Date(assignment.end_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000),
    )
    if (daysLeft <= 0) return { kind: 'expired', url: viewUrl }
    if (daysLeft <= 3) return { kind: 'expiring', daysLeft, url: viewUrl }
  }

  if (viewUrl) return { kind: 'view', url: viewUrl }
  return { kind: 'view', url: '' }
}

// ── Avatar: color único por cliente (hash simple) ────────────────────────────

const AVATAR_COLORS = [
  { bg: '#f0fdf4', color: '#166534' },
  { bg: '#eff6ff', color: '#1d4ed8' },
  { bg: '#fdf4ff', color: '#7e22ce' },
  { bg: '#fff7ed', color: '#9a3412' },
  { bg: '#f0fdfa', color: '#0f766e' },
  { bg: '#fef2f2', color: '#991b1b' },
  { bg: '#f8fafc', color: '#334155' },
  { bg: '#fff1f2', color: '#be123c' },
]

function avatarColor(id: string) {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!
}

// ── Card de cliente para mobile ───────────────────────────────────────────────

function ClientCard({
  client,
  session,
  ctaState,
  onOpenMenu,
  onAssign,
}: {
  client: BloxClient
  session: ClientLastSession | undefined
  ctaState: ClientCTAState
  onOpenMenu: (e: React.MouseEvent<HTMLButtonElement>, id: string) => void
  onAssign: (client: BloxClient) => void
}) {
  const risk = riskLevel(session)
  const badge = RISK_BADGE[risk]
  const ac = avatarColor(client.id)
  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  return (
    <div className="rounded-2xl border border-[#e5e7eb] bg-white p-4" style={font}>
      {/* Badge estado + menú */}
      <div className="mb-3 flex items-center justify-between">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
          style={{ background: badge.bg, color: badge.color }}
        >
          <span className="size-1.5 rounded-full" style={{ background: badge.dot }} />
          {badge.label}
        </span>
        <button
          type="button"
          onClick={(e) => onOpenMenu(e, client.id)}
          className="flex size-8 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
          aria-label="Más acciones"
        >
          <MoreVertical className="size-4" />
        </button>
      </div>

      {/* Identidad */}
      <div className="mb-3 flex items-center gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
          style={{ background: ac.bg, color: ac.color }}
        >
          {initials(client.name)}
        </span>
        <div className="min-w-0">
          <Link
            href={`/blox/admin/clientes/${client.id}`}
            className="block truncate text-[15px] font-semibold text-[#111827] hover:text-[#2a6b4a]"
          >
            {client.name}
          </Link>
          <p className="truncate text-[13px] text-[#9ca3af]">
            {client.email || (client.whatsapp ? `📱 ${client.whatsapp}` : '—')}
          </p>
        </div>
      </div>

      {/* Rutina + última sesión */}
      <div className="mb-4 flex flex-col gap-1 text-[13px]">
        <p className="text-[#374151]">
          {client.currentRoutineName ? (
            <span>
              📋 <span className="font-medium">{client.currentRoutineName}</span>
            </span>
          ) : (
            <span className="text-[#9ca3af]">Sin rutina asignada</span>
          )}
        </p>
        {session ? (
          <p className="text-[#6b7280]">
            Última sesión:{' '}
            <span className="font-medium text-[#374151]">
              {formatRelativeDate(session.last_logged_at)}
            </span>
            {session.last_rpe !== null && (
              <>
                {' · '}
                <span className="font-semibold" style={{ color: rpeColor(session.last_rpe) }}>
                  RPE {session.last_rpe}
                </span>
              </>
            )}
            {session.total_sessions > 0 && ` · ${session.total_sessions} ses.`}
          </p>
        ) : (
          <p className="text-[#9ca3af]">Sin sesiones registradas</p>
        )}
      </div>

      {/* CTAs */}
      <div className="flex items-center gap-2">
        {ctaState.kind === 'assign' && (
          <button
            type="button"
            onClick={() => onAssign(client)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2a6b4a] py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            <BookOpen className="size-3.5" strokeWidth={2} />
            Asignar rutina
          </button>
        )}

        {ctaState.kind === 'view' && (
          <>
            {ctaState.url ? (
              <a
                href={ctaState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#2a6b4a] py-2 text-[13px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
              >
                <BookOpen className="size-3.5" strokeWidth={2} />
                Ver rutina asignada
              </a>
            ) : (
              <span className="flex-1 py-2 text-center text-[13px] text-[#9ca3af]">
                Sin link de acceso
              </span>
            )}
          </>
        )}

        {ctaState.kind === 'expiring' && (
          <>
            <button
              type="button"
              onClick={() => onAssign(client)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#d97706] py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#b45309]"
            >
              ⚠ Vence en {ctaState.daysLeft}d · Renovar
            </button>
            {ctaState.url && (
              <a
                href={ctaState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#e5e7eb] text-[#9ca3af] transition-colors hover:bg-[#f9fafb]"
                title="Ver rutina actual"
              >
                <BookOpen className="size-4" strokeWidth={2} />
              </a>
            )}
          </>
        )}

        {ctaState.kind === 'expired' && (
          <>
            <button
              type="button"
              onClick={() => onAssign(client)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#dc2626] py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#b91c1c]"
            >
              Rutina vencida · Asignar nueva
            </button>
            {ctaState.url && (
              <a
                href={ctaState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#e5e7eb] text-[#9ca3af] transition-colors hover:bg-[#f9fafb]"
                title="Ver rutina vencida"
              >
                <BookOpen className="size-4" strokeWidth={2} />
              </a>
            )}
          </>
        )}

        {/* WhatsApp rápido */}
        {client.whatsapp && client.currentRoutineName && client.clientToken && (
          <a
            href={`https://wa.me/${client.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola ${client.name.split(' ')[0]}, acá podés ver tu rutina: ${CLIENT_APP_ORIGIN}/c/${client.clientToken}/rutina`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#e5e7eb] text-[#22c55e] transition-colors hover:bg-[#f0fdf4]"
            title="Compartir por WhatsApp"
          >
            <Share2 className="size-4" />
          </a>
        )}
      </div>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export function ClientesPageClient({ hideHeading = false }: { hideHeading?: boolean }) {
  const { trainerId, supabase, name: coachName } = useCoach()
  const router = useRouter()
  const [uiState, setUiState] = React.useState<UiState>({ kind: 'loading' })
  const [sessionMap, setSessionMap] = React.useState<Map<string, ClientLastSession>>(new Map())
  const [modalOpen, setModalOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const [activeFilter, setActiveFilter] = React.useState<'todos' | 'riesgo' | 'sin_rutina'>('todos')
  const [openMenuId, setOpenMenuId] = React.useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = React.useState<{ top: number; right: number } | null>(null)

  // Cerrar menú al hacer scroll
  React.useEffect(() => {
    if (!openMenuId) return
    const close = () => { setOpenMenuId(null); setMenuAnchor(null) }
    window.addEventListener('scroll', close, true)
    return () => window.removeEventListener('scroll', close, true)
  }, [openMenuId])

  function openMenu(e: React.MouseEvent<HTMLButtonElement>, id: string) {
    e.stopPropagation()
    if (openMenuId === id) { setOpenMenuId(null); setMenuAnchor(null); return }
    const rect = e.currentTarget.getBoundingClientRect()
    // Posición: aparece debajo-derecha del botón; en mobile se pega al lado derecho de la pantalla
    setMenuAnchor({ top: rect.bottom + 6, right: window.innerWidth - rect.right })
    setOpenMenuId(id)
  }

  function closeMenu() { setOpenMenuId(null); setMenuAnchor(null) }

  // ── Estado asignaciones activas (para columna "Asignada el") ─────────────
  const [assignmentMap, setAssignmentMap] = React.useState<Map<string, AssignmentInfo>>(new Map())

  // ── Estado "Asignar rutina" ──────────────────────────────────────────────
  const [assignClient, setAssignClient] = React.useState<BloxClient | null>(null)
  const [routines, setRoutines] = React.useState<RoutineRow[] | null>(null)
  const [routinesLoading, setRoutinesLoading] = React.useState(false)
  const [selectedRoutineId, setSelectedRoutineId] = React.useState<string>('')
  const [durationWeeks, setDurationWeeks] = React.useState<number>(4)
  const [assigning, setAssigning] = React.useState(false)

  // Carga inicial + suscripción Realtime
  React.useEffect(() => {
    let cancelled = false

    // Carga inicial
    listClientsByTrainer(supabase, trainerId)
      .then(async (rows) => {
        if (cancelled) return
        if (rows.length === 0) {
          setUiState({ kind: 'empty' })
          return
        }
        const clients = rows.map(rowToBloxClient)
        setUiState({ kind: 'loaded', clients })
        const clientIds = clients.map((c) => c.id)
        // Cargar sesiones y asignaciones en paralelo
        try {
          const [sessions, assignments] = await Promise.all([
            listLastSessionPerClient(supabase, clientIds),
            supabase
              .from('routine_assignments')
              .select('client_id, assigned_at, end_date, duration_weeks')
              .in('client_id', clientIds)
              .is('unassigned_at', null)
              .then(({ data }) => data ?? []),
          ])
          if (!cancelled) {
            setSessionMap(new Map(sessions.map((s) => [s.client_id, s])))
            setAssignmentMap(new Map(
              (assignments as Array<{ client_id: string; assigned_at: string; end_date: string | null; duration_weeks: number | null }>)
                .map((a) => [a.client_id, { assigned_at: a.assigned_at, end_date: a.end_date, duration_weeks: a.duration_weeks }]),
            ))
          }
        } catch {
          // No crítico — las tablas pueden no tener datos aún
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        toast.error('No se pudieron cargar los clientes.')
        setUiState({ kind: 'error', msg })
      })

    // Realtime: INSERT / UPDATE / DELETE en la tabla clients del entrenador
    // Nombre único por ejecución del efecto (nonce) para evitar que supabase.channel()
    // devuelva un canal ya suscrito cuando React Strict Mode re-ejecuta el efecto.
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const clientsChannel = supabase
      .channel(`clientes-realtime:${trainerId}:${nonce}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'clients',
          filter: `trainer_id=eq.${trainerId}`,
        },
        (payload) => {
          setUiState((prev) => {
            const prevClients = prev.kind === 'loaded' ? prev.clients : []

            if (payload.eventType === 'INSERT') {
              const newRow = payload.new as SupabaseClientRow
              const updated = [rowToBloxClient(newRow), ...prevClients.filter((c) => c.id !== newRow.id)]
              return { kind: 'loaded', clients: updated }
            }

            if (payload.eventType === 'UPDATE') {
              const updatedRow = payload.new as SupabaseClientRow
              const updated = prevClients.map((c) =>
                c.id === updatedRow.id ? rowToBloxClient(updatedRow) : c,
              )
              return { kind: 'loaded', clients: updated }
            }

            if (payload.eventType === 'DELETE') {
              const deletedId = (payload.old as { id?: string }).id
              if (!deletedId) return prev
              const updated = prevClients.filter((c) => c.id !== deletedId)
              return updated.length === 0 ? { kind: 'empty' } : { kind: 'loaded', clients: updated }
            }

            return prev
          })
        },
      )
      .subscribe()

    // Realtime: sesiones nuevas de cualquier cliente del coach
    // Actualiza el sessionMap en tiempo real sin recargar la página
    const sessionsChannel = supabase
      .channel(`session-logs-realtime:${trainerId}:${nonce}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'session_logs',
        },
        (payload) => {
          if (cancelled) return
          const row = payload.new as {
            client_id: string
            logged_at: string
            rpe: number | null
          }
          setSessionMap((prev) => {
            // Solo actualizar si este cliente pertenece al coach actual
            // (el mapa ya tiene solo clientes del trainer)
            const newMap = new Map(prev)
            const existing = newMap.get(row.client_id)
            if (existing) {
              // Ya existe → actualizar último entreno y sumar sesión
              newMap.set(row.client_id, {
                ...existing,
                last_logged_at: row.logged_at,
                last_rpe: row.rpe,
                total_sessions: existing.total_sessions + 1,
              })
            } else {
              // Primera sesión de este cliente
              newMap.set(row.client_id, {
                client_id: row.client_id,
                last_logged_at: row.logged_at,
                last_rpe: row.rpe,
                total_sessions: 1,
              })
            }
            return newMap
          })
        },
      )
      .subscribe()

    return () => {
      cancelled = true
      void supabase.removeChannel(clientsChannel)
      void supabase.removeChannel(sessionsChannel)
    }
  }, [trainerId, supabase])

  // Cuando se agrega un cliente desde el modal → actualizar estado local
  function onClientSaved(client: BloxClient) {
    setUiState((prev) => {
      const prevClients = prev.kind === 'loaded' ? prev.clients : []
      const updated = [client, ...prevClients.filter((c) => c.id !== client.id)]
      return { kind: 'loaded', clients: updated }
    })
  }

  // Abrir modal de asignación: lazy-load de rutinas
  function openAssignModal(client: BloxClient) {
    setAssignClient(client)
    setSelectedRoutineId('')
    setDurationWeeks(4)
    if (routines === null) {
      setRoutinesLoading(true)
      listRoutinesByTrainer(supabase, trainerId)
        .then((rows) => {
          setRoutines(rows)
          if (rows.length > 0) {
            setSelectedRoutineId(rows[0].id)
            setDurationWeeks(rows[0].duration_weeks ?? 4)
          }
        })
        .catch(() => setRoutines([]))
        .finally(() => setRoutinesLoading(false))
    } else if (routines.length > 0 && !selectedRoutineId) {
      setSelectedRoutineId(routines[0].id)
      setDurationWeeks(routines[0].duration_weeks ?? 4)
    }
  }

  function closeAssignModal() {
    setAssignClient(null)
    setSelectedRoutineId('')
    setDurationWeeks(4)
  }

  async function handleAssignRoutine() {
    if (!assignClient || !selectedRoutineId || assigning) return
    const routine = routines?.find((r) => r.id === selectedRoutineId)
    if (!routine) return

    setAssigning(true)
    try {
      // Asignar via función Postgres SECURITY DEFINER (bypasa RLS, no necesita service_role)
      const { error: rpcError } = await supabase.rpc('assign_routine_to_client', {
        p_routine_id: selectedRoutineId,
        p_client_id: assignClient.id,
        p_routine_name: routine.name,
        p_duration_weeks: durationWeeks,
      })

      if (rpcError) throw new Error(rpcError.message)

      // Capturar valores antes de cerrar el modal (closeAssignModal limpia el estado)
      const firstName      = assignClient.name.split(' ')[0]
      const clientEmail    = assignClient.email?.trim()
      const clientToken    = assignClient.clientToken
      const clientName     = assignClient.name
      const routineNameStr = routine.name

      toast.success(`Rutina "${routineNameStr}" asignada a ${firstName}`)
      closeAssignModal()

      // Enviar email — awaited para detectar y mostrar errores reales
      if (clientEmail && clientToken) {
        try {
          const { data: { session } } = await supabase.auth.getSession()
          if (!session?.access_token) {
            toast.error('No se pudo enviar el email: sesión no válida')
            return
          }
          const res = await fetch('/api/blox-admin/send-invitation', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              clientEmail,
              clientName,
              clientToken,
              routineName: routineNameStr,
              coachName: coachName || undefined,
            }),
          })
          const result = await res.json() as { success?: boolean; sent?: boolean; error?: string; reason?: string }
          if (res.ok && result.sent) {
            toast.success(`Email enviado a ${clientEmail}`)
          } else {
            const reason = result.error ?? result.reason ?? `HTTP ${res.status}`
            toast.error(`No se pudo enviar el email: ${reason}`)
          }
        } catch (emailErr) {
          const msg = emailErr instanceof Error ? emailErr.message : 'Error de red'
          toast.error(`No se pudo enviar el email: ${msg}`)
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo asignar la rutina: ${msg}`)
    } finally {
      setAssigning(false)
    }
  }

  // useMemo SIEMPRE antes de cualquier early return — regla de hooks de React.
  const activeClients = uiState.kind === 'loaded' ? uiState.clients : []

  // ── Stats ────────────────────────────────────────────────────────────────
  const statsAtRisk = React.useMemo(
    () => activeClients.filter((c) => {
      const r = riskLevel(sessionMap.get(c.id))
      return r === 'riesgo' || r === 'inactivo'
    }).length,
    [activeClients, sessionMap],
  )
  const statsNoRoutine = React.useMemo(
    () => activeClients.filter((c) => !c.currentRoutineName).length,
    [activeClients],
  )

  const filtered = React.useMemo(() => {
    let list = activeClients
    // Filtro activo
    if (activeFilter === 'riesgo') {
      list = list.filter((c) => {
        const r = riskLevel(sessionMap.get(c.id))
        return r === 'riesgo' || r === 'inactivo'
      })
    } else if (activeFilter === 'sin_rutina') {
      list = list.filter((c) => !c.currentRoutineName)
    }
    // Búsqueda
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.email?.toLowerCase() ?? '').includes(q),
    )
  }, [activeClients, search, activeFilter, sessionMap])

  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  // ── Cargando ────────────────────────────────────────────────────────────────
  if (uiState.kind === 'loading') {
    return (
      <div className="flex h-full min-h-[400px] items-center justify-center" style={font}>
        <p className="text-[15px] text-[#9ca3af]">Cargando clientes…</p>
      </div>
    )
  }

  // ── Error ───────────────────────────────────────────────────────────────────
  if (uiState.kind === 'error') {
    return (
      <div className="flex h-full min-h-[400px] flex-col items-center justify-center p-6 text-center" style={font}>
        <p className="text-[16px] font-semibold text-[#302f2b]">Ocurrió un error de nuestro lado</p>
        <p className="mt-1.5 max-w-xs text-[13px] text-[#6b7280]">
          Si el problema persiste, contactá con soporte.
        </p>
        <a
          href="mailto:getbloxapp@gmail.com"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e]"
        >
          Contactar con soporte
        </a>
      </div>
    )
  }

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (uiState.kind === 'empty') {
    return (
      <div className="p-6" style={font}>
        <div className="flex items-center justify-between">
          {!hideHeading && <h1 className="text-[24px] font-medium text-[#302f2b]">Mis clientes</h1>}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            <Plus className="size-5" strokeWidth={2.5} aria-hidden />
            Nuevo cliente
          </button>
        </div>

        <div className="flex flex-col items-center justify-center py-32 text-center">
          <p className="text-[17px] font-semibold text-[#302f2b]">
            Todavía no agregaste clientes
          </p>
          <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[#6b7280]">
            Sumá tu primer cliente para poder asignarle rutinas, hacer seguimiento y gestionar
            su progreso desde la plataforma.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#2a6b4a] px-6 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            <Plus className="size-5" strokeWidth={2.5} aria-hidden />
            Nuevo cliente
          </button>
        </div>

        <NewClientDrawer
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onSaved={onClientSaved}
        />
      </div>
    )
  }

  // ── Tabla con clientes ──────────────────────────────────────────────────────

  const { clients } = uiState

  return (
    <div className="p-6" style={font}>
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          {!hideHeading && <h1 className="text-[24px] font-medium text-[#302f2b]">Mis clientes</h1>}
          <p className="mt-0.5 text-[13px] text-[#9ca3af]">
            {clients.length} {clients.length === 1 ? 'cliente' : 'clientes'}
            {statsAtRisk > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 font-medium text-[#b45309]">
                <AlertTriangle className="size-3" strokeWidth={2.5} />
                {statsAtRisk} en riesgo
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
          Nuevo cliente
        </button>
      </div>

      {/* Búsqueda + filtros */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-[360px]">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#9ca3af]" aria-hidden>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre o email"
            autoComplete="off"
            className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-white py-2 pl-11 pr-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        {/* Filtros funcionales */}
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'riesgo', label: `En riesgo${statsAtRisk > 0 ? ` (${statsAtRisk})` : ''}` },
              { id: 'sin_rutina', label: `Sin rutina${statsNoRoutine > 0 ? ` (${statsNoRoutine})` : ''}` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setActiveFilter(f.id)}
              className={`h-9 rounded-xl px-3.5 text-[13px] font-medium transition-colors ${
                activeFilter === f.id
                  ? 'bg-[#2a6b4a] text-white'
                  : 'border border-[#e5e7eb] bg-white text-[#6b7280] hover:bg-[#f9fafb]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile: cards grid */}
      <div className="mt-5 flex flex-col gap-3 md:hidden">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-[#9ca3af]">
            Ningún cliente coincide con la búsqueda.
          </p>
        ) : (
          filtered.map((client) => (
            <ClientCard
              key={client.id}
              client={client}
              session={sessionMap.get(client.id)}
              ctaState={getClientCTAState(client, assignmentMap.get(client.id), CLIENT_APP_ORIGIN)}
              onOpenMenu={openMenu}
              onAssign={openAssignModal}
            />
          ))
        )}
      </div>

      {/* Desktop: tabla */}
      <div className="mt-5 hidden overflow-hidden rounded-xl border border-[#e5e7eb] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-[#e5e7eb]">
                {['Cliente', 'Estado', 'Último entrenamiento', 'Sesiones', 'Asignada el', 'Acciones'].map((h) => (
                  <th
                    key={h}
                    className="px-5 py-3 text-[13px] font-medium text-[#6b7280]"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-[14px] text-[#9ca3af]">
                    Ningún cliente coincide con la búsqueda.
                  </td>
                </tr>
              ) : (
                filtered.map((client) => (
                  <tr
                    key={client.id}
                    className="border-b border-[#f3f4f6] transition-colors last:border-b-0 hover:bg-[#fafafa]"
                  >
                    {/* Cliente */}
                    <td className="px-5 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        {(() => {
                          const ac = avatarColor(client.id)
                          return (
                            <span
                              className="flex size-9 shrink-0 items-center justify-center rounded-full"
                              style={{ background: ac.bg, color: ac.color }}
                            >
                              <span className="text-[12px] font-bold leading-none">
                                {initials(client.name)}
                              </span>
                            </span>
                          )
                        })()}
                        <div className="min-w-0">
                          <Link
                            href={`/blox/admin/clientes/${client.id}`}
                            className="text-[15px] font-medium leading-5 text-[#111827] hover:text-[#2a6b4a] hover:underline"
                          >
                            {client.name}
                          </Link>
                          <p className="text-[13px] leading-5 text-[#9ca3af]">
                            {client.email || (client.whatsapp ? `📱 ${client.whatsapp}` : '—')}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Estado de riesgo */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const r = riskLevel(sessionMap.get(client.id))
                        const b = RISK_BADGE[r]
                        return (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
                            style={{ background: b.bg, color: b.color }}
                          >
                            <span
                              className="size-1.5 rounded-full"
                              style={{ background: b.dot }}
                            />
                            {b.label}
                          </span>
                        )
                      })()}
                    </td>

                    {/* Último entrenamiento + RPE */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const s = sessionMap.get(client.id)
                        if (!s) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        return (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[14px] text-[#374151]">
                              {formatRelativeDate(s.last_logged_at)}
                            </span>
                            {s.last_rpe !== null && (
                              <span
                                className="inline-flex w-fit items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-white"
                                style={{ background: rpeColor(s.last_rpe) }}
                              >
                                RPE {s.last_rpe}
                              </span>
                            )}
                          </div>
                        )
                      })()}
                    </td>

                    {/* Sesiones totales */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const s = sessionMap.get(client.id)
                        if (!s) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        return (
                          <span className="text-[14px] font-medium text-[#302f2b]">
                            {s.total_sessions}
                          </span>
                        )
                      })()}
                    </td>

                    {/* Asignada el */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const a = assignmentMap.get(client.id)
                        if (!a) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        const endDate = a.end_date ? new Date(a.end_date) : null
                        const daysLeft = endDate ? Math.ceil((endDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000)) : null
                        const isExpiring = daysLeft !== null && daysLeft <= 3 && daysLeft > 0
                        const isExpired = daysLeft !== null && daysLeft <= 0
                        return (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[14px] font-medium text-[#302f2b]">
                              {new Date(a.assigned_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                            {isExpired && (
                              <span className="text-[11px] font-semibold text-[#ef4444]">Vencida</span>
                            )}
                            {isExpiring && (
                              <span className="text-[11px] font-semibold text-[#f59e0b]">{daysLeft}d restantes</span>
                            )}
                          </div>
                        )
                      })()}
                    </td>

                    {/* Acciones */}
                    <td className="px-5 py-3.5 align-middle">
                      <div className="flex items-center justify-end gap-2">
                        {/* CTA según estado de rutina */}
                        {(() => {
                          const cta = getClientCTAState(client, assignmentMap.get(client.id), CLIENT_APP_ORIGIN)

                          if (cta.kind === 'assign') return (
                            <button
                              type="button"
                              onClick={() => openAssignModal(client)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2a6b4a] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#235a3e]"
                            >
                              <BookOpen className="size-3.5" strokeWidth={2} />
                              Asignar rutina
                            </button>
                          )

                          if (cta.kind === 'view' && cta.url) return (
                            <a
                              href={cta.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a6b4a] px-3 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
                            >
                              <BookOpen className="size-3.5" strokeWidth={2} />
                              Ver rutina
                            </a>
                          )

                          if (cta.kind === 'expiring') return (
                            <button
                              type="button"
                              onClick={() => openAssignModal(client)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#d97706] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#b45309]"
                            >
                              ⚠ {cta.daysLeft}d · Renovar
                            </button>
                          )

                          if (cta.kind === 'expired') return (
                            <button
                              type="button"
                              onClick={() => openAssignModal(client)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#dc2626] px-3 text-[12px] font-bold text-white transition-colors hover:bg-[#b91c1c]"
                            >
                              Vencida · Asignar nueva
                            </button>
                          )

                          return null
                        })()}

                        {/* Menú contextual */}
                        <button
                          type="button"
                          onClick={(e) => openMenu(e, client.id)}
                          className="flex size-8 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
                          aria-label="Más acciones"
                        >
                          <MoreVertical className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Contador */}
      {clients.length > 0 && (
        <p className="mt-3 text-right text-[13px] text-[#9ca3af]">
          {filtered.length} de {clients.length} clientes
        </p>
      )}

      {/* ── Dropdown contextual (portal — escapa overflow de la tabla) ─────── */}
      {openMenuId && menuAnchor && (() => {
        const mc = uiState.kind === 'loaded'
          ? uiState.clients.find((c) => c.id === openMenuId) ?? null
          : null
        if (!mc) return null
        return createPortal(
          <>
            {/* Backdrop invisible */}
            <div className="fixed inset-0 z-40" onClick={closeMenu} />
            {/* Menú */}
            <div
              className="fixed z-50 w-52 overflow-hidden rounded-xl border border-[#edece7] bg-white shadow-xl"
              style={{ top: menuAnchor.top, right: menuAnchor.right }}
            >
              {/* Ver rutina */}
              {mc.currentRoutineName && mc.clientToken && (
                <a
                  href={`${CLIENT_APP_ORIGIN}/c/${mc.clientToken}/rutina`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium text-[#374151] transition-colors hover:bg-[#f9fafb] active:bg-[#f0f9f4]"
                >
                  <BookOpen className="size-4 shrink-0 text-[#9ca3af]" strokeWidth={2} />
                  Ver rutina
                </a>
              )}

              {/* Compartir por WhatsApp */}
              {mc.currentRoutineName && mc.whatsapp && mc.clientToken && (
                <a
                  href={`https://wa.me/${mc.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola ${mc.name.split(' ')[0]}, acá podés ver tu rutina: ${CLIENT_APP_ORIGIN}/c/${mc.clientToken}/rutina`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMenu}
                  className="flex items-center gap-2.5 px-4 py-3 text-[13px] font-medium text-[#374151] transition-colors hover:bg-[#f9fafb] active:bg-[#f0f9f4]"
                >
                  <Share2 className="size-4 shrink-0 text-[#22c55e]" strokeWidth={2} />
                  Compartir por WhatsApp
                </a>
              )}

              <div className="mx-4 h-px bg-[#f3f4f6]" />

              {/* Editar alumno */}
              <button
                type="button"
                onClick={() => { closeMenu(); router.push(`/blox/admin/clientes/${mc.id}`) }}
                className="flex w-full items-center gap-2.5 px-4 py-3 text-[13px] font-medium text-[#374151] transition-colors hover:bg-[#f9fafb] active:bg-[#f0f9f4]"
              >
                <Pencil className="size-4 shrink-0 text-[#9ca3af]" strokeWidth={2} />
                Editar alumno
              </button>
            </div>
          </>,
          document.body,
        )
      })()}

      {/* Modal nuevo cliente */}
      <NewClientDrawer
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={onClientSaved}
      />

      {/* Modal asignar rutina */}
      {assignClient && (
        <AssignRoutineModal
          client={assignClient}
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
          onConfirm={handleAssignRoutine}
          onClose={closeAssignModal}
          assigning={assigning}
        />
      )}
    </div>
  )
}

// ── Modal Asignar Rutina ──────────────────────────────────────────────────────

type AssignRoutineModalProps = {
  client: BloxClient
  routines: RoutineRow[] | null
  loading: boolean
  selectedId: string
  onSelect: (id: string) => void
  durationWeeks: number
  onDurationChange: (weeks: number) => void
  onConfirm: () => void
  onClose: () => void
  assigning: boolean
}

function AssignRoutineModal({
  client,
  routines,
  loading,
  selectedId,
  onSelect,
  durationWeeks,
  onDurationChange,
  onConfirm,
  onClose,
  assigning,
}: AssignRoutineModalProps) {
  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  // Cerrar con Escape
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const hasRoutines = routines !== null && routines.length > 0
  const noRoutines = routines !== null && routines.length === 0

  return (
    <div
      role="presentation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-routine-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] rounded-2xl bg-white shadow-2xl"
        style={font}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pb-3 pt-6">
          <div>
            <h2 id="assign-routine-title" className="text-[18px] font-semibold text-[#1a1a1a]">
              Asignar rutina
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6b7280]">
              Seleccioná la rutina para{' '}
              <span className="font-medium text-[#302f2b]">{client.name}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-4 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#374151]"
            aria-label="Cerrar"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        {/* Contenido */}
        <div className="px-6 pb-6 pt-2">
          {/* Cargando */}
          {loading && (
            <div className="flex items-center justify-center py-10">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#edece7] border-t-[#2a6b4a]" />
            </div>
          )}

          {/* Sin rutinas creadas → redirigir a crear */}
          {noRoutines && !loading && (
            <div className="rounded-xl bg-[#fafaf8] px-5 py-6 text-center">
              <BookOpen className="mx-auto size-8 text-[#9ca3af]" strokeWidth={1.5} />
              <p className="mt-3 text-[15px] font-semibold text-[#302f2b]">
                Todavía no creaste ninguna rutina
              </p>
              <p className="mt-1 text-[13px] text-[#6b7280]">
                Primero tenés que crear una rutina y después podés asignársela a este cliente.
              </p>
              <Link
                href="/blox/admin/rutinas/nueva"
                onClick={onClose}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e]"
              >
                <Plus className="size-4" strokeWidth={2.5} />
                Crear rutina
              </Link>
            </div>
          )}

          {/* Lista de rutinas para seleccionar */}
          {hasRoutines && !loading && (
            <>
              <ul className="space-y-2">
                {routines.map((r) => (
                  <li key={r.id}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-4 py-3 transition-colors ${
                        selectedId === r.id
                          ? 'border-[#2a6b4a] bg-[#f0f9f4]'
                          : 'border-[#e5e7eb] bg-white hover:border-[#d1fae5]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="routine"
                        value={r.id}
                        checked={selectedId === r.id}
                        onChange={() => onSelect(r.id)}
                        className="mt-0.5 accent-[#2a6b4a]"
                      />
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#111827]">{r.name}</p>
                        <p className="text-[12px] text-[#6b7280]">
                          {r.duration_weeks} sem.{' '}
                          <span
                            className={`inline-block rounded-full px-1.5 py-0.5 text-[11px] font-medium ${
                              r.status === 'active'
                                ? 'bg-[#dcfce7] text-[#166534]'
                                : 'bg-[#f3f4f6] text-[#6b7280]'
                            }`}
                          >
                            {r.status === 'active' ? 'Activa' : 'Borrador'}
                          </span>
                        </p>
                      </div>
                    </label>
                  </li>
                ))}
              </ul>

              {/* Duración */}
              <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#fafaf8] px-4 py-3">
                <label htmlFor="duration-weeks" className="block text-[13px] font-medium text-[#374151]">
                  Duración (semanas)
                </label>
                <input
                  id="duration-weeks"
                  type="number"
                  min={1}
                  max={52}
                  value={durationWeeks}
                  onChange={(e) => onDurationChange(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 text-[14px] text-[#302f2b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/25"
                />
                <p className="mt-1 text-[12px] text-[#9ca3af]">
                  Recibirás una alerta 3 días antes del vencimiento.
                </p>
              </div>

              {/* Footer */}
              <div className="mt-5 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={assigning}
                  className="rounded-xl px-5 py-2.5 text-[14px] font-medium text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4] disabled:opacity-40"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  disabled={!selectedId || assigning}
                  className="rounded-xl bg-[#2a6b4a] px-6 py-2.5 text-[14px] font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
                >
                  {assigning ? 'Asignando…' : 'Asignar rutina'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
