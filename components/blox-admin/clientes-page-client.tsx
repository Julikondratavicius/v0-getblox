'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Filter, MoreVertical, Plus, UserRound } from 'lucide-react'
import { NewClientDrawer } from '@/components/blox-admin/new-client-drawer'
import { loadClients } from '@/lib/blox-admin/storage'
import { listClientsByTrainer } from '@/lib/supabase/clientsRepo'
import { getSupabaseBrowser } from '@/lib/supabaseClient'
import type { BloxClient } from '@/lib/blox-admin/types'

type Subscription = 'Activa' | 'Pendiente' | 'Cancelada'
type Activity = 'Activo' | 'Inactivo' | 'En riesgo'

type ClientRow = {
  id: string
  isDemo: boolean
  name: string
  email: string
  adherence: number
  subscription: Subscription
  activity: Activity
  lastActivity: string
}

const DEMO_ROWS: ClientRow[] = [
  {
    id: 'demo-ricardo',
    isDemo: true,
    name: 'Ricardo Flores',
    email: 'ricardo.flores@gmail.com',
    adherence: 80,
    subscription: 'Activa',
    activity: 'Activo',
    lastActivity: '30/03/2026',
  },
  {
    id: 'demo-valeria',
    isDemo: true,
    name: 'Valeria Guzmán',
    email: 'valeria.guzmán@gmail.com',
    adherence: 10,
    subscription: 'Cancelada',
    activity: 'Inactivo',
    lastActivity: '16/03/2026',
  },
  {
    id: 'demo-renata',
    isDemo: true,
    name: 'Renata Vega',
    email: 'renata.vega@gmail.com',
    adherence: 60,
    subscription: 'Activa',
    activity: 'Inactivo',
    lastActivity: '06/03/2026',
  },
  {
    id: 'demo-sofia',
    isDemo: true,
    name: 'Sofía Mendoza',
    email: 'sofia.mendoza@gmail.com',
    adherence: 40,
    subscription: 'Pendiente',
    activity: 'En riesgo',
    lastActivity: '05/03/2026',
  },
]

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  const a = p[0]?.[0] ?? ''
  const b = p.length > 1 ? p[p.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

function clientToRow(c: BloxClient): ClientRow {
  const d = c.trainingDaysPerWeek ?? 0
  const adherence = Math.min(95, Math.max(5, 15 + d * 14))
  let activity: Activity = 'Inactivo'
  if (d >= 4) activity = 'Activo'
  else if (d <= 1) activity = 'En riesgo'
  return {
    id: c.id,
    isDemo: false,
    name: c.name,
    email: c.email?.trim() || '—',
    adherence,
    subscription: 'Activa',
    activity,
    lastActivity: format(new Date(), 'dd/MM/yyyy'),
  }
}

function adherenceStrokeColor(pct: number) {
  if (pct >= 60) return '#2a6b4a'
  if (pct >= 30) return '#f59e0b'
  return '#ef4444'
}

function AdherenceRing({ pct }: { pct: number }) {
  const r = 10.5
  const c = 2 * Math.PI * r
  const dash = (pct / 100) * c
  const color = adherenceStrokeColor(pct)
  return (
    <svg width={28} height={28} viewBox="0 0 28 28" className="shrink-0" aria-hidden>
      <circle cx={14} cy={14} r={r} fill="none" stroke="#edece7" strokeWidth={3} />
      <circle
        cx={14}
        cy={14}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform="rotate(-90 14 14)"
      />
    </svg>
  )
}

function SubscriptionBadge({ s }: { s: Subscription }) {
  const base = 'inline-block rounded-md px-3 py-1 text-xs font-semibold'
  if (s === 'Activa') {
    return (
      <span
        className={base}
        style={{
          background: 'rgba(42, 107, 74, 0.1)',
          color: '#2a6b4a',
          border: '1px solid rgba(42, 107, 74, 0.2)',
        }}
      >
        Activa
      </span>
    )
  }
  if (s === 'Pendiente') {
    return (
      <span
        className={base}
        style={{
          background: 'rgba(245, 158, 11, 0.1)',
          color: '#92400e',
          border: '1px solid rgba(245, 158, 11, 0.2)',
        }}
      >
        Pendiente
      </span>
    )
  }
  return (
    <span
      className={base}
      style={{
        background: 'rgba(239, 68, 68, 0.1)',
        color: '#b91c1c',
        border: '1px solid rgba(239, 68, 68, 0.2)',
      }}
    >
      Cancelada
    </span>
  )
}

function ActivityCell({ a }: { a: Activity }) {
  const map = {
    Activo: { dot: '#22c55e', text: '#22c55e', label: 'Activo' },
    Inactivo: { dot: '#f59e0b', text: '#f59e0b', label: 'Inactivo' },
    'En riesgo': { dot: '#ef4444', text: '#ef4444', label: 'En riesgo' },
  } as const
  const v = map[a]
  return (
    <div className="flex items-center gap-1.5">
      <span className="size-[7px] shrink-0 rounded-full" style={{ background: v.dot }} aria-hidden />
      <span className="text-[13px] font-medium" style={{ color: v.text }}>
        {v.label}
      </span>
    </div>
  )
}

export function ClientesPageClient() {
  const [clients, setClients] = React.useState<BloxClient[]>([])
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      const supabase = getSupabaseBrowser()
      if (!supabase) {
        if (!cancelled) setClients(loadClients())
        return
      }
      try {
        const rows = await listClientsByTrainer(supabase)
        if (cancelled) return
        const mapped: BloxClient[] = rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email ?? '',
          trainingDaysPerWeek: r.training_days_per_week ?? null,
          whatsapp: r.whatsapp ?? '',
          notes: r.notes ?? '',
          avatarUrl: r.avatar_url ?? undefined,
          currentRoutineName: r.current_routine_name,
        }))
        setClients(mapped)
      } catch {
        if (!cancelled) {
          toast.error('No se pudieron cargar los clientes. Usando lista local.')
          setClients(loadClients())
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  function persist(next: BloxClient[]) {
    setClients(next)
  }

  function onClientSavedFromSupabase(row: BloxClient) {
    persist([row, ...clients.filter((c) => c.id !== row.id)])
  }

  const baseRows: ClientRow[] = React.useMemo(() => {
    if (clients.length === 0) return DEMO_ROWS
    return clients.map(clientToRow)
  }, [clients])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return baseRows
    return baseRows.filter(
      (r) => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q),
    )
  }, [baseRows, search])

  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  return (
    <div className="p-6" style={font}>
      <div className="flex flex-row flex-wrap items-start justify-between gap-4">
        <h1 className="text-2xl font-medium text-[#302f2b]">Mis clientes</h1>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl border-none bg-[#2a6b4a] px-6 text-[15px] font-bold text-[#faf9f6] transition-colors hover:bg-[#235a3e]"
        >
          <Plus className="size-6" strokeWidth={2.5} aria-hidden />
          Nuevo cliente
        </button>
      </div>

      <div className="mt-6 flex flex-row flex-wrap items-center gap-10">
        <div className="relative min-w-0 flex-1 sm:max-w-[416px]">
          <span
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[#8f8e8b]"
            aria-hidden
          >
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
            className="h-10 w-full rounded-xl border border-[#edece7] bg-white py-2 pl-11 pr-4 text-base text-[#302f2b] outline-none placeholder:text-[#8f8e8b] focus:border-[#2a6b4a]"
            autoComplete="off"
          />
        </div>
        <button
          type="button"
          onClick={() => toast.message('Filtros disponibles próximamente')}
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-[#edece7] bg-white px-3 py-2 text-base font-normal text-[#8f8e8b] transition-colors hover:bg-[#fafaf8]"
        >
          <Filter className="size-6 text-[#8f8e8b]" strokeWidth={2} aria-hidden />
          Filtros
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-[#edece7] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-[#edece7] bg-white">
                {['Cliente', 'Adherencia', 'Suscripción', 'Nivel de Actividad', 'Última actividad', 'Acciones'].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-[15px] font-medium text-[#4a5051]"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-[#edece7] transition-colors last:border-b-0 hover:bg-[#fafaf8]"
                >
                  <td className="px-4 py-3 align-middle text-sm text-[#5e5d5c]">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-full text-[#2a6b4a]"
                        style={{ background: '#f4f9f4' }}
                      >
                        {row.isDemo ? (
                          <UserRound className="size-8" strokeWidth={1.75} aria-hidden />
                        ) : (
                          <span className="text-xs font-semibold">{initials(row.name)}</span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-base font-medium leading-5 text-[#6e7374]">{row.name}</p>
                        <p className="text-[15px] leading-5 text-[#929697]">{row.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <AdherenceRing pct={row.adherence} />
                      <span className="text-sm font-semibold text-[#302f2b]">{row.adherence}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <SubscriptionBadge s={row.subscription} />
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <ActivityCell a={row.activity} />
                  </td>
                  <td className="px-4 py-3 align-middle text-sm text-[#5e5d5c]">{row.lastActivity}</td>
                  <td className="px-4 py-3 align-middle">
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-[#8f8e8b] transition-colors hover:text-[#5e5d5c]"
                      aria-label="Más acciones"
                      onClick={() => toast.message('Acciones próximamente')}
                    >
                      <MoreVertical className="size-[18px]" strokeWidth={2} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-[#8f8e8b]">No hay resultados para tu búsqueda.</p>
        ) : null}
      </div>

      <NewClientDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={onClientSavedFromSupabase}
      />
    </div>
  )
}
