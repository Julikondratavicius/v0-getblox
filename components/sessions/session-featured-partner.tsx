import { ArrowUpRight } from 'lucide-react'
import { Reveal } from '@/components/teams/ui/reveal'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import { SessionMedia } from './ui/session-media'
import { PartnerWordmark } from './ui/partner-wordmark'
import type { BloxSession } from '@/lib/sessions/types'

/** Partner principal de recovery (hoy: KSC). Bloque editorial, imagen grande. */
export function SessionFeaturedPartner({ session }: { session: BloxSession }) {
  const partner = session.featuredPartner

  return (
    <SessionSection>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:gap-20">
        <Reveal>
          <div className="aspect-[4/3] overflow-hidden rounded-[28px] border border-white/[0.09] lg:aspect-[4/5]">
            <SessionMedia media={partner.image} seed={3} />
          </div>
        </Reveal>

        <div>
          <Reveal>
            <SessionEyebrow>{partner.eyebrow}</SessionEyebrow>
          </Reveal>

          {partner.logo.src ? (
            <Reveal delay={0.06}>
              <PartnerWordmark name={partner.name} logo={partner.logo} size="lg" className="mt-6" />
            </Reveal>
          ) : (
            <Reveal delay={0.06} as="h2">
              <span className="mt-6 block text-[clamp(30px,5vw,52px)] font-medium leading-[1.06] tracking-[-0.035em] text-[var(--session-paper)]">
                {partner.name}
              </span>
            </Reveal>
          )}

          <Reveal delay={0.12}>
            <div className="mt-6 space-y-4">
              {partner.body.map((p) => (
                <p key={p} className="max-w-[50ch] text-[16px] leading-[1.62] text-white/65 sm:text-[17.5px]">
                  {p}
                </p>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              {partner.cta && (
                <a
                  href={partner.cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="session-cta inline-flex min-h-[48px] items-center gap-1.5 text-[15px] font-semibold text-[var(--session-mint)] transition-colors hover:text-[var(--session-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
                >
                  {partner.cta.label}
                  <ArrowUpRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </SessionSection>
  )
}
