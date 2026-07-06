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
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[520px] w-[900px] max-w-[95vw] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50 blur-[120px]"
        style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.14), transparent)' }}
        aria-hidden
      />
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
