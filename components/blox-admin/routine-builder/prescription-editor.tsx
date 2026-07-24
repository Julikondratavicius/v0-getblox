'use client'

/**
 * Builder v2 — editor de prescripción por serie (gated superadmin).
 *
 * PrescriptionLine: la fila del ejercicio muestra nombre + UNA línea legible de
 * prescripción ("5 × 3 · 40%") en vez de la grilla saturada. Tap → abre el sheet.
 * PrescriptionSheet: editor enfocado (bottom-sheet mobile / modal desktop) con
 * series por reps o tiempo, carga, por-lado, descanso y nota. Soporta reps por
 * serie tipeando "3-3-3-3-3" → resuelve a la lista de sets.
 */

import * as React from 'react'
import { IconLink, IconTrash, IconX } from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import type { RoutineExercise, SetSpec, WeightType } from '@/lib/blox-admin/types'
import { expandToSetSpecs, formatPrescription } from '@/lib/blox-admin/prescription'

const WEIGHT_OPTS: { value: WeightType; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'pct_rm', label: '% RM' },
  { value: 'rpe', label: 'RPE' },
  { value: 'bw', label: 'Peso corporal' },
]

/** "3-3-3-3-3" / "30 30 30" → ["3","3","3","3","3"]. */
function parseScheme(s: string): string[] {
  return s.split(/[-·,\s]+/).map((x) => x.trim()).filter(Boolean)
}

// ── Fila del ejercicio (v2) ───────────────────────────────────────────────────

export function PrescriptionLine({
  ex,
  index,
  onUpdate,
  onRemove,
}: {
  ex: RoutineExercise
  index: number
  onUpdate: (patch: Partial<RoutineExercise>) => void
  onRemove: () => void
}) {
  const [editing, setEditing] = React.useState(false)
  const [showVideo, setShowVideo] = React.useState(!!ex.videoUrl)
  const rest = (ex.rest ?? '').trim()

  return (
    <div className="border-b border-[#f0efe9] last:border-0">
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <span aria-hidden className="w-5 shrink-0 text-center text-[11px] font-bold text-[#8A928C]">
          {index + 1}
        </span>
        <input
          className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
          value={ex.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          placeholder="Nombre del ejercicio"
          aria-label={`Ejercicio ${index + 1} — nombre`}
        />
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setShowVideo((v) => !v)}
            aria-label={ex.videoUrl ? 'Editar link de video' : 'Agregar link de video'}
            className={cn(
              'cursor-pointer rounded-lg p-2 transition-colors',
              ex.videoUrl ? 'text-[#2a6b4a]' : 'text-[#8A928C] hover:bg-[#F3F5F2] hover:text-[#667069]',
            )}
          >
            <IconLink className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label="Quitar ejercicio"
            className="cursor-pointer rounded-lg p-2 text-[#d1d0cb] transition-colors hover:bg-[#fff5f5] hover:text-[#f87171]"
          >
            <IconTrash className="size-4" />
          </button>
        </div>
      </div>

      {/* Línea de prescripción — tap para editar */}
      <div className="flex items-center gap-2 px-3 pb-2.5 pl-10">
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-w-0 flex-1 truncate rounded-lg border border-[#E7EAE6] bg-[#FAFBF8] px-2.5 py-1.5 text-left text-[13px] font-semibold text-[#0C0E0C] transition-colors hover:border-[#2a6b4a] hover:bg-white"
        >
          {formatPrescription(ex)}
          {rest && <span className="font-normal text-[#8A928C]"> · {rest}s desc.</span>}
        </button>
      </div>

      {showVideo && (
        <div className="flex items-center gap-1.5 border-t border-[#F3F5F2] bg-[#FAFBF8] px-3 py-2">
          <IconLink className="size-3 shrink-0 text-[#2a6b4a]" aria-hidden />
          <input
            className="min-w-0 flex-1 bg-transparent text-[12px] text-[#667069] outline-none placeholder:text-[#8A928C]"
            value={ex.videoUrl ?? ''}
            onChange={(e) => onUpdate({ videoUrl: e.target.value })}
            placeholder="https://youtu.be/…"
            aria-label="Link de video"
          />
        </div>
      )}

      {editing && (
        <PrescriptionSheet ex={ex} onUpdate={onUpdate} onClose={() => setEditing(false)} />
      )}
    </div>
  )
}

// ── Sheet de edición ──────────────────────────────────────────────────────────

function PrescriptionSheet({
  ex,
  onUpdate,
  onClose,
}: {
  ex: RoutineExercise
  onUpdate: (patch: Partial<RoutineExercise>) => void
  onClose: () => void
}) {
  const initial = React.useMemo(() => expandToSetSpecs(ex), [ex])
  const first = initial[0] ?? {}
  const initMeasure: 'reps' | 'time' = (first.timeSec ?? '').trim() ? 'time' : 'reps'

  const [measure, setMeasure] = React.useState<'reps' | 'time'>(initMeasure)
  const [seriesCount, setSeriesCount] = React.useState(String(initial.length || 3))
  const [scheme, setScheme] = React.useState(() => {
    const uniform = initial.every((s) =>
      measureVal(s, initMeasure) === measureVal(first, initMeasure),
    )
    if (uniform) return measureVal(first, initMeasure)
    return initial.map((s) => measureVal(s, initMeasure)).join('-')
  })
  const [load, setLoad] = React.useState(first.load ?? '')
  const [loadType, setLoadType] = React.useState<WeightType>(first.loadType ?? 'kg')
  const [perSide, setPerSide] = React.useState(Boolean(first.perSide))
  const [rest, setRest] = React.useState(ex.rest ?? '')
  const [note, setNote] = React.useState(ex.notes ?? '')

  React.useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  const tokens = parseScheme(scheme)
  const specs: SetSpec[] = React.useMemo(() => {
    const mk = (val: string): SetSpec =>
      measure === 'time'
        ? { timeSec: val, load: loadType === 'bw' ? '' : load, loadType, perSide }
        : { reps: val, load: loadType === 'bw' ? '' : load, loadType, perSide }
    if (tokens.length > 1) return tokens.map(mk)
    const n = Math.max(1, parseInt(seriesCount, 10) || 1)
    return Array.from({ length: n }, () => mk(tokens[0] ?? ''))
  }, [tokens, seriesCount, measure, load, loadType, perSide])

  function commit() {
    onUpdate({
      setSpecs: specs,
      measurementType: measure === 'time' ? 'time' : 'reps_weight',
      freeText: undefined,
      rest: rest.trim(),
      notes: note.trim(),
    })
    onClose()
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-[#E7EAE6] bg-white px-3 text-[16px] text-[#0C0E0C] outline-none focus:border-[#2a6b4a] lg:text-[14px]'
  const effectiveCount = tokens.length > 1 ? tokens.length : Math.max(1, parseInt(seriesCount, 10) || 1)

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center overscroll-contain sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white sm:max-w-md sm:rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[#E7EAE6] px-5 py-4">
          <p className="truncate text-[15px] font-bold text-[#0C0E0C]">{ex.name || 'Ejercicio'}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#667069] hover:bg-[#FAFBF8]"
          >
            <IconX className="size-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {/* Reps vs Tiempo */}
          <div className="grid grid-cols-2 gap-2">
            {(['reps', 'time'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMeasure(m)}
                className={cn(
                  'h-10 rounded-xl border text-[13px] font-bold transition-colors',
                  measure === m
                    ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0C0E0C]'
                    : 'border-[#E7EAE6] bg-white text-[#667069]',
                )}
              >
                {m === 'reps' ? 'Repeticiones' : 'Tiempo (seg)'}
              </button>
            ))}
          </div>

          {/* Series + esquema por serie */}
          <div className="mt-3 grid grid-cols-[80px_1fr] gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Series</span>
              <input
                value={tokens.length > 1 ? String(tokens.length) : seriesCount}
                onChange={(e) => setSeriesCount(e.target.value)}
                disabled={tokens.length > 1}
                inputMode="numeric"
                className={cn(inputCls, tokens.length > 1 && 'opacity-60')}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">
                {measure === 'time' ? 'Segundos' : 'Reps'}{' '}
                <span className="font-normal text-[#8A928C]">— o por serie: 3-3-3-3-3</span>
              </span>
              <input
                value={scheme}
                onChange={(e) => setScheme(e.target.value)}
                placeholder={measure === 'time' ? '30' : '10  ·  3-3-3-3-3'}
                className={inputCls}
              />
            </label>
          </div>

          {/* Carga */}
          <div className="mt-3 grid grid-cols-[1fr_auto] gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Carga</span>
              <input
                value={loadType === 'bw' ? '' : load}
                onChange={(e) => setLoad(e.target.value)}
                disabled={loadType === 'bw'}
                inputMode="decimal"
                placeholder={loadType === 'bw' ? 'Peso corporal' : '0'}
                className={cn(inputCls, loadType === 'bw' && 'opacity-60')}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Unidad</span>
              <select
                value={loadType}
                onChange={(e) => setLoadType(e.target.value as WeightType)}
                className="h-11 rounded-xl border border-[#E7EAE6] bg-white px-2.5 text-[14px] font-semibold text-[#0C0E0C] outline-none focus:border-[#2a6b4a]"
              >
                {WEIGHT_OPTS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          </div>

          {/* Por lado + descanso */}
          <div className="mt-3 flex items-end gap-3">
            <button
              type="button"
              onClick={() => setPerSide((v) => !v)}
              className={cn(
                'h-11 rounded-xl border px-3.5 text-[13px] font-bold transition-colors',
                perSide
                  ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0C0E0C]'
                  : 'border-[#E7EAE6] bg-white text-[#667069]',
              )}
            >
              Por lado (c/l)
            </button>
            <label className="block flex-1">
              <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">Descanso (s)</span>
              <input
                value={rest}
                onChange={(e) => setRest(e.target.value)}
                inputMode="numeric"
                placeholder="90"
                className={inputCls}
              />
            </label>
          </div>

          {/* Nota */}
          <label className="mt-3 block">
            <span className="mb-1 block text-[12px] font-bold text-[#0C0E0C]">
              Nota <span className="font-normal text-[#8A928C]">— opcional</span>
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Cue, tempo, variante…"
              className={inputCls}
            />
          </label>

          {/* Preview */}
          <div className="mt-4 rounded-xl bg-[#f0f9f4] px-3 py-2.5 text-[13px] font-semibold text-[#2a6b4a]">
            {effectiveCount} {effectiveCount === 1 ? 'serie' : 'series'} · {formatPrescription({ ...ex, setSpecs: specs })}
          </div>
        </div>

        <div className="border-t border-[#E7EAE6] px-5 py-3.5">
          <button
            type="button"
            onClick={commit}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  )
}

function measureVal(s: SetSpec, measure: 'reps' | 'time'): string {
  return (measure === 'time' ? s.timeSec : s.reps)?.trim() ?? ''
}
