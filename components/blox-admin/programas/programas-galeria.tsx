'use client'

/**
 * ProgramasGaleria — programas prearmados por Blox AI.
 * Mismo patrón que las plantillas de rutinas: ver qué incluye cada base
 * (detalle rico) antes de usarla. Elegir una card lleva al editor con el
 * esqueleto ya cargado; el coach ajusta todo antes de crear.
 */

import * as React from 'react'
import { IconArrowRight, IconCalendarStats, IconInfoCircle } from '@tabler/icons-react'

import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import { VERTICALS, type VerticalDefinition } from '@/lib/blox-admin/program-templates'
import { font } from './ui'
import { BaseDetalleModal } from './base-detalle-modal'

export function ProgramasGaleria({
  onUse,
}: {
  /** El coach eligió una base y duración: abrir el editor pre-cargado. */
  onUse: (vertical: VerticalDefinition['id'], weeks: number) => void
}) {
  const [preview, setPreview] = React.useState<VerticalDefinition | null>(null)

  return (
    <div className="flex w-full flex-col gap-4 p-5 pb-12 md:p-6" style={font}>
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-bold text-[#0A0A0A]">Programas de Blox AI</h1>
          <BloxAIBadge />
        </div>
        <p className="mt-1 text-[13px] text-[#525252]">
          Bases prearmadas por disciplina. Revisá qué incluye cada una antes de usarla: fases,
          semanas y sesiones se ajustan libremente en el editor.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {VERTICALS.map((v) => (
          <BaseCard
            key={v.id}
            def={v}
            onPreview={() => setPreview(v)}
            onUse={() => onUse(v.id, v.defaultWeeks)}
          />
        ))}
      </div>

      {preview && (
        <BaseDetalleModal
          def={preview}
          onClose={() => setPreview(null)}
          onUse={(weeks) => {
            setPreview(null)
            onUse(preview.id, weeks)
          }}
        />
      )}
    </div>
  )
}

function BaseCard({
  def,
  onPreview,
  onUse,
}: {
  def: VerticalDefinition
  onPreview: () => void
  onUse: () => void
}) {
  const included = def.weeklyPattern.slice(0, 3).map((s) => s.title)
  return (
    <div className="flex flex-col rounded-xl border border-[#E5E5E5] bg-white p-4 transition-[border-color] hover:border-[#cfd8cf]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[15px] font-bold leading-snug text-[#0A0A0A]">{def.label}</p>
        <BloxAIBadge />
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-[#525252]">{def.description}</p>

      <div className="mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-[#525252]">
        <IconCalendarStats className="size-4 text-[#2a6b4a]" strokeWidth={2} />
        {def.defaultWeeks} semanas · {def.weeklyPattern.length} sesiones por semana
      </div>

      <div className="mt-2.5 rounded-lg bg-[#FAFAFA] p-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-[#737373]">Incluye</p>
        <p className="mt-1 text-[12px] leading-relaxed text-[#525252]">{included.join(' · ')}</p>
      </div>

      <div className="mt-auto flex gap-2 pt-3.5">
        <button
          type="button"
          onClick={onPreview}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5E5E5] bg-white text-[13px] font-bold text-[#0A0A0A] transition-colors hover:bg-[#FAFAFA]"
        >
          <IconInfoCircle className="size-4" strokeWidth={2} />
          Ver detalle
        </button>
        <button
          type="button"
          onClick={onUse}
          className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--admin-btn)] text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98]"
        >
          Usar esta base
          <IconArrowRight className="size-4" strokeWidth={2.25} />
        </button>
      </div>
    </div>
  )
}
