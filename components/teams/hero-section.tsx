import { Users, HeartPulse, CircleAlert, Activity } from 'lucide-react'
import { GlassCard } from './ui/glass-card'
import { SectionLabel } from './ui/section-label'
import { StatusChip, type StatusTone } from './ui/status-chip'
import { Reveal } from './ui/reveal'
import { RequestAccessButton } from './ui/request-access-button'
import { BloxButton } from './ui/blox-button'

const ROSTER: { initials: string; name: string; tone: StatusTone; label: string }[] = [
  { initials: 'MP', name: 'Martín Pereyra', tone: 'available', label: 'Disponible' },
  { initials: 'LF', name: 'Lucía Ferrari', tone: 'recovery', label: 'Recuperación' },
  { initials: 'TG', name: 'Tomás Giménez', tone: 'signal', label: 'Molestia' },
  { initials: 'CN', name: 'Camila Núñez', tone: 'available', label: 'Disponible' },
]

export function HeroSection() {
  return (
    <header className="relative z-[1] px-5 pb-20 pt-32 sm:px-8 sm:pb-28 sm:pt-36">
      <div
        className="mx-auto grid w-full items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12"
        style={{ maxWidth: 'var(--teams-container)' }}
      >
        {/* Texto */}
        <div className="max-w-[620px]">
          <Reveal>
            <SectionLabel>Blox Teams</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h1">
            <span className="mt-6 block text-[38px] font-semibold leading-[1.05] tracking-[-0.02em] text-white sm:text-[54px] lg:text-[62px]">
              Cuidá mejor a tus atletas con{' '}
              <span className="text-[var(--blox-mint)]">más contexto.</span>
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mt-6 block max-w-[520px] text-[16px] leading-[1.65] text-white/70 sm:text-[18px]">
              Blox ayuda a clubes, equipos y staffs deportivos a ordenar el seguimiento,
              la disponibilidad, las señales y la comunicación del plantel en un solo lugar.
            </span>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <RequestAccessButton size="lg" />
              <BloxButton href="#como-funciona" variant="secondary" size="lg">
                Ver cómo funciona
              </BloxButton>
            </div>
          </Reveal>
        </div>

        {/* Mockup del plantel */}
        <Reveal delay={0.14} className="relative">
          <div
            className="pointer-events-none absolute -inset-6 -z-10 rounded-full opacity-70 blur-3xl"
            style={{ background: 'radial-gradient(closest-side, rgba(147,193,156,0.16), transparent)' }}
            aria-hidden
          />
          <GlassCard className="p-5 shadow-[0_32px_80px_rgba(0,0,0,0.45)] sm:p-6">
            {/* Header del panel */}
            <div className="flex items-center justify-between border-b border-[var(--blox-border)] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-[rgba(147,193,156,0.12)] text-[var(--blox-mint)]">
                  <Users className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-white">Plantel · Primera</p>
                  <p className="text-[11px] text-white/50">Hoy · previo al entrenamiento</p>
                </div>
              </div>
              <StatusChip tone="available">87% disponible</StatusChip>
            </div>

            {/* Métricas */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-[var(--teams-radius-sm)] border border-[rgba(147,193,156,0.20)] bg-[rgba(147,193,156,0.07)] px-3 py-2.5">
                <div className="flex items-center gap-1 text-[var(--blox-soft-mint)]">
                  <Activity className="size-3.5" aria-hidden />
                  <span className="text-[10.5px] font-medium uppercase tracking-wide">Disponibles</span>
                </div>
                <p className="mt-1 text-[18px] font-semibold leading-none text-white">24</p>
              </div>
              <div className="rounded-[var(--teams-radius-sm)] border border-[var(--blox-border)] bg-[rgba(255,255,255,0.02)] px-3 py-2.5">
                <div className="flex items-center gap-1 text-white/55">
                  <HeartPulse className="size-3.5" aria-hidden />
                  <span className="text-[10.5px] font-medium uppercase tracking-wide">Ausencias</span>
                </div>
                <p className="mt-1 text-[18px] font-semibold leading-none text-white">2</p>
              </div>
              <div className="rounded-[var(--teams-radius-sm)] border border-[rgba(242,200,121,0.22)] bg-[rgba(242,200,121,0.07)] px-3 py-2.5">
                <div className="flex items-center gap-1 text-[#F6D89E]">
                  <CircleAlert className="size-3.5" aria-hidden />
                  <span className="text-[10.5px] font-medium uppercase tracking-wide">Señales</span>
                </div>
                <p className="mt-1 text-[18px] font-semibold leading-none text-white">1</p>
              </div>
            </div>

            {/* Roster */}
            <div className="mt-3 space-y-1.5">
              {ROSTER.map((r) => (
                <div
                  key={r.name}
                  className="flex items-center justify-between rounded-xl border border-[var(--blox-border)] bg-[rgba(255,255,255,0.02)] px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-7 items-center justify-center rounded-full bg-[rgba(147,193,156,0.12)] text-[10px] font-bold text-[var(--blox-soft-mint)]">
                      {r.initials}
                    </span>
                    <span className="text-[13px] font-medium text-white">{r.name}</span>
                  </div>
                  <StatusChip tone={r.tone}>{r.label}</StatusChip>
                </div>
              ))}
            </div>
          </GlassCard>
        </Reveal>
      </div>
    </header>
  )
}
