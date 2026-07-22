'use client'

/**
 * Selector de tipo de planificación. "Nueva planificación" abre esta pantalla
 * y el coach elige cómo empezar: programa en blanco (editor directo), programa
 * con base de Blox AI (galería de prearmados) o testeo. Solo superadmin.
 */

import { IconChevronRight, IconLayoutList, IconSparkles, IconTargetArrow } from '@tabler/icons-react'

import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import { font } from '@/components/blox-admin/programas/ui'

export type PlanPath = 'blanco' | 'blox' | 'testeo'

type Option = {
  key: PlanPath
  label: string
  desc: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  ai?: boolean
}

const OPTIONS: Option[] = [
  {
    key: 'blanco',
    label: 'Planificación en blanco',
    desc: 'Estructura vacía: definís semanas, sesiones y contenido a tu criterio.',
    icon: IconLayoutList,
  },
  {
    key: 'blox',
    label: 'Planificación de Blox AI',
    desc: 'Bases prearmadas por disciplina, con fases y sesiones sugeridas. Las ajustás antes de crear.',
    icon: IconSparkles,
    ai: true,
  },
  {
    key: 'testeo',
    label: 'Planificación de testeo',
    desc: 'Jornada de evaluación: registrás las marcas del grupo y actualizás sus perfiles.',
    icon: IconTargetArrow,
  },
]

/** Card de camino de planificación — la usan el chooser y el empty state de la home. */
export function PlanPathCard({ option, onClick }: { option: Option; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-start gap-4 rounded-xl border border-[#E7EAE6] bg-white p-5 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
        <option.icon className="size-6" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-1.5 text-[16px] font-bold text-[#0C0E0C]">
          {option.label}
          {option.ai && <BloxAIBadge />}
          <IconChevronRight className="size-4 text-[#B4BBB2]" />
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-[#8A928C]">{option.desc}</p>
      </div>
    </button>
  )
}

export function planPathOptions(): Option[] {
  return OPTIONS
}

export function PlanificacionChooser({ onPick }: { onPick: (path: PlanPath) => void }) {
  return (
    <div className="flex w-full flex-col p-5 pb-12 md:p-6" style={font}>
      <h1 className="text-[24px] font-bold text-[#0C0E0C]">Nueva planificación</h1>
      <p className="mt-1 text-[14px] text-[#8A928C]">Elegí cómo empezar.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {OPTIONS.map((o) => (
          <PlanPathCard key={o.key} option={o} onClick={() => onPick(o.key)} />
        ))}
      </div>
    </div>
  )
}
