import { SessionDetails } from './session-details'
import { SessionFaq } from './session-faq'
import { SessionFeaturedPartner } from './session-featured-partner'
import { SessionFinalCta } from './session-final-cta'
import { SessionFooter } from './session-footer'
import { SessionHeader } from './session-header'
import { SessionHero } from './session-hero'
import { SessionIntelligence } from './session-intelligence'
import { SessionManifesto } from './session-manifesto'
import { SessionPartners } from './session-partners'
import { SessionRegistration } from './session-registration'
import { SessionStickyCta } from './session-sticky-cta'
import { SessionRegistrationProvider } from './session-registration-provider'
import type { BloxSession } from '@/lib/sessions/types'

/** Composición compartida por la URL canónica y los aliases de una Session. */
export function SessionLanding({ session }: { session: BloxSession }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: `${session.edition} — ${session.partnerLine}`,
    description: session.meta.description,
    url: session.registration.publicUrl,
    startDate: session.when.startsAt,
    endDate: session.when.endsAt,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: session.venue.name,
      ...(session.venue.address
        ? { address: { '@type': 'PostalAddress', streetAddress: session.venue.address } }
        : {}),
    },
    organizer: { '@type': 'Organization', name: 'Blox', url: 'https://www.getblox.io' },
  }

  return (
    <SessionRegistrationProvider session={session}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <SessionHeader session={session} />

      <main>
        <SessionHero session={session} />
        <SessionManifesto session={session} />
        {/* KSC es lo mas importante de la pagina: va tercero, apenas termina
            el manifiesto. El ecosistema lo sigue inmediatamente. */}
        <SessionFeaturedPartner session={session} />
        <SessionPartners session={session} />
        <SessionIntelligence session={session} />
        <SessionDetails session={session} />
        <SessionRegistration session={session} />
        <SessionFaq session={session} />
        <SessionFinalCta session={session} />
      </main>

      <SessionFooter session={session} />
      <SessionStickyCta session={session} />
    </SessionRegistrationProvider>
  )
}
