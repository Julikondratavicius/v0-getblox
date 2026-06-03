'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { Copy, Pencil, Plus, FileSpreadsheet, CopyPlus, Users, Calendar, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { listRoutinesByTrainer, duplicateRoutine, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { useCoach } from '@/components/blox-admin/coach-context'
import { ExcelImportModal } from '@/components/blox-admin/excel-import-modal'
import type { RoutineDay } from '@/lib/blox-admin/types'

const FONT = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

type UiState =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'ready'; rows: RoutineRow[] }
  | { kind: 'error'; msg: string }

function statusLabel(status: RoutineRow['status']) {
  if (status === 'active') return { text: 'Activa', bg: '#f0fdf4', color: '#166534' }
  if (status === 'draft')  return { text: 'Borrador', bg: '#fafaf8', color: '#5e5d5c' }
  return                          { text: 'Archivada', bg: '#fef2f2', color: '#991b1b' }
}

// ── Card individual ───────────────────────────────────────────────────────────

function RutinaCard({
  r,
  onDuplicate,
  duplicating,
}: {
  r: RoutineRow
  onDuplicate: (id: string) => void
  duplicating: boolean
}) {
  const s = statusLabel(r.status)

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-[#edece7] bg-white p-4 transition-shadow hover:shadow-sm"
      style={FONT}
    >
      {/* Fila superior: nombre + badge */}
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 text-[15px] font-bold leading-snug text-[#1a1917]">{r.name}</p>
        <span
          className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ background: s.bg, color: s.color }}
        >
          {s.text}
        </span>
      </div>

      {/* Metadatos */}
      <div className="flex flex-wrap gap-3 text-[12px] text-[#8f8e8b]">
        <span className="flex items-center gap-1">
          <Calendar className="size-3.5" strokeWidth={1.75} />
          {r.duration_weeks} sem.
        </span>
        {r.created_at && (
          <span className="flex items-center gap-1">
            <Users className="size-3.5" strokeWidth={1.75} />
            {format(new Date(r.created_at), "d MMM yyyy", { locale: es })}
          </span>
        )}
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-2 border-t border-[#f3f4f2] pt-3">
        <Link
          href={`/blox/admin/rutinas/${r.id}/editar`}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
        >
          <Pencil className="size-3.5" />
          Editar
        </Link>

        <button
          type="button"
          disabled={duplicating}
          onClick={() => onDuplicate(r.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a] disabled:opacity-50"
        >
          {duplicating ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <CopyPlus className="size-3.5" />
          )}
          Duplicar
        </button>

        {r.share_token && (
          <button
            type="button"
            title="Copiar link compartido"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#edece7] bg-[#fafaf8] px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
            onClick={() => {
              const url = `${window.location.origin}/blox/r/${r.share_token}`
              void navigator.clipboard.writeText(url)
              toast.success('Link copiado')
            }}
          >
            <Copy className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export function RutinasListClient() {
  const { trainerId, supabase } = useCoach()
  const router = useRouter()
  const [state, setState] = React.useState<UiState>({ kind: 'loading' })
  const [importOpen, setImportOpen] = React.useState(false)
  const [duplicatingId, setDuplicatingId] = React.useState<string | null>(null)

  function handleImport(days: RoutineDay[]) {
    try {
      sessionStorage.setItem('blox_import_days', JSON.stringify(days))
      router.push('/blox/admin/rutinas/nueva')
    } catch {
      toast.error('No se pudo iniciar la importación')
    }
  }

  async function handleDuplicate(id: string) {
    setDuplicatingId(id)
    try {
      const copy = await duplicateRoutine(supabase, id, trainerId)
      setState((prev) =>
        prev.kind === 'ready'
          ? { kind: 'ready', rows: [copy, ...prev.rows] }
          : prev,
      )
      toast.success('Rutina duplicada como borrador')
      router.push(`/blox/admin/rutinas/${copy.id}/editar`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al duplicar'
      toast.error(msg)
    } finally {
      setDuplicatingId(null)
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
    return () => { cancelled = true }
  }, [trainerId, supabase])

  return (
    <div className="p-5" style={FONT}>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-[#1a1917]">Rutinas</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1.5 rounded-xl border border-[#edece7] bg-white px-3 py-2 text-[13px] font-semibold text-[#5e5d5c] transition-colors hover:border-[#2a6b4a] hover:text-[#2a6b4a]"
          >
            <FileSpreadsheet className="size-4" />
            <span className="hidden sm:inline">Importar Excel</span>
          </button>
          <Link
            href="/blox/admin/rutinas/nueva"
            className="flex items-center gap-1.5 rounded-xl bg-[#2a6b4a] px-4 py-2 text-[13px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nueva rutina
          </Link>
        </div>
      </div>

      <ExcelImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      {/* Estados */}
      {state.kind === 'loading' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[120px] animate-pulse rounded-2xl border border-[#edece7] bg-[#f7f7f5]" />
          ))}
        </div>
      )}

      {state.kind === 'error' && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-[15px] font-semibold text-[#302f2b]">Ocurrió un error</p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">{state.msg}</p>
          <a
            href="mailto:getbloxapp@gmail.com"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[#2a6b4a] px-5 text-[14px] font-bold text-white"
          >
            Contactar soporte
          </a>
        </div>
      )}

      {state.kind === 'empty' && (
        <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
          <p className="text-[15px] font-semibold text-[#302f2b]">Todavía no creaste ninguna rutina</p>
          <p className="max-w-sm text-[13px] text-[#8f8e8b]">
            Creá tu primera rutina y asignásela a tus clientes.
          </p>
          <Link
            href="/blox/admin/rutinas/nueva"
            className="flex items-center gap-2 rounded-xl bg-[#2a6b4a] px-8 py-3 text-[14px] font-bold text-white"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nueva rutina
          </Link>
        </div>
      )}

      {state.kind === 'ready' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.rows.map((r) => (
            <RutinaCard
              key={r.id}
              r={r}
              onDuplicate={handleDuplicate}
              duplicating={duplicatingId === r.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}
