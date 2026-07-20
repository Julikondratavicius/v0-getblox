'use client'

/**
 * PlanPreview — preview compacto de un plan de programa (semanas + sesiones).
 * Lo consumen el modal de detalle de una base de Blox AI y el editor de
 * programa. Recibe el plan ya generado (buildProgramPlan) o armado a mano.
 */

import { cn } from '@/lib/utils'
import { phaseLabel, type PlannedWeek } from '@/lib/blox-admin/program-templates'
import { IntensityDot, SessionTypeIcon, phaseMeta } from './ui'

export function PlanPreview({
  plan,
  className,
  maxHeightClass = 'max-h-[300px]',
}: {
  plan: PlannedWeek[]
  className?: string
  maxHeightClass?: string
}) {
  return (
    <div
      className={cn(
        'space-y-2 overflow-auto rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] p-3',
        maxHeightClass,
        className,
      )}
    >
      {plan.map((week) => (
        <div key={week.week_index} className="rounded-lg border border-[#E7EAE6] bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-[#0C0E0C]">Semana {week.week_index}</p>
            <span
              className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', phaseMeta(week.phase).className)}
            >
              {phaseLabel(week.phase)}
            </span>
          </div>
          {week.focus && <p className="mt-1 text-[12px] text-[#667069]">{week.focus}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {week.sessions.map((s, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FAFBF8] px-2 py-1 text-[11px] font-semibold text-[#667069] ring-1 ring-[#E7EAE6]"
              >
                <IntensityDot intensity={s.intensity} />
                <SessionTypeIcon type={s.session_type} className="size-3" />
                {s.title}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
