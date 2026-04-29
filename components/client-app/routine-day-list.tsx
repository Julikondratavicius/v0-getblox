'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { ClientAppRoutine } from '@/lib/supabase/clientAppRepo'

type Day = ClientAppRoutine['days'][number]

function formatSetsReps(ex: Day['sections'][number]['exercises'][number]): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return ''
}

export function RoutineDayList({ days }: { days: Day[] }) {
  const [openId, setOpenId] = useState<string | null>(days.length === 1 ? days[0].id : null)

  return (
    <div className="space-y-2">
      {days.map((day, i) => {
        const open = openId === day.id
        const totalEx = day.sections.reduce((n, s) => n + s.exercises.length, 0)
        const label = day.name || `Día ${i + 1}`

        return (
          <div key={day.id} className="overflow-hidden rounded-xl border border-[#edece7] bg-white">
            <button
              className="flex w-full items-center gap-3 px-4 py-4 text-left"
              onClick={() => setOpenId(open ? null : day.id)}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4] text-[13px] font-bold text-[#2a6b4a]">
                {i + 1}
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-bold text-[#302f2b]">{label}</p>
                <p className="mt-0.5 text-[12px] text-[#8f8e8b]">{totalEx} ejercicios</p>
              </div>
              {open
                ? <ChevronUp className="size-5 shrink-0 text-[#8f8e8b]" />
                : <ChevronDown className="size-5 shrink-0 text-[#8f8e8b]" />}
            </button>

            {open && (
              <div className="border-t border-[#edece7] px-4 pb-4">
                {day.sections.map((section) => (
                  <div key={section.id} className="mt-3">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#8f8e8b]">
                      {section.name}
                    </p>
                    <ul className="space-y-2">
                      {section.exercises.map((ex) => (
                        <li key={ex.id} className="flex items-center gap-2">
                          <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2a6b4a]" />
                          <span className="flex-1 text-[13px] font-medium text-[#302f2b]">
                            {ex.name}
                          </span>
                          {formatSetsReps(ex) && (
                            <span className="shrink-0 text-[12px] text-[#8f8e8b]">
                              {formatSetsReps(ex)}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
