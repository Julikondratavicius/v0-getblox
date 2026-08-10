'use client'

/**
 * Selector de tipo de planificación. Es una ruta liviana y navegable con links
 * reales: no depende de que hayan terminado las consultas de Programas.
 */

import Link from 'next/link'
import { IconChevronRight, IconLayoutList, IconSparkles, IconTargetArrow } from '@tabler/icons-react'

import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import { font } from '@/components/blox-admin/programas/ui'

export type PlanPath = 'blanco' | 'blox' | 'testeo'

type Option = {
  key: PlanPath
  label: string
  eyebrow: string
  desc: string
  href: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  ai?: boolean
}

const OPTIONS: Option[] = [
  {
    key: 'blanco',
    label: 'Empezar en blanco',
    eyebrow: 'Manual',
    desc: 'Elegís el tipo de trabajo y armás semanas, sesiones y contenidos desde cero.',
    href: '?vista=manual',
    icon: IconLayoutList,
  },
  {
    key: 'blox',
    label: 'Usar una base de Blox AI',
    eyebrow: 'Más rápido',
    desc: 'Partís de una estructura por disciplina y la ajustás con tu criterio antes de crear.',
    href: '?vista=galeria',
    icon: IconSparkles,
    ai: true,
  },
  {
    key: 'testeo',
    label: 'Crear un testeo',
    eyebrow: 'Evaluación',
    desc: 'Prepará una jornada de medición, asigná atletas y registrá sus resultados.',
    href: '?vista=testeos&modo=nuevo',
    icon: IconTargetArrow,
  },
]

export function PlanPathCard({ option }: { option: Option }) {
  return (
    <Link
      href={option.href}
      data-testid={`planning-path-${option.key}`}
      className="group flex min-h-40 items-start gap-4 rounded-2xl border border-[#E5E5E5] bg-white p-5 text-left transition-[border-color,background-color,transform] hover:border-[#9DB9A8] hover:bg-[#FBFDFB] active:scale-[0.99]"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#eef7f1] text-[#2a6b4a]">
        <option.icon className="size-6" strokeWidth={2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#7B857E]">
            {option.eyebrow}
          </span>
          {option.ai && <BloxAIBadge />}
        </div>
        <p className="mt-1 text-[16px] font-bold text-[#0A0A0A]">{option.label}</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#525252]">{option.desc}</p>
      </div>
      <IconChevronRight className="mt-3 size-5 shrink-0 text-[#B4BBB2] transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

export function planPathOptions(): Option[] {
  return OPTIONS
}

export function PlanificacionChooser() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col p-5 pb-12 md:p-6" style={font}>
      <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#2a6b4a]">Nuevo</p>
      <h1 className="mt-1 text-[26px] font-bold tracking-[-0.02em] text-[#0A0A0A]">
        ¿Qué querés planificar?
      </h1>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#525252]">
        Elegí el punto de partida. Siempre vas a poder ajustar la estructura y los atletas antes de
        crearla.
      </p>

      <div className="mt-7 grid gap-3 md:grid-cols-3">
        {OPTIONS.map((option) => (
          <PlanPathCard key={option.key} option={option} />
        ))}
      </div>
    </div>
  )
}
