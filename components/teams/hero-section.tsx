import { Check, TrendingUp, ArrowDown } from 'lucide-react'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'
import { AccessButton } from './ui/access-button'
import { BloxButton } from './ui/blox-button'

export function HeroSection() {
  return (
    <header className="relative z-[1] overflow-hidden px-5 pb-24 pt-32 sm:px-8 sm:pb-28 sm:pt-36">
      <div
        className="mx-auto grid w-full items-center gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12"
        style={{ maxWidth: 'var(--teams-container)' }}
      >
        {/* Texto */}
        <div className="max-w-[640px]">
          <Reveal>
            <SectionLabel>Sistema de performance y cuidado</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h1">
            <span className="mt-6 block text-[42px] font-medium leading-[1.03] tracking-[-0.04em] text-white sm:text-[58px] lg:text-[68px]">
              El rendimiento empieza por{' '}
              <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
                el cuidado.
              </span>
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mt-7 block max-w-[560px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[19px]">
              Conectá el seguimiento de tus atletas, el trabajo de tu cuerpo técnico y la
              gestión de tu espacio en un solo ecosistema. Menos planillas, menos WhatsApp
              — más tiempo para lo que realmente importa: tu gente.
            </span>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <AccessButton size="lg">Empezar ahora</AccessButton>
              <BloxButton href="#ecosistema" variant="secondary" size="lg">
                Ver cómo funciona
                <ArrowDown className="size-4" strokeWidth={2} aria-hidden />
              </BloxButton>
            </div>
          </Reveal>
        </div>

        {/* Visual — panel de progreso + nodos glass flotantes */}
        <Reveal delay={0.14} className="relative">
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[460px] w-[460px] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-70 blur-3xl"
            style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.18), transparent)' }}
            aria-hidden
          />
          <div className="relative mx-auto min-h-[380px] w-full max-w-[440px] sm:min-h-[420px]">
            {/* Panel principal: progreso ascendente */}
            <div className="teams-float rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface-2)] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.5)] backdrop-blur-md">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-white">Progreso de Sofía M.</p>
                  <p className="text-[11px] text-white/45">Últimas 6 semanas</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(90,228,147,0.12)] px-2.5 py-1 text-[11px] font-semibold text-[var(--blox-mint)]">
                  <TrendingUp className="size-3.5" strokeWidth={2} aria-hidden />
                  +18%
                </span>
              </div>
              <svg viewBox="0 0 300 120" className="mt-4 w-full" role="img" aria-label="Gráfico de progreso ascendente">
                <defs>
                  <linearGradient id="heroArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(90,228,147,0.35)" />
                    <stop offset="100%" stopColor="rgba(90,228,147,0)" />
                  </linearGradient>
                </defs>
                <path d="M0,100 L50,88 L100,92 L150,64 L200,52 L250,30 L300,14 L300,120 L0,120 Z" fill="url(#heroArea)" />
                <path
                  d="M0,100 L50,88 L100,92 L150,64 L200,52 L250,30 L300,14"
                  fill="none"
                  stroke="var(--blox-mint)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="300" cy="14" r="4" fill="var(--blox-mint)" />
              </svg>
            </div>

            {/* Nodo flotante: entrenamiento completado */}
            <div
              className="teams-float absolute -left-3 top-[42%] flex items-center gap-2.5 rounded-2xl border border-[var(--blox-border)] bg-[rgba(12,14,11,0.72)] px-3.5 py-2.5 backdrop-blur-md sm:-left-6"
              style={{ animationDelay: '1.4s' }}
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
                <Check className="size-4" strokeWidth={2.5} aria-hidden />
              </span>
              <span className="text-[12.5px] font-medium text-white">Entrenamiento completado</span>
            </div>

            {/* Nodo flotante: récord alcanzado */}
            <div
              className="teams-float absolute -right-2 bottom-4 flex items-center gap-2.5 rounded-2xl border border-[rgba(90,228,147,0.28)] bg-[rgba(12,14,11,0.72)] px-3.5 py-2.5 shadow-[0_0_36px_-10px_rgba(90,228,147,0.5)] backdrop-blur-md sm:-right-5"
              style={{ animationDelay: '0.7s' }}
            >
              <span className="flex size-8 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
                <TrendingUp className="size-4" strokeWidth={2.2} aria-hidden />
              </span>
              <span className="text-[12.5px] font-medium text-white">Récord alcanzado</span>
            </div>
          </div>
        </Reveal>
      </div>
    </header>
  )
}
