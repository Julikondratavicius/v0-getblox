import { Section } from './ui/section'
import { Reveal } from './ui/reveal'

export function ManifestoSection() {
  return (
    <Section className="!py-0">
      <Reveal>
        <div className="relative overflow-hidden rounded-[var(--teams-radius-xl)] border border-[var(--blox-border)] px-6 py-16 text-center sm:px-16 sm:py-24">
          <div
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                'radial-gradient(65% 85% at 50% 0%, rgba(90,228,147,0.08), transparent 68%), rgba(255,255,255,0.015)',
            }}
            aria-hidden
          />
          <p className="mx-auto max-w-[820px] text-[28px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[46px]">
            El atleta no busca control.{' '}
            <span className="text-[var(--blox-mint)]">Busca cuidado.</span>
          </p>
          <p className="mx-auto mt-6 max-w-[620px] text-[16px] leading-[1.65] text-white/70 sm:text-[18px]">
            Blox no está pensado para vigilar. Está pensado para acompañar mejor: con información
            clara, señales a tiempo y un staff alineado.
          </p>
        </div>
      </Reveal>
    </Section>
  )
}
