import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import { PartnerWordmark } from './ui/partner-wordmark'
import type { BloxSession, SessionPartner } from '@/lib/sessions/types'

/**
 * Marcas invitadas: cada partner tiene su propio espacio, contexto y enlace.
 */
export function SessionPartners({ session }: { session: BloxSession }) {
  const { partners } = session

  return (
    <SessionSection id="partners">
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

      <ul className="mt-12 grid gap-4 sm:mt-14 sm:grid-cols-2 sm:gap-5">
        {partners.items.map((partner, i) => (
          <Reveal
            key={partner.name}
            delay={0.06 * i}
            as="li"
          >
            <PartnerCard partner={partner} />
          </Reveal>
        ))}
      </ul>
    </SessionSection>
  )
}

function PartnerCard({ partner }: { partner: SessionPartner }) {
  return (
    <article className="flex min-h-[236px] flex-col rounded-[24px] border border-white/10 bg-white/[0.035] p-6 sm:min-h-[252px] sm:p-7">
      <h3 className="sr-only">{partner.name}</h3>
      <PartnerWordmark
        name={partner.name}
        logo={{ src: partner.logoSrc }}
        size="lg"
        className="max-w-[220px]"
      />

      <p className="mt-7 max-w-[33ch] text-[15px] leading-[1.58] text-white/62 sm:text-[16px]">
        {partner.description}
      </p>

      <a
        href={partner.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Conocer ${partner.name}`}
        className="mt-auto inline-flex w-fit items-center gap-1.5 pt-7 text-[14px] font-semibold text-white/65 transition-[color,transform] duration-150 hover:text-[var(--session-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--session-ink)] active:scale-[0.98]"
      >
        Conocer la marca
        <ArrowUpRight
          className="size-4"
          strokeWidth={2.1}
          aria-hidden
        />
      </a>
    </article>
  )
}
