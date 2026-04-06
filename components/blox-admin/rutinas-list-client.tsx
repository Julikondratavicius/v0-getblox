'use client'

import * as React from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { loadRoutines } from '@/lib/blox-admin/storage'
import type { SavedRoutine } from '@/lib/blox-admin/types'

export function RutinasListClient() {
  const [list, setList] = React.useState<SavedRoutine[]>([])

  React.useEffect(() => {
    setList(loadRoutines())
  }, [])

  if (list.length === 0) {
    return (
      <div className="blox-panel rounded-xl p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Todavía no creaste rutinas. Empezá con una plantilla personalizada.
        </p>
        <Link
          href="/blox/admin/rutinas/nueva"
          className="blox-btn-primary mt-4 inline-flex"
        >
          Crear nueva rutina
        </Link>
      </div>
    )
  }

  return (
    <ul className="space-y-3">
      {list.map((r) => (
        <li
          key={r.id}
          className="blox-card flex flex-wrap items-center justify-between gap-4 rounded-xl px-4 py-3"
        >
          <div>
            <p className="font-semibold text-[var(--text-title)]">{r.name}</p>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {r.durationWeeks} sem. · {r.days.length} días ·{' '}
              {format(new Date(r.createdAt), "d MMM yyyy", { locale: es })}
            </p>
          </div>
          <span className="blox-badge">Guardada</span>
        </li>
      ))}
    </ul>
  )
}
