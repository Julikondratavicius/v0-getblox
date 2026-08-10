'use client'

import { useState } from 'react'
import {
  DEMO_ROUTINE_DAYS,
  DEMO_ROUTINE_META,
  exerciseMetaLine,
} from '@/lib/blox-app/demo-data'
import { cn } from '@/lib/utils'

export function BloxAppRoutineClient() {
  const [activeIndex, setActiveIndex] = useState(0)
  const day = DEMO_ROUTINE_DAYS[activeIndex]
  if (!day) return null

  return (
    <div className="px-4 pb-6 pt-6">
      <header className="mb-5">
        <h1 className="text-xl font-bold text-[#0A0A0A]">{DEMO_ROUTINE_META.name}</h1>
        <p className="mt-1 text-sm text-[#525252]">
          Asignada por {DEMO_ROUTINE_META.trainerName}
        </p>
        <p className="mt-0.5 text-sm text-[#525252]">
          Semana {DEMO_ROUTINE_META.weekCurrent} de {DEMO_ROUTINE_META.weekTotal}
        </p>
      </header>

      <div className="-mx-4 mb-6 overflow-x-auto px-4">
        <div className="flex min-w-min gap-2 border-b border-[#E5E5E5]" role="tablist" aria-label="Días de la rutina">
          {DEMO_ROUTINE_DAYS.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setActiveIndex(i)}
              role="tab"
              aria-selected={i === activeIndex}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-semibold transition-colors',
                i === activeIndex
                  ? 'border-[#2a6b4a] text-[#2a6b4a]'
                  : 'border-transparent text-[#525252]',
              )}
            >
              {d.tabLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-8">
        <h2 className="text-lg font-bold text-[#0A0A0A]">
          {day.tabLabel} — {day.title}
        </h2>
        {day.sections.map((section) => (
          <section key={section.name}>
            <h3 className="mb-3 text-[15px] font-bold text-[#0A0A0A]">{section.name}</h3>
            <ul className="space-y-3">
              {section.exercises.map((ex) => (
                <li
                  key={ex.id}
                  className="rounded-xl border border-[#E5E5E5] bg-white p-4"
                  style={{ borderRadius: 12 }}
                >
                  <p className="font-semibold text-[#0A0A0A]">{ex.name}</p>
                  <p className="mt-1 text-[13px] text-[#525252]">{exerciseMetaLine(ex)}</p>
                  {ex.notes ? (
                    <p className="mt-2 text-[13px] leading-snug text-[#525252]">{ex.notes}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
