'use client'

import Link from 'next/link'
import { IconChevronRight, IconLayoutGrid } from '@tabler/icons-react'

import { VERTICALS } from '@/lib/blox-admin/program-templates'
import { font } from '@/components/blox-admin/programas/ui'

export function PlanificacionManualTipo() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col p-5 pb-12 md:p-6" style={font}>
      <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#2a6b4a]">
        Planificación manual
      </p>
      <h1 className="mt-1 text-[26px] font-bold tracking-[-0.02em] text-[#0C0E0C]">
        ¿Qué tipo de trabajo vas a planificar?
      </h1>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#667069]">
        Esto define el lenguaje, las duraciones sugeridas y los eventos disponibles. La agenda se
        abre vacía para que la armes con tu método.
      </p>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {VERTICALS.map((vertical) => (
          <Link
            key={vertical.id}
            href={`?vista=editor&tipo=${vertical.id}`}
            data-testid={`manual-type-${vertical.id}`}
            className="group flex min-h-32 items-start gap-3 rounded-2xl border border-[#E7EAE6] bg-white p-4 text-left transition-[border-color,background-color,transform] hover:border-[#9DB9A8] hover:bg-[#FBFDFB] active:scale-[0.99]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eef7f1] text-[#2a6b4a]">
              <IconLayoutGrid className="size-5" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-[#0C0E0C]">{vertical.label}</span>
              <span className="mt-1 block text-[13px] leading-relaxed text-[#667069]">
                {vertical.description}
              </span>
              <span className="mt-2 block text-[11px] font-bold uppercase tracking-wide text-[#8A928C]">
                Sugerencia: {vertical.defaultWeeks} semanas
              </span>
            </span>
            <IconChevronRight className="mt-2 size-5 shrink-0 text-[#B4BBB2] transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  )
}
