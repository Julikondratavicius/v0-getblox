import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'
import { RoutineDayList } from '@/components/client-app/routine-day-list'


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

      {/* Días como cards accordion */}
      <div className="px-4 pt-5 pb-[80px]">
        <RoutineDayList days={routine.days} />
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
