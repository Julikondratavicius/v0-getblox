import { notFound } from 'next/navigation'
import Link from 'next/link'
import { IconPlayerPlay as Play, IconBook as BookOpen } from '@tabler/icons-react'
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
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        <div
          className="mb-4 flex size-14 items-center justify-center rounded-lg"
          style={{ background: 'var(--app-accent-soft)' }}
        >
          <BookOpen className="size-7 text-(color:--app-accent-fg)" strokeWidth={1.5} />
        </div>
        <p className="text-[16px] font-bold text-(color:--app-text)">Sin rutina asignada</p>
        <p className="mt-2 text-[13px] text-(color:--app-text-muted)">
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
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* ── Header (light) ──────────────────────────────────────────────────── */}
      <div
        className="px-5 pb-6"
        style={{ paddingTop: 'max(28px, env(safe-area-inset-top, 28px))' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-accent-fg)">
          Mi plan
        </p>
        <h1 className="mt-1.5 text-[24px] font-black leading-tight text-(color:--app-text)">
          {routine.name}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {routine.duration_weeks && (
            <span className="rounded-full border border-(color:--app-border) bg-(--app-surface) px-2.5 py-0.5 text-[11px] font-semibold text-(color:--app-text-soft)">
              {routine.duration_weeks} semanas
            </span>
          )}
          <span className="rounded-full border border-(color:--app-border) bg-(--app-surface) px-2.5 py-0.5 text-[11px] font-semibold text-(color:--app-text-soft)">
            {routine.days.length} días
          </span>
          <span className="rounded-full border border-(color:--app-border) bg-(--app-surface) px-2.5 py-0.5 text-[11px] font-semibold text-(color:--app-text-soft)">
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
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-(color:--app-border) bg-(--app-surface) px-4 py-3"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto max-w-[430px]">
          <Link
            href={`/c/${token}/sesion`}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-xl text-[15px] font-black text-white transition-all active:scale-[0.98]"
            style={{ background: '#1a3829' }}
          >
            <Play className="size-4 fill-white" strokeWidth={0} />
            Empezar entrenamiento
          </Link>
        </div>
      </div>
    </div>
  )
}
