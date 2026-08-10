'use client'

/**
 * BaseDetalleModal — detalle rico de una base de programa de Blox AI.
 * Sin fetch: el preview sale de buildProgramPlan en memoria y se regenera en
 * vivo al cambiar la duración, así el coach ve exactamente lo que va a crear.
 */

import * as React from 'react'
import { IconArrowRight, IconX } from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import {
  buildProgramPlan,
  phaseLabel,
  type Phase,
  type VerticalDefinition,
} from '@/lib/blox-admin/program-templates'
import { phaseMeta } from './ui'
import { PlanPreview } from './plan-preview'

export function BaseDetalleModal({
  def,
  onClose,
  onUse,
}: {
  def: VerticalDefinition
  onClose: () => void
  onUse: (weeks: number) => void
}) {
  const [weeks, setWeeks] = React.useState(def.defaultWeeks)
  const plan = React.useMemo(() => buildProgramPlan(def.id, weeks, false), [def.id, weeks])

  // Timeline de fases: agrupa semanas consecutivas con la misma fase.
  const phases = React.useMemo(() => {
    const out: { phase: Phase; from: number; to: number }[] = []
    for (const w of plan) {
      const last = out[out.length - 1]
      if (last && last.phase === w.phase && last.to === w.week_index - 1) last.to = w.week_index
      else out.push({ phase: w.phase, from: w.week_index, to: w.week_index })
    }
    return out
  }, [plan])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white sm:max-w-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E5E5] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[18px] font-bold text-[#0A0A0A]">{def.label}</h2>
              <BloxAIBadge />
            </div>
            <p className="mt-0.5 text-[13px] text-[#525252]">{def.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#525252] transition-colors hover:bg-[#FAFAFA]"
          >
            <IconX className="size-5" strokeWidth={2} />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {/* Duración */}
          <p className="text-[12px] font-bold uppercase tracking-wide text-[#737373]">Duración</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {def.weekOptions.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeeks(w)}
                className={cn(
                  'h-10 rounded-xl border px-4 text-[13px] font-bold transition-[border-color]',
                  weeks === w
                    ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0A0A0A]'
                    : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#cfd8cf]',
                )}
              >
                {w} semanas
              </button>
            ))}
          </div>

          {/* Fases del ciclo */}
          <p className="mt-5 text-[12px] font-bold uppercase tracking-wide text-[#737373]">
            Fases del ciclo
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {phases.map((p, i) => (
              <span
                key={i}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold',
                  phaseMeta(p.phase).className,
                )}
              >
                {phaseLabel(p.phase)}
                <span className="font-semibold opacity-70">
                  {p.from === p.to ? `sem ${p.from}` : `sem ${p.from}–${p.to}`}
                </span>
              </span>
            ))}
          </div>

          {/* El programa por dentro */}
          <p className="mt-5 text-[12px] font-bold uppercase tracking-wide text-[#737373]">
            El programa por dentro
          </p>
          <PlanPreview plan={plan} className="mt-2" maxHeightClass="max-h-[320px]" />
        </div>

        {/* CTA */}
        <div className="border-t border-[#E5E5E5] px-5 py-3.5">
          <button
            type="button"
            onClick={() => onUse(weeks)}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
          >
            Usar esta base · {weeks} semanas
            <IconArrowRight className="size-4" strokeWidth={2.25} />
          </button>
        </div>
      </div>
    </div>
  )
}
