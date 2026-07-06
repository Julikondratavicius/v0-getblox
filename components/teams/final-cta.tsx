import { Section } from './ui/section'
import { Reveal } from './ui/reveal'
import { RequestAccessButton } from './ui/request-access-button'
import { BloxButton } from './ui/blox-button'

export function FinalCTA() {
  return (
    <Section id="cta">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--teams-radius-xl)] border border-[var(--blox-border)] px-6 py-16 text-center sm:px-16 sm:py-20">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(80% 120% at 50% 0%, rgba(90,228,147,0.14), transparent 62%), rgba(255,255,255,0.02)',
            }}
            aria-hidden
          />
          <h2 className="mx-auto max-w-[680px] text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[46px]">
            Más contexto. <span className="text-[var(--blox-mint)]">Mejores decisiones.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[600px] text-[16px] leading-[1.65] text-white/70 sm:text-[18px]">
            Estamos construyendo Blox junto a clubes, equipos y cuerpos técnicos que quieren elevar la forma
            en que cuidan a sus atletas.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <RequestAccessButton size="lg" />
            <BloxButton href="mailto:getbloxapp@gmail.com" variant="secondary" size="lg">
              Hablar con el equipo
            </BloxButton>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
