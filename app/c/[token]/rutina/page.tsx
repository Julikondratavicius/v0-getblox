import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  IconArrowRight as ArrowRight,
  IconBarbell as Dumbbell,
  IconBook as BookOpen,
  IconCalendarMonth as CalendarDays,
  IconPlayerPlay as Play,
  IconStack2 as Layers,
} from '@tabler/icons-react'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'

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
    (count, day) => count + day.sections.reduce((sum, section) => sum + section.exercises.length, 0),
    0,
  )
  const totalBlocks = routine.days.reduce((count, day) => count + day.sections.length, 0)
  const singleDay = routine.days.length === 1 ? routine.days[0] : null
  const sessionHref = singleDay ? `/c/${token}/sesion?dia=0` : `/c/${token}/sesion`

  const stats = [
    {
      label: 'Duración',
      value: `${routine.duration_weeks} ${routine.duration_weeks === 1 ? 'semana' : 'semanas'}`,
      Icon: CalendarDays,
    },
    {
      label: 'Días',
      value: `${routine.days.length} ${routine.days.length === 1 ? 'día' : 'días'}`,
      Icon: CalendarDays,
    },
    {
      label: 'Ejercicios',
      value: String(totalEx),
      Icon: Dumbbell,
    },
    {
      label: 'Bloques',
      value: String(totalBlocks),
      Icon: Layers,
    },
  ]

  return (
    <div
      className="px-4 pb-8"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      <header style={{ paddingTop: 'max(28px, env(safe-area-inset-top, 28px))' }}>
        <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-accent-fg)">
          Mi plan
        </p>
      </header>

      <section className="mt-4 overflow-hidden rounded-[20px] border border-(color:--app-border-3) bg-(--app-surface) shadow-sm">
        <div
          className="relative overflow-hidden px-5 pb-6 pt-5"
          style={{ background: 'linear-gradient(145deg, #183625 0%, #10251a 100%)' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-14 size-40 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.16), transparent 68%)' }}
          />
          <p className="relative text-[10px] font-bold uppercase tracking-[0.18em] text-[#72e0a0]">
            Rutina activa
          </p>
          <h1 className="relative mt-2 text-[25px] font-black leading-[1.08] tracking-[-0.02em] text-white">
            {routine.name}
          </h1>
          <div className="relative mt-3 flex items-center gap-2 text-[13px] font-semibold text-white/65">
            <CalendarDays className="size-4 shrink-0 text-[#72e0a0]" strokeWidth={1.8} />
            <span className="truncate">
              {singleDay?.name || `${routine.days.length} entrenamientos para elegir`}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-(--app-border)">
          {stats.map(({ label, value, Icon }) => (
            <div key={label} className="flex items-center gap-3 bg-(--app-surface) px-4 py-4">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-(--app-accent-soft)">
                <Icon className="size-4 text-(color:--app-accent-fg)" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-(color:--app-text-faint)">
                  {label}
                </p>
                <p className="mt-0.5 truncate text-[14px] font-black text-(color:--app-text)">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4">
          <Link
            href={sessionHref}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-black text-(color:--app-btn-fg) transition-transform duration-150 active:scale-[0.97]"
            style={{ background: 'var(--app-btn)' }}
          >
            <Play className="size-4 fill-current" strokeWidth={0} />
            {singleDay ? 'Comenzar entrenamiento' : 'Elegir entrenamiento'}
            <ArrowRight className="size-4" strokeWidth={2.2} />
          </Link>
        </div>
      </section>
    </div>
  )
}
