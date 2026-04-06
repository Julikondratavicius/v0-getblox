'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { BloxAdminTopbar } from '@/components/blox-admin/blox-admin-topbar'
import { NewClientDrawer } from '@/components/blox-admin/new-client-drawer'
import { loadClients, saveClients } from '@/lib/blox-admin/storage'
import type { BloxClient } from '@/lib/blox-admin/types'

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean)
  const a = p[0]?.[0] ?? ''
  const b = p.length > 1 ? p[p.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

export function ClientesPageClient() {
  const [clients, setClients] = React.useState<BloxClient[]>([])
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  React.useEffect(() => {
    setClients(loadClients())
  }, [])

  function persist(next: BloxClient[]) {
    setClients(next)
    saveClients(next)
  }

  function addClient(data: Omit<BloxClient, 'id' | 'avatarUrl' | 'currentRoutineName'>) {
    const id = crypto.randomUUID()
    const row: BloxClient = {
      ...data,
      id,
      currentRoutineName: null,
    }
    persist([row, ...clients])
    toast.success(`Cliente “${data.name}” agregado`)
  }

  return (
    <>
      <BloxAdminTopbar
        title="Mis clientes"
        subtitle="Gestioná tus alumnos. Los datos se guardan localmente en este dispositivo."
        actions={
          <button type="button" className="blox-btn-primary" onClick={() => setDrawerOpen(true)}>
            Nuevo cliente
          </button>
        }
      />
      <div className="p-6 md:p-10">
        <div className="blox-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--bg)] text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Días / sem</th>
                  <th className="px-4 py-3">Rutina actual</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-b border-[var(--border)] last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[var(--primary)]"
                          style={{ background: 'var(--primary-light)' }}
                        >
                          {initials(c.name)}
                        </span>
                        <span className="font-medium text-[var(--text-title)]">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">{c.email || '—'}</td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {c.trainingDaysPerWeek != null ? c.trainingDaysPerWeek : '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--text-muted)]">
                      {c.currentRoutineName ?? (
                        <span className="text-[var(--text-off)]">Sin asignar</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {clients.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-muted)]">
              Todavía no cargaste clientes.
            </p>
          ) : null}
        </div>
      </div>
      <NewClientDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} onSave={addClient} />
    </>
  )
}
