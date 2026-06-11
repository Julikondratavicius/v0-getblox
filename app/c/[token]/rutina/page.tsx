import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Play, BookOpen } from 'lucide-react'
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
      <div
        className="flex min-h-screen flex-col items-center justify-center px-6 text-center"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <div
          className="mb-4 flex size-14 items-center justify-center rounded-2xl"
          style={{ background: '#f0f9f4' }}
        >
          <BookOpen className="size-7 text-[#2a6b4a]" strokeWidth={1.5} />
        </div>
        <p className="text-[16px] font-bold text-[#302f2b]">Sin rutina asignada</p>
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
    <div
      className="pb-[100px]"
      style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <div
        className="relative overflow-hidden px-5 pb-6"
        style={{
          background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a6b4a 100%)',
          paddingTop: 'max(40px, env(safe-area-inset-top, 40px))',
        }}
      >
        {/* Decorative */}
        <div
          className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.10), transparent)' }}
        />

        <p className="relative text-[11px] font-bold uppercase tracking-widest text-[#72e0a0]">
          Mi plan
        </p>
        <h1 className="relative mt-1.5 text-[24px] font-black leading-tight text-white">
          {routine.name}
        </h1>
        <div className="relative mt-2 flex flex-wrap items-center gap-2">
          {routine.duration_weeks && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
              {routine.duration_weeks} semanas
            </span>
          )}
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
            {routine.days.length} días
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
            {totalEx} ejercicios
          </span>
        </div>
      </div>

      {/* ── Días ──────────────────────────────────────────────────────────────── */}
      <div className="px-4 pt-5">
        <RoutineDayList days={routine.days} token={token} />
      </div>

      {/* ── CTA sticky ────────────────────────────────────────────────────────── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#edece7] bg-white px-4 py-3"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto max-w-[430px]">
          <Link
            href={`/c/${token}/sesion`}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl text-[15px] font-black text-white transition-all active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #2a6b4a, #3a8b60)' }}
          >
            <Play className="size-4 fill-white" strokeWidth={0} />
            Empezar entrenamiento
          </Link>
        </div>
      </div>
    </div>
  )
}
