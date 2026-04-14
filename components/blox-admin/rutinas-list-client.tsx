'use client'

import * as React from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Plus } from 'lucide-react'
import { listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { getSupabaseBrowser } from '@/lib/supabaseClient'

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; rows: RoutineRow[] }
  | { kind: 'error'; msg: string }

export function RutinasListClient() {
  const [state, setState] = React.useState<UiState>({ kind: 'loading' })

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      const supabase = getSupabaseBrowser()
      if (!supabase) {
        if (!cancelled) {
          setState({
            kind: 'error',
            msg: 'Supabase no configurado. Revisá .env.local y reiniciá el dev server.',
          })
        }
        return
      }
      try {
        const rows = await listRoutinesByTrainer(supabase)
        if (cancelled) return
        setState(rows.length === 0 ? { kind: 'empty' } : { kind: 'ready', rows })
      } catch (err) {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Error desconocido'
        setState({ kind: 'error', msg })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="p-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium text-[#302f2b]">Rutinas</h1>
        <Link
          href="/blox/admin/rutinas/nueva"
          className="blox-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5"
          style={{ height: 40, borderRadius: 12 }}
        >
          <Plus className="size-5" />
          <span className="text-[15px] font-bold">Nueva rutina</span>
        </Link>
      </div>

      {/* Content */}
      {state.kind === 'loading' && (
        <div className="py-16 text-center">
          <p className="text-sm text-[#8f8e8b]">Cargando rutinas...</p>
        </div>
      )}

      {state.kind === 'error' && (
        <div className="py-16 text-center">
          <p className="text-sm text-red-600">{state.msg}</p>
        </div>
      )}

      {state.kind === 'empty' && (
        <div className="flex flex-col items-center justify-center gap-6 py-16">
          <div className="text-center">
            <p className="text-base font-medium text-[#302f2b]">
              Todavía no creaste ninguna rutina
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#5e5d5c]">
              Creá tu primera rutina y empezá a asignarla a tus clientes para seguir su progreso.
            </p>
          </div>
          <Link
            href="/blox/admin/rutinas/nueva"
            className="blox-btn-primary inline-flex items-center gap-2 px-12 py-3"
            style={{ height: 48, borderRadius: 12 }}
          >
            <Plus className="size-5" />
            <span className="text-[15px] font-bold">Nueva rutina</span>
          </Link>
        </div>
      )}

      {state.kind === 'ready' && (
        <ul className="space-y-3">
          {state.rows.map((r) => (
            <li
              key={r.id}
              className="blox-card flex flex-wrap items-center justify-between gap-4 rounded-xl px-4 py-3"
            >
              <div>
                <p className="font-semibold text-[#302f2b]">{r.name}</p>
                <p className="mt-0.5 text-xs text-[#8f8e8b]">
                  {r.duration_weeks} sem. ·{' '}
                  {format(new Date(r.created_at), "d MMM yyyy", { locale: es })}
                </p>
              </div>
              <span className="blox-badge">
                {r.status === 'active' ? 'Activa' : r.status === 'draft' ? 'Borrador' : 'Archivada'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
