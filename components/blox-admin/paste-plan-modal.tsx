'use client'

/**
 * Modal "Pegar plan" — importar una rutina desde texto libre.
 *
 * Dos pasos, a propósito: el coach pega y ve el resultado. No hay mapeo de
 * columnas ni configuración previa como en el import de Excel — toda la
 * negociación pasa sobre el borrador concreto, no sobre un formulario abstracto.
 *
 * Nada se guarda acá: al confirmar, el borrador viaja al armador y el coach
 * decide desde ahí. La máquina propone, el coach firma.
 */

import * as React from 'react'
import {
  IconX as X,
  IconSparkles as Sparkles,
  IconCheck as Check,
  IconAlertTriangle as AlertTriangle,
  IconAlertCircle as AlertCircle,
  IconLoader2 as Loader2,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { blockTypeMeta } from '@/lib/blox-admin/block-types'
import {
  countMatches,
  draftToRoutineDays,
  itemKey,
  matchDraft,
  type ImportDraft,
  type MatchedDay,
} from '@/lib/blox-admin/plan-import'
import type { LibraryExercise, RoutineDay } from '@/lib/blox-admin/types'

type Props = {
  open: boolean
  onClose: () => void
  onImport: (days: RoutineDay[]) => void
}

type Step = 'paste' | 'review'

const EXAMPLE = `LUNES - tren inferior
movilidad de cadera 8'
Sentadilla 4x8 @70% desc 2'
peso muerto rumano 3x10 - 40kg
búlgaras con mancuernas 3x12 cada pierna

MIÉRCOLES - metcon
AMRAP 12'
10 wall balls
15 cal remo
200m run`

export function PastePlanModal({ open, onClose, onImport }: Props) {
  const [supabase] = React.useState(() => createBrowserSupabase())
  const [step, setStep] = React.useState<Step>('paste')
  const [text, setText] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [days, setDays] = React.useState<MatchedDay[]>([])
  const [warnings, setWarnings] = React.useState<string[]>([])
  const [skipped, setSkipped] = React.useState<Set<string>>(new Set())

  // El catálogo se precarga al abrir: el matching corre local, no en el modelo.
  const [catalog, setCatalog] = React.useState<LibraryExercise[]>([])
  React.useEffect(() => {
    if (!open || catalog.length > 0) return
    void (async () => {
      try {
        const res = await fetch('/api/blox-admin/exercises', { cache: 'no-store' })
        const json = (await res.json()) as { ok?: boolean; data?: LibraryExercise[] }
        if (json.ok && Array.isArray(json.data)) setCatalog(json.data)
      } catch { /* el import sigue sirviendo sin matching */ }
    })()
  }, [open, catalog.length])

  function reset() {
    setStep('paste')
    setText('')
    setLoading(false)
    setError(null)
    setDays([])
    setWarnings([])
    setSkipped(new Set())
  }

  function handleClose() {
    reset()
    onClose()
  }

  async function handleInterpret() {
    setLoading(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/blox-admin/import-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token ?? ''}`,
        },
        body: JSON.stringify({ text }),
      })
      const json = (await res.json()) as { draft?: ImportDraft; error?: string }

      if (!res.ok || !json.draft) {
        setError(json.error ?? 'No se pudo interpretar el plan.')
        return
      }

      const matched = matchDraft(json.draft, catalog)
      if (matched.length === 0) {
        setError('No encontramos ningún ejercicio en el texto. Revisá lo que pegaste.')
        return
      }

      setDays(matched)
      setWarnings(json.draft.warnings ?? [])
      setSkipped(new Set())
      setStep('review')
    } catch {
      setError('No se pudo contactar al intérprete. Probá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  function toggleSkip(key: string) {
    setSkipped((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function handleConfirm() {
    const routineDays = draftToRoutineDays(days, { skipItemKeys: skipped })
    if (routineDays.length === 0) {
      toast.error('No queda ningún ejercicio para importar')
      return
    }
    onImport(routineDays)
    handleClose()
  }

  if (!open) return null

  const { matched, unmatched } = countMatches(days)
  const totalKept = matched + unmatched - skipped.size

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(48,47,43,0.45)', backdropFilter: 'blur(2px)' }}
      onClick={(e) => { if (e.target === e.currentTarget) handleClose() }}
    >
      <div
        className="flex w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white"
        style={{ maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-5 py-4">
          <div className="flex items-center gap-3">
            <Sparkles className="size-5 text-[#2a6b4a]" />
            <div>
              <h2 className="text-[16px] font-bold text-[#0C0E0C]">Pegar plan</h2>
              <p className="text-[12px] text-[#667069]">
                {step === 'paste'
                  ? 'Pegá el plan como esté y lo ordenamos'
                  : 'Revisá lo que entendimos antes de pasarlo al armador'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#FAFBF8]"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">

          {/* ── Paso 1: pegar ─────────────────────────────────────────── */}
          {step === 'paste' && (
            <div className="space-y-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={EXAMPLE}
                spellCheck={false}
                className="w-full resize-y rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3 font-mono text-[12px] leading-relaxed text-[#0C0E0C] outline-none placeholder:text-[#a8a7a3] focus:border-[#2a6b4a] focus:ring-1 focus:ring-[#2a6b4a]"
                style={{ minHeight: '280px' }}
              />
              <div className="flex items-center justify-between text-[12px] text-[#667069]">
                <span>De WhatsApp, de un PDF, de una planilla. No hace falta que esté prolijo.</span>
                <button
                  type="button"
                  onClick={() => setText(EXAMPLE)}
                  className="shrink-0 font-semibold text-[#2a6b4a] hover:underline"
                >
                  Usar ejemplo
                </button>
              </div>
            </div>
          )}

          {/* ── Paso 2: revisar ───────────────────────────────────────── */}
          {step === 'review' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl bg-[#f4faf6] px-4 py-3">
                <Check className="size-5 shrink-0 text-[#2a6b4a]" />
                <div>
                  <p className="text-[13px] font-semibold text-[#0C0E0C]">
                    {days.length} {days.length === 1 ? 'día' : 'días'} · {matched} del catálogo
                    {unmatched > 0 && ` · ${unmatched} a revisar`}
                  </p>
                  <p className="text-[12px] text-[#4d8c6e]">
                    Vas a poder editar todo en el armador antes de guardar.
                  </p>
                </div>
              </div>

              {warnings.length > 0 && (
                <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3">
                  <p className="mb-1 flex items-center gap-1.5 text-[12px] font-bold text-[#92400e]">
                    <AlertTriangle className="size-4" />
                    Ojo con esto
                  </p>
                  <ul className="space-y-0.5 text-[12px] text-[#92400e]">
                    {warnings.map((w, i) => <li key={i}>· {w}</li>)}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                {days.map((day, dayIndex) => (
                  <div key={dayIndex} className="overflow-hidden rounded-xl border border-[#E7EAE6]">
                    <div className="bg-[#f4faf6] px-4 py-2.5">
                      <p className="text-[13px] font-bold text-[#2a6b4a]">{day.name}</p>
                    </div>
                    {day.blocks.map((block, blockIndex) => {
                      const meta = block.type ? blockTypeMeta(block.type) : null
                      return (
                        <div key={blockIndex} className="border-t border-[#E7EAE6] px-4 py-2.5">
                          <div className="mb-1.5 flex items-center gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#667069]">
                              {block.name}
                            </p>
                            {meta && (
                              <span
                                className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                                style={{ background: `${meta.color}1a`, color: meta.color }}
                              >
                                {meta.short}
                              </span>
                            )}
                          </div>
                          <ul className="space-y-1">
                            {block.items.map((item, itemIndex) => {
                              const key = itemKey(dayIndex, blockIndex, itemIndex)
                              const isSkipped = skipped.has(key)
                              const prescription = item.freeText
                                || [item.sets, item.reps].filter(Boolean).join('×')
                              return (
                                <li
                                  key={itemIndex}
                                  className="flex items-baseline gap-2 border-l-2 pl-2.5"
                                  style={{
                                    borderColor: isSkipped ? '#d4d4d4' : item.match ? '#2a6b4a' : '#EF9F27',
                                    opacity: isSkipped ? 0.45 : 1,
                                  }}
                                >
                                  <span className="min-w-0 flex-1 text-[13px] text-[#0C0E0C]">
                                    <span className={isSkipped ? 'line-through' : ''}>
                                      {item.match?.name ?? item.name}
                                    </span>
                                    {!item.match && !isSkipped && (
                                      <span className="ml-1.5 text-[11px] text-[#92400e]">
                                        · no está en tu librería
                                      </span>
                                    )}
                                  </span>
                                  {prescription && (
                                    <span className="shrink-0 text-[12px] font-semibold text-[#667069]">
                                      {prescription}
                                    </span>
                                  )}
                                  {item.weight && (
                                    <span className="shrink-0 text-[11px] text-[#a8a7a3]">
                                      {item.weight}{item.weightType === 'pct_rm' ? '%' : item.weightType === 'kg' ? 'kg' : ''}
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => toggleSkip(key)}
                                    className="shrink-0 text-[11px] font-semibold text-[#667069] hover:text-[#2a6b4a]"
                                  >
                                    {isSkipped ? 'Recuperar' : 'Sacar'}
                                  </button>
                                </li>
                              )
                            })}
                          </ul>
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E7EAE6] px-5 py-4">
          <button
            type="button"
            onClick={step === 'paste' ? handleClose : () => setStep('paste')}
            className="rounded-xl border border-[#E7EAE6] bg-white px-5 py-2 text-[13px] font-medium text-[#667069] transition-colors hover:bg-[#FAFBF8]"
          >
            {step === 'paste' ? 'Cancelar' : '← Volver'}
          </button>

          {step === 'paste' && (
            <button
              type="button"
              disabled={text.trim().length < 20 || loading}
              onClick={handleInterpret}
              className="flex items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-6 py-2 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading && <Loader2 className="size-4 animate-spin" />}
              {loading ? 'Interpretando…' : 'Interpretar'}
            </button>
          )}

          {step === 'review' && (
            <button
              type="button"
              disabled={totalKept === 0}
              onClick={handleConfirm}
              className="rounded-xl bg-[var(--admin-btn)] px-6 py-2 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Pasar al armador →
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
