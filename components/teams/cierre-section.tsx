import { Section } from './ui/section'
import { Reveal } from './ui/reveal'
import { AccessButton } from './ui/access-button'

export function CierreSection() {
  return (
    <Section id="cierre" className="relative border-t border-[var(--blox-border)]">
      <div
        className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[380px] w-[620px] max-w-[92vw] -translate-x-1/2 rounded-full opacity-60 blur-[120px]"
        style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.16), transparent)' }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-[760px] text-center">
        <Reveal as="h2">
          <span className="block text-[34px] font-medium leading-[1.08] tracking-[-0.035em] text-white sm:text-[52px] lg:text-[60px]">
            Llevá tu comunidad al{' '}
            <span className="text-[var(--blox-mint)]">siguiente nivel.</span>
          </span>
        </Reveal>
        <Reveal delay={0.08} as="p">
          <span className="mx-auto mt-6 block max-w-[600px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[18.5px]">
            Unite a los líderes, profes y directores que ya cuidan el rendimiento y el
            bienestar de su gente con el ecosistema más completo del mercado.
          </span>
        </Reveal>
        <Reveal delay={0.14}>
          <div className="mt-9 flex flex-col items-center justify-center gap-4">
            <AccessButton size="lg">Pedir acceso a la plataforma</AccessButton>
            <a
              href="mailto:getbloxapp@gmail.com"
              className="text-[14.5px] text-white/60 underline-offset-4 transition-colors hover:text-[var(--blox-mint)] hover:underline"
            >
              O agendá una charla con nuestro equipo.
            </a>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}
