'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { Copy, Filter, Plus } from 'lucide-react'
import { NewClientDrawer } from '@/components/blox-admin/new-client-drawer'
import { listClientsByTrainer, type ClientRow as SupabaseClientRow } from '@/lib/supabase/clientsRepo'
import { listLastSessionPerClient, type ClientLastSession } from '@/lib/supabase/sessionLogsRepo'
import { getSupabaseBrowser } from '@/lib/supabaseClient'
import { DEMO_TRAINER_ID } from '@/lib/blox-admin/demo-trainer'
import type { BloxClient } from '@/lib/blox-admin/types'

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

export function ClientesPageClient() {
  const [uiState, setUiState] = React.useState<UiState>({ kind: 'loading' })
  const [sessionMap, setSessionMap] = React.useState<Map<string, ClientLastSession>>(new Map())
  const [modalOpen, setModalOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')

  // Carga inicial + suscripción Realtime
  React.useEffect(() => {
    const supabase = getSupabaseBrowser()
    if (!supabase) {
      setUiState({ kind: 'empty' })
      return
    }

    let cancelled = false

    // Carga inicial
    listClientsByTrainer(supabase)
      .then(async (rows) => {
        if (cancelled) return
        if (rows.length === 0) {
          setUiState({ kind: 'empty' })
          return
        }
        const clients = rows.map(rowToBloxClient)
        setUiState({ kind: 'loaded', clients })
        // Cargar última sesión de cada cliente en paralelo
        try {
          const sessions = await listLastSessionPerClient(supabase, clients.map((c) => c.id))
          if (!cancelled) {
            setSessionMap(new Map(sessions.map((s) => [s.client_id, s])))
          }
        } catch {
          // No crítico — la tabla puede no tener datos aún
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        toast.error('No se pudieron cargar los clientes.')
        setUiState({ kind: 'error', msg })
      })

    // Realtime: INSERT / UPDATE / DELETE en la tabla clients del entrenador
    const channel = supabase
      .channel('clientes-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'clients',
          filter: `trainer_id=eq.${DEMO_TRAINER_ID}`,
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

    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [])

  // Cuando se agrega un cliente desde el modal → actualizar estado local
  function onClientSaved(client: BloxClient) {
    setUiState((prev) => {
      const prevClients = prev.kind === 'loaded' ? prev.clients : []
      const updated = [client, ...prevClients.filter((c) => c.id !== client.id)]
      return { kind: 'loaded', clients: updated }
    })
  }

  // useMemo SIEMPRE antes de cualquier early return — regla de hooks de React.
  // Si el estado no es 'loaded', clients será [] y filtered también.
  const activeClients = uiState.kind === 'loaded' ? uiState.clients : []
  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return activeClients
    return activeClients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.email?.toLowerCase() ?? '').includes(q),
    )
  }, [activeClients, search])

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
      <div className="flex h-full min-h-[400px] items-center justify-center p-6" style={font}>
        <p className="text-[15px] text-red-500">{uiState.msg}</p>
      </div>
    )
  }

  // ── Empty state ─────────────────────────────────────────────────────────────
  if (uiState.kind === 'empty') {
    return (
      <div className="p-6" style={font}>
        <div className="flex items-center justify-between">
          <h1 className="text-[24px] font-medium text-[#302f2b]">Mis clientes</h1>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            <Plus className="size-5" strokeWidth={2.5} aria-hidden />
            Nuevo cliente
          </button>
        </div>

        {/* Contenido vacío centrado */}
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
        <h1 className="text-[24px] font-medium text-[#302f2b]">Mis clientes</h1>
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
        <div className="relative min-w-0 flex-1 sm:max-w-[416px]">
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
            placeholder="Buscar por nombre"
            autoComplete="off"
            className="h-10 w-full rounded-xl border border-[#e5e7eb] bg-white py-2 pl-11 pr-4 text-[15px] text-[#111827] placeholder:text-[#9ca3af] focus:border-[#2a6b4a] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => toast.message('Filtros disponibles próximamente')}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-white px-4 text-[14px] text-[#6b7280] transition-colors hover:bg-[#f9fafb]"
        >
          <Filter className="size-4" strokeWidth={2} aria-hidden />
          Filtros
        </button>
      </div>

      {/* Tabla */}
      <div className="mt-5 overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-[#e5e7eb]">
                {['Cliente', 'Adherencia', 'Nivel de Actividad', 'Última actividad', 'Acciones'].map((h) => (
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
                  <td colSpan={5} className="px-5 py-10 text-center text-[14px] text-[#9ca3af]">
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
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-full text-[#2a6b4a]"
                          style={{ background: '#f0f9f4' }}
                        >
                          <span className="text-[12px] font-semibold leading-none">
                            {initials(client.name)}
                          </span>
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15px] font-medium leading-5 text-[#111827]">
                            {client.name}
                          </p>
                          <p className="text-[13px] leading-5 text-[#9ca3af]">
                            {client.email || '—'}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Adherencia — total de sesiones */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const s = sessionMap.get(client.id)
                        if (!s) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        return (
                          <span className="text-[14px] font-medium text-[#302f2b]">
                            {s.total_sessions} {s.total_sessions === 1 ? 'sesión' : 'sesiones'}
                          </span>
                        )
                      })()}
                    </td>

                    {/* Nivel de Actividad — último RPE */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const s = sessionMap.get(client.id)
                        if (!s || s.last_rpe === null) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        return (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-semibold text-white"
                            style={{ background: rpeColor(s.last_rpe) }}
                          >
                            RPE {s.last_rpe}
                          </span>
                        )
                      })()}
                    </td>

                    {/* Última actividad */}
                    <td className="px-5 py-3.5 align-middle">
                      {(() => {
                        const s = sessionMap.get(client.id)
                        if (!s) return <span className="text-[14px] text-[#9ca3af]">—</span>
                        return (
                          <span className="text-[14px] text-[#6b7280]">
                            {formatRelativeDate(s.last_logged_at)}
                          </span>
                        )
                      })()}
                    </td>

                    {/* Acciones */}
                    <td className="px-5 py-3.5 align-middle">
                      {client.clientToken ? (
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}/c/${client.clientToken}`
                            void navigator.clipboard.writeText(url)
                            toast.success(`Link de ${client.name.split(' ')[0]} copiado`)
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-3 text-[12px] font-medium text-[#374151] transition-colors hover:bg-[#f3f4f6]"
                          aria-label={`Copiar link de ${client.name}`}
                        >
                          <Copy className="size-3.5" strokeWidth={2} />
                          Copiar link
                        </button>
                      ) : (
                        <span className="text-[13px] text-[#9ca3af]">—</span>
                      )}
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

      <NewClientDrawer
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={onClientSaved}
      />
    </div>
  )
}
