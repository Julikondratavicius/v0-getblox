import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import { PartnerWordmark } from './ui/partner-wordmark'
import type { BloxSession, SessionPartner } from '@/lib/sessions/types'

/**
 * Ecosistema de marcas. Deliberadamente contenido: hairlines en vez de cards,
 * para que no compita con la experiencia ni parezca una pared de sponsors.
 */
export function SessionPartners({ session }: { session: BloxSession }) {
  const { partners } = session

  return (
    <SessionSection id="partners" className="border-t border-white/[0.08]">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <Reveal>
            <SessionEyebrow>Ecosistema</SessionEyebrow>
          </Reveal>
          <Reveal delay={0.06} as="h2">
            <span className="mt-6 block max-w-[16ch] text-[clamp(26px,4vw,42px)] font-medium leading-[1.08] tracking-[-0.03em] text-[var(--session-paper)]">
              {partners.headline}
            </span>
          </Reveal>
        </div>
        <Reveal delay={0.12} as="p" className="lg:self-end">
          <span className="block max-w-[52ch] text-[16px] leading-[1.62] text-white/60 sm:text-[17px]">
            {partners.body}
          </span>
        </Reveal>
      </div>

      <ul className="mt-14 grid grid-cols-2 gap-x-6 gap-y-8 sm:mt-16 lg:grid-cols-4">
        {partners.items.map((partner, i) => (
          <Reveal key={partner.name} delay={0.05 * i} as="li">
            <PartnerSlot partner={partner} />
          </Reveal>
        ))}
      </ul>
    </SessionSection>
  )
}

function PartnerSlot({ partner }: { partner: SessionPartner }) {
  const content = (
    <>
      <PartnerWordmark name={partner.name} logo={{ src: partner.logoSrc }} />
      <span className="mt-4 block text-[11.5px] font-semibold uppercase tracking-[0.18em] text-white/55">
        {partner.category}
      </span>
    </>
  )

  if (partner.href) {
    return (
      <a
        href={partner.href}
        target="_blank"
        rel="noopener noreferrer"
        className="block border-t border-white/[0.09] pt-6 transition-colors hover:border-[rgba(90,228,147,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
      >
        {content}
      </a>
    )
  }

  return <div className="border-t border-white/[0.09] pt-6">{content}</div>
}
