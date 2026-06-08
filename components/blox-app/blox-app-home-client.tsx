'use client'

import Link from 'next/link'
import { ArrowRight, Check, CalendarOff, ChevronRight, Trophy } from 'lucide-react'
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

/* ─── Estado sin coach / sin rutina asignada ──────────────────────────────── */

function CoachlessHome({ firstName }: { firstName: string }) {
  return (
    <div className="px-4 pb-6 pt-6">
      <header className="mb-8">
        <h1 className="text-[22px] font-bold leading-tight text-[#302f2b]">
          Hola, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-[#8f8e8b]">Bienvenido a Blox</p>
      </header>

      {/* Sin rutina asignada */}
      <section
        className="mb-4 rounded-xl border border-[#edece7] bg-white p-5"
        style={{ borderRadius: 12 }}
      >
        <div className="mb-3 flex items-center gap-2.5">
          <div
            className="flex size-9 items-center justify-center rounded-[9px]"
            style={{ background: '#f4f9f4' }}
          >
            <CalendarOff className="size-4 text-[#8f8e8b]" aria-hidden />
          </div>
          <p className="text-[15px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
        </div>
        <p className="text-[13px] leading-relaxed text-[#8f8e8b]">
          Todavía no tenés ninguna rutina activa. Cuando tu entrenador te asigne una, aparecerá acá.
        </p>
      </section>

      {/* Encontrá tu entrenador */}
      <a
        href="https://athletes.getblox.io/coaches"
        target="_blank"
        rel="noopener noreferrer"
        className="mb-4 flex w-full items-center gap-3 rounded-xl border bg-white px-4 py-4 transition-colors active:bg-[#fafaf8]"
        style={{ borderRadius: 12, borderColor: '#2a6b4a' }}
      >
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: '#f4f9f4' }}
        >
          <span className="text-[18px]" aria-hidden>🏋️</span>
        </div>
        <div className="flex-1 text-left">
          <p className="text-[14px] font-semibold text-[#302f2b]">Encontrá tu entrenador</p>
          <p className="mt-0.5 text-[12px] text-[#8f8e8b]">
            Coaches verificados en LATAM desde $15 USD/mes
          </p>
        </div>
        <ChevronRight className="size-4 text-[#2a6b4a]" aria-hidden />
      </a>

      {/* Mis marcas */}
      <a
        href="https://athletes.getblox.io/dashboard"
        target="_blank"
        rel="noopener noreferrer"
        className="flex w-full items-center gap-3 rounded-xl border border-[#edece7] bg-white px-4 py-4 transition-colors active:bg-[#fafaf8]"
        style={{ borderRadius: 12 }}
      >
        <div
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px]"
          style={{ background: '#f4f9f4' }}
        >
          <Trophy className="size-5 text-[#2a6b4a]" aria-hidden />
        </div>
        <div className="flex-1 text-left">
          <p className="text-[14px] font-semibold text-[#302f2b]">Mis marcas</p>
          <p className="mt-0.5 text-[12px] text-[#8f8e8b]">Registrá tus records personales</p>
        </div>
        <ChevronRight className="size-4 text-[#8f8e8b]" aria-hidden />
      </a>
    </div>
  )
}

/* ─── Home con rutina ─────────────────────────────────────────────────────── */

export function BloxAppHomeClient() {
  const firstName = DEMO_CLIENT.name.split(' ')[0]

  const today = getDayById(DEMO_TODAY_DAY_ID)
  if (!today || DEMO_COACHLESS_MODE) return <CoachlessHome firstName={firstName!} />

  const exerciseCount = today.sections.reduce((n, s) => n + s.exercises.length, 0)
  const estMin = 45

  return (
    <div className="px-4 pb-6 pt-6">
      <header className="mb-6">
        <h1 className="text-[22px] font-bold leading-tight text-[#302f2b]">
          Hola, {firstName} 👋
        </h1>
        <p className="mt-1 text-sm text-[#8f8e8b]">Tu rutina de hoy</p>
      </header>

      <section
        className="mb-8 rounded-xl border border-[#edece7] bg-white p-5"
        style={{ borderRadius: 12 }}
      >
        <h2 className="text-base font-bold text-[#302f2b]">
          {today.tabLabel} — {today.title}
        </h2>
        <p className="mt-1 text-[13px] text-[#8f8e8b]">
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
            <div
              key={short}
              className="flex flex-1 flex-col items-center gap-2"
              title={short}
            >
              <div
                className={[
                  'flex size-9 items-center justify-center rounded-full text-xs font-semibold',
                  state === 'done' && 'bg-[#2a6b4a] text-white',
                  state === 'today' && 'border-2 border-[#2a6b4a] bg-transparent text-[#2a6b4a]',
                  state === 'upcoming' && 'border border-[#edece7] bg-[#fafaf8] text-[#8f8e8b]',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {state === 'done' ? <Check className="size-4" strokeWidth={3} aria-hidden /> : short}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[13px] text-[#8f8e8b]">{DEMO_WEEK_SUMMARY}</p>
      </section>

      <p className="text-sm font-semibold text-[#302f2b]">🔥 Racha: {DEMO_STREAK_DAYS} días seguidos</p>
      <p className="mt-4 text-[13px] text-[#8f8e8b]">
        Rutina: {DEMO_ROUTINE_META.name} · {DEMO_ROUTINE_META.trainerName}
      </p>
    </div>
  )
}
