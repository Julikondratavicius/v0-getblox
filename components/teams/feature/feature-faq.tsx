import { ChevronDown } from 'lucide-react'
import { Section } from '../ui/section'
import { SectionLabel } from '../ui/section-label'
import { Reveal } from '../ui/reveal'

/** FAQ accesible (details/summary nativo, sin JS). Acá va la especificidad dura. */
export function FeatureFAQ({ items }: { items: { q: string; a: string }[] }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Section className="border-t border-[var(--blox-border)]">
        <div className="mx-auto max-w-[760px]">
          <Reveal className="flex justify-center">
            <SectionLabel>Preguntas frecuentes</SectionLabel>
          </Reveal>
          <div className="mt-8 overflow-hidden rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)]">
            {items.map((it) => (
              <details key={it.q} className="group border-b border-[var(--blox-border)] px-5 last:border-b-0 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[15.5px] font-medium text-white transition-colors hover:text-[var(--blox-mint)] [&::-webkit-details-marker]:hidden">
                  {it.q}
                  <ChevronDown
                    className="size-5 shrink-0 text-white/40 transition-transform duration-200 group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="pb-5 text-[14.5px] leading-[1.65] text-white/60">{it.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Section>
    </>
  )
}
