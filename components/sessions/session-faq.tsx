import { ChevronDown } from 'lucide-react'
import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * FAQ. Acordeón nativo (`details`/`summary`): accesible por teclado y por
 * lector de pantalla sin una línea de JavaScript.
 */
export function SessionFaq({ session }: { session: BloxSession }) {
  const items = session.faq

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SessionSection className="border-t border-white/[0.08]" narrow>
        <Reveal>
          <SessionEyebrow>Antes de venir</SessionEyebrow>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[clamp(28px,4.4vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-[var(--session-paper)]">
            Preguntas frecuentes
          </span>
        </Reveal>

        <div className="mt-10 border-t border-white/[0.09]">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-white/[0.09]">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[16px] font-medium text-[var(--session-paper)] transition-colors hover:text-[var(--session-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)] [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown
                  className="size-5 shrink-0 text-white/55 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="max-w-[62ch] pb-6 text-[15px] leading-[1.65] text-white/60">{item.a}</p>
            </details>
          ))}
        </div>
      </SessionSection>
    </>
  )
}
