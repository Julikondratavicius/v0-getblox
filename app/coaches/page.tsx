import type { Metadata } from 'next'
import { SiteNavbar }            from '@/components/site-navbar'
import { CoachesHero }           from '@/components/coaches-hero'
import { HomeCoachesSection }    from '@/components/home-coaches-section'
import { CoachesFeaturesSection }from '@/components/coaches-features-section'
import { LandingSocialProof }    from '@/components/landing-social-proof'
import { LandingPricing }        from '@/components/landing-pricing'
import { LandingFaq }            from '@/components/landing-faq'
import { LandingCta }            from '@/components/landing-cta'
import { LandingFooter }         from '@/components/landing-footer'

export const metadata: Metadata = {
  title: 'Blox para entrenadores - Tu operación, organizada | LATAM',
  description:
    'Blox reemplaza el Excel, el WhatsApp y el bloc de notas con una herramienta unificada de gestión de alumnos, rutinas, seguimiento y cobros. En español, al precio justo para LATAM.',
  alternates: {
    canonical: 'https://www.getblox.io/coaches',
    languages: {
      'es-AR': 'https://www.getblox.io/coaches',
      'es-MX': 'https://www.getblox.io/coaches',
      'es-CO': 'https://www.getblox.io/coaches',
      'es-CL': 'https://www.getblox.io/coaches',
      'es':    'https://www.getblox.io/coaches',
      'x-default': 'https://www.getblox.io/coaches',
    },
  },
  openGraph: {
    title: 'Blox para entrenadores - Tu operación, organizada',
    description:
      'Dejá atrás el Excel y el WhatsApp. Blox unifica gestión de alumnos, rutinas, seguimiento y cobros para entrenadores en LATAM.',
    url: 'https://www.getblox.io/coaches',
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-home.png', width: 1200, height: 630, alt: 'Blox para entrenadores' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox para entrenadores - Tu operación, organizada',
    description: 'Software para entrenadores de LATAM. Gestión de alumnos, rutinas, seguimiento y cobros.',
    images: ['/og/og-home.png'],
    creator: '@getbloxapp',
  },
}

export default function CoachesPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteNavbar />
      <main className="mt-[110px]">
        {/* Hero con agenda de demo */}
        <CoachesHero />

        {/* Social proof sutil */}
        <LandingSocialProof />

        {/* Overview de la propuesta (mismo componente que home) */}
        <HomeCoachesSection hideCta />

        {/* Features detalladas: rutinas + seguimiento */}
        <CoachesFeaturesSection />

        {/* Pricing */}
        <LandingPricing />

        {/* FAQ */}
        <LandingFaq />

        {/* CTA final */}
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  )
}
