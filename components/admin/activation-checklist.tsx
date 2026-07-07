'use client'

import { useState } from 'react'
import { IconCheck as Check } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 'alumno', label: 'Sumar alumno', hint: 'Creá tu primer perfil en Clientes.' },
  { id: 'rutina', label: 'Crear rutina', hint: 'Armá un plan en la biblioteca.' },
  { id: 'asignar', label: 'Asignar y celebrar', hint: 'Enviá la rutina y marcá el hito.' },
] as const

export function ActivationChecklist() {
  const [done, setDone] = useState<Record<string, boolean>>({})

  const toggle = (id: string) => {
    setDone((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const completed = STEPS.filter((s) => done[s.id]).length

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="font-[family-name:var(--font-general-sans)] text-base font-semibold text-slate-900">
          Checklist de activación
        </h2>
        <span className="text-xs font-medium text-slate-500">
          {completed}/{STEPS.length}
        </span>
      </div>
      <ul className="flex flex-col gap-3">
        {STEPS.map((step, index) => {
          const isDone = Boolean(done[step.id])
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => toggle(step.id)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                  isDone
                    ? 'border-[#2a6b4a]/30 bg-[#f4f9f4]'
                    : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-xs',
                    isDone
                      ? 'border-[#2a6b4a] bg-[var(--color-mint)] text-[var(--color-on-mint)]'
                      : 'border-slate-300 text-transparent'
                  )}
                  aria-hidden
                >
                  <Check className="size-3.5" strokeWidth={2.5} />
                </span>
                <span>
                  <span className="block text-sm font-medium text-slate-900">
                    {index + 1}. {step.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">{step.hint}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
