import { Reveal } from './ui/reveal'

const LINES = [
  'El rendimiento que dura no se mide solo en resultados.',
  'Se sostiene cuando hay alguien que cuida cómo se llega.',
]

/** Manifiesto — full-bleed, sin CTA, reveal línea por línea (brief §3.5). */
export function ManifiestoSection() {
  return (
    <section
      className="relative z-[1] overflow-hidden border-y border-[var(--blox-border)] px-5 sm:px-8"
      style={{ paddingTop: 'var(--teams-section-py)', paddingBottom: 'var(--teams-section-py)' }}
    >
      <div className="mx-auto max-w-[900px]">
        {LINES.map((line, i) => (
          <Reveal key={line} delay={0.1 * i} as="p">
            <span className="block text-[26px] font-medium leading-[1.3] tracking-[-0.02em] text-white/75 sm:text-[34px] lg:text-[40px]">
              {line}
            </span>
          </Reveal>
        ))}
        <Reveal delay={0.1 * LINES.length} as="p">
          <span className="mt-6 block text-[26px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--blox-mint)] sm:text-[34px] lg:text-[40px]">
            Porque el rendimiento empieza por el cuidado.
          </span>
        </Reveal>
      </div>
    </section>
  )
}
