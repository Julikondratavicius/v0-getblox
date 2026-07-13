'use client'

/**
 * Selector de batería de tests para un bloque 'test' del builder.
 * El coach elige QUÉ va a medir (Bronco, CMJ, 1RMs, benchmarks…) del catálogo
 * (athlete_movements). Devuelve TestBatteryItem[] denormalizado para guardar en
 * config.tests — así el atleta y el coach lo renderizan sin re-pegarle al catálogo.
 *
 * Filtra por disciplina de forma blanda (búsqueda libre + todas las categorías),
 * para que un coach de fuerza, uno de HYROX o uno de club armen lo suyo.
 */

import * as React from 'react'
import { createPortal } from 'react-dom'
import { IconSearch as Search, IconCheck as Check, IconX as X, IconLoader2 as Loader } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { listMovements, type MovementRow } from '@/lib/supabase/marcasRepo'
import { categoryLabel } from '@/lib/marks/test-format'
import type { TestBatteryItem } from '@/lib/blox-admin/block-types'

const MODAL_BG = 'rgba(0,0,0,0.45)'
const FONT: React.CSSProperties = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }

function toItem(m: MovementRow): TestBatteryItem {
  return { movementId: m.id, slug: m.slug, name: m.name, measurement: m.measurement, direction: m.direction }
}

export function TestBatteryPicker({
  open,
  initialSelected,
  onClose,
  onConfirm,
}: {
  open: boolean
  initialSelected: TestBatteryItem[]
  onClose: () => void
  onConfirm: (items: TestBatteryItem[]) => void
}) {
  const [mounted, setMounted] = React.useState(false)
  const [movements, setMovements] = React.useState<MovementRow[]>([])
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState('')
  const [selected, setSelected] = React.useState<Map<string, TestBatteryItem>>(new Map())

  React.useEffect(() => { setMounted(true) }, [])

  // Al abrir: cargar catálogo (una vez) y sembrar la selección inicial.
  React.useEffect(() => {
    if (!open) return
    setSelected(new Map(initialSelected.map((t) => [t.movementId, t])))
    if (movements.length > 0) return
    setLoading(true)
    const supabase = createBrowserSupabase()
    listMovements(supabase)
      .then((ms) => { setMovements(ms); setError(null) })
      .catch((e) => setError(e instanceof Error ? e.message : 'Error cargando el catálogo'))
      .finally(() => setLoading(false))
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q
      ? movements.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))
      : movements
    const groups = new Map<string, MovementRow[]>()
    for (const m of list) {
      const arr = groups.get(m.category) ?? []
      arr.push(m)
      groups.set(m.category, arr)
    }
    return Array.from(groups.entries())
  }, [movements, query])

  function toggle(m: MovementRow) {
    setSelected((prev) => {
      const next = new Map(prev)
      if (next.has(m.id)) next.delete(m.id)
      else next.set(m.id, toItem(m))
      return next
    })
  }

  if (!open || !mounted) return null

  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: MODAL_BG, ...FONT }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Elegir tests"
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-2xl bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div>
            <h3 className="text-[16px] font-bold text-[#0C0E0C]">¿Qué vamos a testear?</h3>
            <p className="text-[12px] text-[#8A928C]">Elegí los tests de esta jornada.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-[#8A928C] hover:bg-[#f3f3f0]" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>

        {/* Buscador */}
        <div className="border-b border-[#E7EAE6] px-5 py-3">
          <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E7EAE6] px-3">
            <Search className="size-4 text-[#8A928C]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar test…"
              className="flex-1 bg-transparent text-[14px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
            />
          </div>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-[#8A928C]"><Loader className="size-5 animate-spin" /></div>
          ) : error ? (
            <p className="rounded-xl bg-[#fef2f2] px-4 py-3 text-[13px] text-[#b91c1c]">{error}</p>
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#8A928C]">No hay tests que coincidan.</p>
          ) : (
            filtered.map(([cat, ms]) => (
              <div key={cat} className="mb-4">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-[#8A928C]">{categoryLabel(cat)}</p>
                <div className="flex flex-col gap-1">
                  {ms.map((m) => {
                    const on = selected.has(m.id)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggle(m)}
                        className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          on ? 'border-[#caa300] bg-[#fffbeb]' : 'border-[#E7EAE6] hover:bg-[#FAFBF8]'
                        }`}
                      >
                        <span
                          className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
                            on ? 'border-[#caa300] bg-[#caa300] text-white' : 'border-[#cbd0ca]'
                          }`}
                        >
                          {on && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        <span className="flex-1 text-[14px] font-medium text-[#0C0E0C]">{m.name}</span>
                        <span className="text-[11px] text-[#8A928C]">
                          {m.direction === 'lower_better' ? 'menos mejor' : 'más mejor'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#E7EAE6] px-5 py-4">
          <span className="text-[13px] font-medium text-[#667069]">
            {selected.size} {selected.size === 1 ? 'test elegido' : 'tests elegidos'}
          </span>
          <button
            type="button"
            onClick={() => onConfirm(Array.from(selected.values()))}
            className="rounded-xl bg-[var(--admin-btn)] px-5 py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)]"
          >
            Listo
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
