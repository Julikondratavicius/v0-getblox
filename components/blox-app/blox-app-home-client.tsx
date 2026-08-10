'use client'

import Link from 'next/link'
import { IconArrowRight as ArrowRight, IconCheck as Check } from '@tabler/icons-react'
import {
  DEMO_CLIENT,
  DEMO_COACHLESS_MODE,
  DEMO_ROUTINE_META,
  DEMO_STREAK_DAYS,
  DEMO_TODAY_DAY_ID,
  DEMO_WEEK_CIRCLES,
  DEMO_WEEK_SUMMARY,
  getDayById,
} from '@/lib/blox-app/demo-data'

function CoachlessHome({ firstName }: { firstName: string }) {
  return (
    <div className="px-4 pb-6 pt-6">
      <header className="mb-8">
        <h1 className="text-[22px] font-bold leading-tight text-[#0A0A0A]">
          Hola, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-[#525252]">Bienvenido a Blox</p>
      </header>

      <section
        className="mb-4 rounded-xl border border-[#E5E5E5] bg-white p-5"
        style={{ borderRadius: 12 }}
      >
        <p className="text-[15px] font-semibold text-[#0A0A0A]">Sin rutina asignada</p>
        <p className="mt-2 text-[13px] leading-relaxed text-[#525252]">
          Todavía no tenés ninguna rutina activa. Cuando tu entrenador te asigne una, aparecerá acá.
        </p>
      </section>

      <section
        className="rounded-xl border bg-white px-4 py-4"
        style={{ borderRadius: 12, borderColor: '#2a6b4a' }}
      >
        <p className="text-[14px] font-semibold text-[#0A0A0A]">¿Todavía no tenés entrenador?</p>
        <p className="mt-1 text-[13px] text-[#525252]">
          Próximamente vas a poder explorar el marketplace de coaches verificados de Blox.
        </p>
      </section>
    </div>
  )
}

export function BloxAppHomeClient() {
  const firstName = DEMO_CLIENT.name.split(' ')[0]

  const today = getDayById(DEMO_TODAY_DAY_ID)
  if (!today || DEMO_COACHLESS_MODE) return <CoachlessHome firstName={firstName!} />

  const exerciseCount = today.sections.reduce((n, s) => n + s.exercises.length, 0)
  const estMin = 45

  return (
    <div className="px-4 pb-6 pt-6">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold leading-tight text-[#0A0A0A]">
          Hola, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-[#525252]">Tu rutina de hoy</p>
      </header>

      <section
        className="mb-8 rounded-xl border border-[#E5E5E5] bg-white p-5"
        style={{ borderRadius: 12 }}
      >
        <h2 className="text-base font-bold text-[#0A0A0A]">
          {today.tabLabel} — {today.title}
        </h2>
        <p className="mt-1 text-[13px] text-[#525252]">
          {exerciseCount} ejercicios · ~{estMin} min
        </p>
        <Link
          href="/blox/app/sesion"
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[#2a6b4a] text-base font-semibold text-white transition-colors hover:bg-[#235a3e]"
        >
          Empezar sesión
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </section>

      <section className="mb-6">
        <div className="flex justify-between gap-1">
          {DEMO_WEEK_CIRCLES.map(({ short, state }) => (
            <div key={short} className="flex flex-1 flex-col items-center gap-2">
              <div
                className={[
                  'flex size-9 items-center justify-center rounded-full text-xs font-semibold',
                  state === 'done' && 'bg-[#2a6b4a] text-white',
                  state === 'today' && 'border-2 border-[#2a6b4a] bg-transparent text-[#2a6b4a]',
                  state === 'upcoming' && 'border border-[#E5E5E5] bg-[#FAFAFA] text-[#525252]',
                ].filter(Boolean).join(' ')}
              >
                {state === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden /> : short}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[13px] text-[#525252]">{DEMO_WEEK_SUMMARY}</p>
      </section>

      <p className="text-sm font-semibold text-[#0A0A0A]">🔥 Racha: {DEMO_STREAK_DAYS} días seguidos</p>
      <p className="mt-4 text-[13px] text-[#525252]">
        Rutina: {DEMO_ROUTINE_META.name} · {DEMO_ROUTINE_META.trainerName}
      </p>
    </div>
  )
}
