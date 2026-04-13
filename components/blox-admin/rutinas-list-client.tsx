'use client'

import * as React from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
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

  if (state.kind === 'loading') {
    return (
      <div className="blox-panel rounded-xl p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">Cargando rutinas…</p>
      </div>
    )
  }

  if (state.kind === 'error') {
    return (
      <div className="blox-panel rounded-xl p-8 text-center">
        <p className="text-sm text-red-600">{state.msg}</p>
      </div>
    )
  }

  if (state.kind === 'empty') {
    return (
      <div className="blox-panel rounded-xl p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Todavía no creaste rutinas. Empezá con una plantilla personalizada.
        </p>
        <Link href="/blox/admin/rutinas/nueva" className="blox-btn-primary mt-4 inline-flex">
          Crear nueva rutina
        </Link>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {state.rows.map((r) => (
        <li
          key={r.id}
          className="blox-card flex flex-wrap items-center justify-between gap-4 rounded-xl px-4 py-3"
        >
          <div>
            <p className="font-semibold text-[var(--text-title)]">{r.name}</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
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
  )
}
