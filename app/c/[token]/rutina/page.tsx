import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'

function getSectionEmoji(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm')) return '🔥'
  if (l.includes('estiramiento') || l.includes('cool') || l.includes('flex') || l.includes('cierre')) return '🧘'
  if (l.includes('cardio')) return '❤️'
  if (l.includes('core') || l.includes('abdom')) return '🎯'
  return '💪'
}

function formatSetsReps(ex: { sets: number | null; reps: string | null; sets_reps_text: string | null }): string {
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

export default async function ClientRutinaPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getClientAppData(token)
  if (!data) notFound()

  const { routine } = data
  if (!routine) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-[16px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
        <p className="mt-2 text-[13px] text-[#8f8e8b]">
          Tu entrenador todavía no te asignó una rutina.
        </p>
      </div>
    )
  }

  const totalEx = routine.days.reduce(
    (n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0),
    0,
  )

  return (
    <div className="pb-8 pt-0">
      {/* Header verde */}
      <div className="bg-[#2a6b4a] px-5 pb-6 pt-8 text-white">
        <p className="text-[12px] font-semibold uppercase tracking-widest opacity-70">
          Tu rutina
        </p>
        <h1 className="mt-1 text-[22px] font-bold">{routine.name}</h1>
        <p className="mt-1 text-[13px] opacity-75">
          {routine.duration_weeks} semanas · {routine.days.length} días · {totalEx} ejercicios
        </p>
      </div>

      {/* Tabs de días */}
      {routine.days.length > 1 && (
        <div className="overflow-x-auto border-b border-[#edece7] bg-white">
          <div className="flex min-w-min gap-0 px-4 py-1">
            {routine.days.map((d, i) => (
              <span
                key={d.id}
                className="shrink-0 rounded-lg px-4 py-2 text-sm font-semibold text-[#302f2b]"
              >
                {d.name || `Día ${i + 1}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Contenido */}
      <div className="px-4 pt-5">
        {routine.days.map((day, di) => (
          <div key={day.id} className="mb-8">
            <h2 className="mb-4 text-[16px] font-bold text-[#302f2b]">
              {day.name || `Día ${di + 1}`}
            </h2>

            <div className="space-y-5">
              {day.sections.map((section) => (
                <div key={section.id}>
                  <div className="mb-2 flex items-center gap-1.5">
                    <span className="text-base">{getSectionEmoji(section.name)}</span>
                    <span className="text-[13px] font-bold uppercase tracking-wide text-[#5e5d5c]">
                      {section.name}
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {section.exercises.map((ex) => (
                      <li
                        key={ex.id}
                        className="rounded-xl border border-[#edece7] bg-white p-4"
                      >
                        <p className="font-semibold text-[#302f2b]">{ex.name}</p>
                        <p className="mt-0.5 text-[13px] text-[#8f8e8b]">
                          {formatSetsReps(ex)}
                          {ex.rest_seconds ? ` · ${ex.rest_seconds}s descanso` : ''}
                          {ex.rest_text && !ex.rest_seconds ? ` · ${ex.rest_text} descanso` : ''}
                        </p>
                        {ex.notes ? (
                          <p className="mt-1.5 text-[12px] leading-snug text-[#5e5d5c]">
                            {ex.notes}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* CTA sticky */}
      <div className="fixed bottom-[64px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
        <Link
          href={`/c/${token}/sesion`}
          className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
          style={{ height: 52 }}
        >
          Empezar entrenamiento
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </div>
    </div>
  )
}
