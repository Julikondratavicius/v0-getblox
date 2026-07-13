'use client'

/**
 * Marcas — panel del coach.
 *
 * Flujo central: "¿qué medimos hoy?" → elegís un test del catálogo → cargás los
 * resultados del plantel en una grilla. Cada atleta muestra su PR actual (según
 * la dirección del test) y su última fecha. Sin ceremonia de "jornada de testeo":
 * es solo cargar lo que mediste hoy.
 *
 * Solo superadmin la ve por ahora (feature `marcas` en GLOBAL_DISABLED_FEATURES).
 */

import * as React from 'react'
import { toast } from 'sonner'
import { IconRulerMeasure as Ruler, IconTrophy as Trophy, IconLoader2 as Loader } from '@tabler/icons-react'

import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, type ClientRow } from '@/lib/supabase/clientsRepo'
import {
  listMovements,
  listResultsForMovement,
  insertResult,
  type MovementRow,
  type TestResultRow,
} from '@/lib/supabase/marcasRepo'
import {
  formatValue,
  parseValue,
  inputHint,
  bestOf,
  isBetter,
  formatDelta,
  categoryLabel,
} from '@/lib/marks/test-format'
import { localDateKey } from '@/lib/timezone'

const font = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = parts[0]?.[0] ?? ''
  const b = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return (a + b).toUpperCase() || '?'
}

/** Agrupa movimientos por categoría preservando el orden del catálogo. */
function groupByCategory(movements: MovementRow[]): [string, MovementRow[]][] {
  const map = new Map<string, MovementRow[]>()
  for (const m of movements) {
    const arr = map.get(m.category) ?? []
    arr.push(m)
    map.set(m.category, arr)
  }
  return Array.from(map.entries())
}

export function MarcasPageClient() {
  const { trainerId, supabase } = useCoach()

  const [clients, setClients] = React.useState<ClientRow[]>([])
  const [movements, setMovements] = React.useState<MovementRow[]>([])
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)

  const [selectedId, setSelectedId] = React.useState<string>('')
  const [results, setResults] = React.useState<TestResultRow[]>([])
  const [resultsLoading, setResultsLoading] = React.useState(false)
  const [recordedAt, setRecordedAt] = React.useState<string>(() => localDateKey(new Date()))

  // input por atleta + estado de guardado
  const [inputs, setInputs] = React.useState<Record<string, string>>({})
  const [saving, setSaving] = React.useState<Record<string, boolean>>({})

  const selected = React.useMemo(
    () => movements.find((m) => m.id === selectedId) ?? null,
    [movements, selectedId],
  )

  // ── Carga inicial: roster + catálogo ──────────────────────────────────────
  React.useEffect(() => {
    let alive = true
    setLoading(true)
    Promise.all([listClientsByTrainer(supabase, trainerId), listMovements(supabase)])
      .then(([cs, ms]) => {
        if (!alive) return
        setClients(cs)
        setMovements(ms)
        setLoadError(null)
      })
      .catch((e) => {
        if (!alive) return
        setLoadError(e instanceof Error ? e.message : 'Error cargando datos')
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [supabase, trainerId])

  // ── Al elegir un test: cargar resultados del plantel para ese test ─────────
  const clientIds = React.useMemo(() => clients.map((c) => c.id), [clients])

  const loadResults = React.useCallback(
    async (movementId: string) => {
      if (!movementId || clientIds.length === 0) {
        setResults([])
        return
      }
      setResultsLoading(true)
      try {
        const rows = await listResultsForMovement(supabase, clientIds, movementId)
        setResults(rows)
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'No se pudieron cargar las marcas')
      } finally {
        setResultsLoading(false)
      }
    },
    [supabase, clientIds],
  )

  React.useEffect(() => {
    if (selectedId) void loadResults(selectedId)
  }, [selectedId, loadResults])

  // PR (mejor marca) y última fecha por atleta, según dirección del test.
  const byClient = React.useMemo(() => {
    const map = new Map<string, { best: number | null; lastAt: string | null }>()
    if (!selected) return map
    for (const c of clients) {
      const mine = results.filter((r) => r.client_id === c.id)
      const best = bestOf(mine.map((r) => r.value), selected.direction)
      const lastAt = mine.length > 0 ? mine[0].recorded_at : null // results vienen desc por fecha
      map.set(c.id, { best, lastAt })
    }
    return map
  }, [clients, results, selected])

  async function handleSave(client: ClientRow) {
    if (!selected) return
    const raw = inputs[client.id] ?? ''
    const value = parseValue(raw, selected.measurement)
    if (value === null) {
      toast.error('Valor inválido. Fijate el formato.')
      return
    }

    const prev = byClient.get(client.id)?.best ?? null

    setSaving((s) => ({ ...s, [client.id]: true }))
    try {
      await insertResult(supabase, {
        client_id:   client.id,
        movement_id: selected.id,
        value,
        recorded_at: recordedAt,
        entered_by:  trainerId,
      })
      // limpiar input y refrescar
      setInputs((i) => ({ ...i, [client.id]: '' }))
      await loadResults(selected.id)

      if (prev === null) {
        toast.success(`${client.name}: primera marca de ${selected.name}`)
      } else if (isBetter(value, prev, selected.direction)) {
        toast.success(`¡PR de ${client.name}! ${formatDelta(value, prev, selected.measurement)}`)
      } else {
        toast.success(`Marca guardada para ${client.name}`)
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo guardar')
    } finally {
      setSaving((s) => ({ ...s, [client.id]: false }))
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" style={font}>
        <Loader className="size-6 animate-spin text-[#8A928C]" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="p-6" style={font}>
        <p className="rounded-xl bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{loadError}</p>
      </div>
    )
  }

  const grouped = groupByCategory(movements)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6" style={font}>
      {/* Encabezado */}
      <div className="mb-5 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#f0f9f4] text-[#2a6b4a]">
          <Ruler className="size-5" strokeWidth={2} />
        </span>
        <div>
          <h1 className="text-[22px] font-semibold text-[#0C0E0C]">Marcas</h1>
          <p className="text-[13px] text-[#8A928C]">Registrá los tests de tu plantel y seguí sus PRs.</p>
        </div>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-[#E7EAE6] bg-white p-8 text-center">
          <p className="text-[15px] font-medium text-[#0C0E0C]">Todavía no tenés atletas</p>
          <p className="mt-1 text-[13px] text-[#8A928C]">
            Agregá atletas en “Mis atletas” para empezar a cargar marcas.
          </p>
        </div>
      ) : (
        <>
          {/* Selector: qué medimos hoy + fecha */}
          <div className="mb-4 rounded-2xl border border-[#E7EAE6] bg-white p-4">
            <label className="mb-1.5 block text-[13px] font-semibold text-[#0C0E0C]">
              ¿Qué medimos hoy?
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-11 flex-1 rounded-xl border border-[#E7EAE6] bg-white px-3 text-[15px] text-[#0C0E0C] outline-none focus:border-[var(--admin-btn)]"
              >
                <option value="">Elegí un test…</option>
                {grouped.map(([cat, ms]) => (
                  <optgroup key={cat} label={categoryLabel(cat)}>
                    {ms.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <input
                type="date"
                value={recordedAt}
                max={localDateKey(new Date())}
                onChange={(e) => setRecordedAt(e.target.value)}
                aria-label="Fecha de medición"
                className="h-11 rounded-xl border border-[#E7EAE6] bg-white px-3 text-[15px] text-[#0C0E0C] outline-none focus:border-[var(--admin-btn)]"
              />
            </div>
            {selected && (
              <p className="mt-2 text-[12px] text-[#8A928C]">
                {selected.direction === 'lower_better' ? 'Menos es mejor' : 'Más es mejor'} · se ingresa en{' '}
                {inputHint(selected.measurement)}
              </p>
            )}
          </div>

          {/* Grilla del plantel */}
          {!selected ? (
            <div className="rounded-2xl border border-dashed border-[#E7EAE6] bg-white/50 p-8 text-center">
              <p className="text-[14px] text-[#8A928C]">Elegí un test arriba para cargar las marcas del plantel.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#E7EAE6] bg-white">
              {resultsLoading && (
                <div className="flex items-center justify-center gap-2 border-b border-[#E7EAE6] py-2 text-[12px] text-[#8A928C]">
                  <Loader className="size-3.5 animate-spin" /> Cargando marcas…
                </div>
              )}
              <ul className="divide-y divide-[#F1F3EF]">
                {clients.map((c) => {
                  const info = byClient.get(c.id)
                  const isSaving = saving[c.id] ?? false
                  return (
                    <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                      {/* Atleta */}
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[13px] font-semibold text-[#2a6b4a]">
                        {initials(c.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-[#0C0E0C]">{c.name}</p>
                        <p className="flex items-center gap-1 text-[12px] text-[#8A928C]">
                          {info?.best != null ? (
                            <>
                              <Trophy className="size-3 text-[#caa300]" strokeWidth={2.5} />
                              PR {formatValue(info.best, selected.measurement)}
                            </>
                          ) : (
                            'Sin marca'
                          )}
                        </p>
                      </div>
                      {/* Input + guardar */}
                      <input
                        type="text"
                        inputMode={selected.measurement === 'time_seconds' ? 'text' : 'decimal'}
                        value={inputs[c.id] ?? ''}
                        onChange={(e) => setInputs((i) => ({ ...i, [c.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSave(c)
                        }}
                        placeholder={inputHint(selected.measurement)}
                        className="h-10 w-24 rounded-lg border border-[#E7EAE6] bg-white px-2 text-center text-[14px] text-[#0C0E0C] outline-none focus:border-[var(--admin-btn)]"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSave(c)}
                        disabled={isSaving || !(inputs[c.id] ?? '').trim()}
                        className="flex h-10 items-center rounded-lg bg-[var(--admin-btn)] px-3 text-[13px] font-semibold text-[var(--admin-btn-fg)] transition-opacity disabled:opacity-40"
                      >
                        {isSaving ? <Loader className="size-4 animate-spin" /> : 'Guardar'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
