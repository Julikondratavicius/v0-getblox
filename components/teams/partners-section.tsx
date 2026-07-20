import Link from 'next/link'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const PARTNERS = [
  'Nutrición',
  'Electrolitos',
  'Recovery',
  'Indumentaria',
  'Kinesiología',
  'Suplementación',
  'Hidratación',
  'Equipamiento',
]

export function PartnersSection() {
  return (
    <Section id="partners" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[760px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>El valor extra para tu comunidad</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            Cuidar a tu gente no termina cuando{' '}
            <span className="text-[var(--blox-mint)]">se acaba el entrenamiento.</span>
          </span>
        </Reveal>
        <Reveal delay={0.12} as="p">
          <span className="mx-auto mt-6 block max-w-[640px] text-[16px] leading-[1.6] text-white/65 sm:text-[17.5px]">
            Por eso sumamos una red de partners pensada para acompañar lo que sigue:
            nutrición, electrolitos, ropa técnica y centros de recuperación — al alcance
            de cada atleta de tu comunidad, sin que vos tengas que gestionar nada más.
          </span>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
            <Link
              href="/partners/deck"
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--blox-mint)] px-6 py-3 text-[14px] font-semibold text-[var(--blox-deep)] transition-[background-color,transform] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97]"
            >
              Sumarme como partner
            </Link>
            <Link
              href="/partners"
              className="px-2 py-2 text-[14px] font-semibold text-white/70 underline decoration-white/20 underline-offset-4 transition-colors duration-150 hover:text-[var(--blox-mint)] hover:decoration-[var(--blox-mint)]"
            >
              Conocer más
            </Link>
          </div>
        </Reveal>
      </div>

      {/* Marquee de partners (placeholder de logos — reemplazar por reales) */}
      <Reveal delay={0.18}>
        <div className="teams-marquee relative mt-14 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="teams-marquee-track gap-3 pr-3">
            {[...PARTNERS, ...PARTNERS].map((p, i) => (
              <span
                key={`${p}-${i}`}
                className="group inline-flex shrink-0 items-center gap-2 rounded-2xl border border-[var(--blox-border)] bg-[var(--blox-surface)] px-6 py-4 text-[15px] font-semibold text-white/40 transition-colors duration-300 hover:border-[rgba(90,228,147,0.3)] hover:text-[var(--blox-mint)]"
              >
                <span className="size-2 rounded-full bg-current opacity-60" aria-hidden />
                {p}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
