'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Copy, Pencil, Plus, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'
import { listRoutinesByTrainer, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { ExcelImportModal } from '@/components/blox-admin/excel-import-modal'
import type { RoutineDay } from '@/lib/blox-admin/types'

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; rows: RoutineRow[] }
  | { kind: 'error'; msg: string }

export function RutinasListClient() {
  const { trainerId, supabase } = useCoach()
  const router = useRouter()
  const [state, setState] = React.useState<UiState>({ kind: 'loading' })
  const [importOpen, setImportOpen] = React.useState(false)

  function handleImport(days: RoutineDay[]) {
    try {
      sessionStorage.setItem('blox_import_days', JSON.stringify(days))
      router.push('/blox/admin/rutinas/nueva')
    } catch {
      toast.error('No se pudo iniciar la importación')
    }
  }

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const rows = await listRoutinesByTrainer(supabase, trainerId)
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
  }, [trainerId, supabase])

  return (
    <div className="p-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-medium text-[#302f2b]">Rutinas</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#edece7] bg-white px-4 py-2 text-sm font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            style={{ height: 40 }}
          >
            <FileSpreadsheet className="size-4" />
            Importar Excel
          </button>
          <Link
            href="/blox/admin/rutinas/nueva"
            className="blox-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5"
            style={{ height: 40, borderRadius: 12 }}
          >
            <Plus className="size-5" />
            <span className="text-[15px] font-bold">Nueva rutina</span>
          </Link>
        </div>
      </div>

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      {/* Content */}
      {state.kind === 'loading' && (
        <div className="py-16 text-center">
          <p className="text-sm text-[#8f8e8b]">Cargando rutinas...</p>
        </div>
      )}

      {state.kind === 'error' && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-[16px] font-semibold text-[#302f2b]">
            Ocurrió un error de nuestro lado
          </p>
          <p className="mt-1.5 max-w-xs text-[13px] text-[#8f8e8b]">
            Si el problema persiste, contactá con soporte.
          </p>
          <a
            href="mailto:getbloxapp@gmail.com"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[14px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            Contactar con soporte
          </a>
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
              {/* Lado izquierdo: nombre y metadatos */}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#302f2b]">{r.name}</p>
                <p className="mt-0.5 text-xs text-[#8f8e8b]">
                  {r.duration_weeks} sem. ·{' '}
                  {format(new Date(r.created_at), 'd MMM yyyy', { locale: es })}
                </p>
              </div>

              {/* Lado derecho: badge + acciones */}
              <div className="flex shrink-0 items-center gap-2">
                <span className="blox-badge">
                  {r.status === 'active' ? 'Activa' : r.status === 'draft' ? 'Borrador' : 'Archivada'}
                </span>

                {r.share_token && (
                  <button
                    type="button"
                    title="Copiar link compartido"
                    className="flex items-center gap-1.5 rounded-lg border border-[#edece7] bg-[#fafaf8] px-2.5 py-1.5 text-xs font-medium text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
                    onClick={() => {
                      const url = `${window.location.origin}/blox/r/${r.share_token}`
                      void navigator.clipboard.writeText(url)
                      toast.success('Link copiado')
                    }}
                  >
                    <Copy className="size-3.5" />
                    Copiar link
                  </button>
                )}

                <Link
                  href={`/blox/admin/rutinas/${r.id}/editar`}
                  title="Editar rutina"
                  className="flex items-center gap-1.5 rounded-lg border border-[#edece7] bg-[#fafaf8] px-2.5 py-1.5 text-xs font-medium text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
                >
                  <Pencil className="size-3.5" />
                  Editar
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
