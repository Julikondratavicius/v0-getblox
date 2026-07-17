'use client'

/**
 * Selector de tipo de planificación. "Nueva planificación" abre esta pantalla y
 * el coach elige qué armar. Hoy: Testeo (jornada de evaluación) y Programa
 * (cohorte hacia un objetivo). Solo superadmin.
 */

import {
  IconArrowLeft,
  IconTargetArrow,
  IconCalendarStats,
  IconChevronRight,
} from '@tabler/icons-react'

import { font } from '@/components/blox-admin/programas/ui'

type Option = {
  key: 'testeo' | 'programa'
  label: string
  desc: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}

const OPTIONS: Option[] = [
  {
    key: 'testeo',
    label: 'Testeo',
    desc: 'Jornada de evaluación: medís peso, tiempos o reps de un grupo y actualizás sus marcas.',
    icon: IconTargetArrow,
  },
  {
    key: 'programa',
    label: 'Programa',
    desc: 'Preparás a un grupo hacia un objetivo con fecha: semanas, sesiones y seguimiento.',
    icon: IconCalendarStats,
  },
]

export function PlanificacionChooser({
  onCancel,
  onPickTesteo,
  onPickPrograma,
}: {
  onCancel: () => void
  onPickTesteo: () => void
  onPickPrograma: () => void
}) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6" style={font}>
      <button
        onClick={onCancel}
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#0C0E0C]"
      >
        <IconArrowLeft className="size-4" /> Cancelar
      </button>

      <h1 className="text-[22px] font-bold text-[#0C0E0C]">Nueva planificación</h1>
      <p className="mt-1 text-[14px] text-[#8A928C]">¿Qué querés armar?</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            onClick={o.key === 'testeo' ? onPickTesteo : onPickPrograma}
            className="flex items-start gap-4 rounded-xl border border-[#E7EAE6] bg-white p-5 text-left transition-colors hover:border-[#2a6b4a] hover:bg-[#FAFBFA]"
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#2a6b4a]">
              <o.icon className="size-6" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[16px] font-bold text-[#0C0E0C]">
                {o.label}
                <IconChevronRight className="size-4 text-[#B4BBB2]" />
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-[#8A928C]">{o.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
