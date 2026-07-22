import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CalendarDays, ChartNoAxesCombined, ShieldCheck, UsersRound } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { TeamsLogo } from './ui/teams-logo'
import { Reveal } from './ui/reveal'

const ALLIANCE_ACCESS = [
  { icon: UsersRound, label: 'Plantel y divisiones' },
  { icon: CalendarDays, label: 'Calendario y rutinas' },
  { icon: ChartNoAxesCombined, label: 'Disponibilidad y carga' },
  { icon: ShieldCheck, label: 'Staff con permisos' },
] as const

export function PartnersSection() {
  return (
    <Section id="partners" className="border-t border-[var(--blox-border)]">
      <div className="grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-16">
        <div>
          <Reveal>
            <SectionLabel>Una alianza que ya está en cancha</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block max-w-[650px] text-[34px] font-medium leading-[1.06] tracking-[-0.04em] text-white sm:text-[46px] lg:text-[54px]">
              De un club nacido para jugar entre amigos a una{' '}
              <span className="text-[var(--blox-mint)]">comunidad conectada.</span>
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mt-6 block max-w-[590px] text-[16px] leading-[1.7] text-white/60 sm:text-[17px]">
              Club Los Caranchos nació en Rosario en 1941 alrededor del rugby y el esfuerzo colectivo.
              Hoy BLOX acompaña a su Plantel Superior para ordenar el trabajo entre Primera, Reserva,
              Pre-reserva y cuerpo técnico.
            </span>
          </Reveal>
          <Reveal delay={0.16}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/partners#alianza-caranchos"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] px-6 py-3 text-[14px] font-semibold text-[var(--blox-deep)] transition-[background-color,transform] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97]"
              >
                Conocer la alianza
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/partners#sumarte"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.025] px-6 py-3 text-[14px] font-semibold text-white transition-[border-color,background-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.05] active:scale-[0.97]"
              >
                Sumar mi marca
              </Link>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <article className="partners-card relative overflow-hidden rounded-[30px] border border-[rgba(90,228,147,0.18)] bg-[linear-gradient(145deg,rgba(90,228,147,0.075),rgba(255,255,255,0.018)_46%,rgba(7,14,9,0.72))] p-5 shadow-[0_28px_90px_rgba(0,0,0,0.28)] sm:p-7">
            <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full border border-[rgba(90,228,147,0.10)]" aria-hidden />
            <div className="pointer-events-none absolute -bottom-28 -left-20 size-80 rounded-full bg-[radial-gradient(circle,rgba(90,228,147,0.09),transparent_70%)]" aria-hidden />

            <div className="relative flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(90,228,147,0.24)] bg-[rgba(90,228,147,0.08)] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--blox-mint)] sm:text-[10px]">
                <span className="size-1.5 rounded-full bg-[var(--blox-mint)] shadow-[0_0_14px_rgba(90,228,147,0.75)]" aria-hidden />
                Alianza activa
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-white/32 sm:text-[10px]">
                Rosario, Santa Fe
              </span>
            </div>

            <div className="relative mt-8 flex items-center justify-center gap-5 sm:gap-8">
              <TeamsLogo href="/" widthPx={116} className="pointer-events-auto" />
              <span className="text-[26px] font-light text-white/18" aria-hidden>×</span>
              <div className="flex size-[112px] items-center justify-center rounded-[26px] border border-white/10 bg-[#f7f8f3] p-3 shadow-[0_18px_45px_rgba(0,0,0,0.24)] sm:size-[136px] sm:p-4">
                <Image
                  src="/partners/club-los-caranchos.png"
                  alt="Escudo de Club Los Caranchos"
                  width={527}
                  height={693}
                  className="h-full w-auto object-contain mix-blend-multiply"
                />
              </div>
            </div>

            <div className="relative mt-8 border-t border-white/[0.09] pt-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[19px] font-semibold tracking-[-0.02em] text-white">
                    Plantel Superior de Rugby
                  </p>
                  <p className="mt-1 text-[12px] text-white/42">Primera · Reserva · Pre-reserva</p>
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-[var(--blox-mint)]">
                  Activo con BLOX
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5">
                {ALLIANCE_ACCESS.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex min-h-12 items-center gap-2.5 rounded-xl border border-white/[0.07] bg-black/10 px-3 py-2.5 text-[11px] font-semibold text-white/58 sm:text-[12px]"
                  >
                    <Icon className="size-3.5 shrink-0 text-[var(--blox-mint)]" aria-hidden />
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </article>
        </Reveal>
      </div>
    </Section>
  )
}
