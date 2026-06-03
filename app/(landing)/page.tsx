import type { Metadata } from 'next'
import { SiteNavbar }          from '@/components/site-navbar'
import { HomeHero }            from '@/components/home-hero'
import { HomeCoachesSection }  from '@/components/home-coaches-section'
import { HomeAthletesSection } from '@/components/home-athletes-section'
import { HomeHyroxSection }    from '@/components/home-hyrox-section'
import { HomeBrandsSection }   from '@/components/home-brands-section'
import { LandingFooter }       from '@/components/landing-footer'

const BASE = 'https://www.getblox.io'

export const metadata: Metadata = {
  title: 'Blox — El ecosistema del fitness funcional en LATAM',
  description:
    'Herramientas para entrenadores, atletas y marcas. Gestión de clientes, identidad deportiva y Hub HYROX. En español, al precio de LATAM.',
  alternates: {
    canonical: BASE,
    languages: {
      'es-AR': BASE,
      'es-MX': BASE,
      'es-CO': BASE,
      'es-CL': BASE,
      'es':    BASE,
      'x-default': BASE,
    },
  },
  openGraph: {
    title: 'Blox — El ecosistema del fitness funcional en LATAM',
    description:
      'Coaches, atletas y marcas. Un solo ecosistema, hecho en LATAM.',
    url: BASE,
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-home.png', width: 1200, height: 630, alt: 'Blox — Ecosistema fitness LATAM' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox — El ecosistema del fitness funcional en LATAM',
    description: 'Coaches, atletas y marcas. Hecho en LATAM.',
    images: ['/og/og-home.png'],
    creator: '@getbloxapp',
  },
}

const schemaOrg = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${BASE}/#organization`,
      name: 'Blox',
      url: BASE,
      logo: { '@type': 'ImageObject', url: `${BASE}/blox-logo.svg` },
      description:
        'Blox es el ecosistema del fitness funcional en LATAM. Herramientas para entrenadores personales, atletas y marcas deportivas. En español.',
      email: 'getbloxapp@gmail.com',
      foundingDate: '2024',
      sameAs: [
        'https://www.instagram.com/getbloxapp',
        'https://twitter.com/getbloxapp',
        'https://www.linkedin.com/company/getblox',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${BASE}/#website`,
      url: BASE,
      name: 'Blox',
      inLanguage: ['es-AR', 'es-MX', 'es-CO', 'es-CL'],
      publisher: { '@id': `${BASE}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${BASE}/?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'WebPage',
      '@id': `${BASE}/#webpage`,
      url: BASE,
      name: 'Blox — El ecosistema del fitness funcional en LATAM',
      description:
        'Herramientas para coaches, atletas y marcas. Gestión de clientes, identidad deportiva y Hub HYROX. En español.',
      inLanguage: 'es-419',
      isPartOf: { '@id': `${BASE}/#website` },
      datePublished: '2024-01-01',
      dateModified: new Date().toISOString().split('T')[0],
    },
  ],
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
      />
      <div className="min-h-screen bg-background">
        <SiteNavbar />
        <main className="mt-[110px]">
          <HomeHero />
          <HomeCoachesSection />
          <HomeAthletesSection />
          <HomeHyroxSection />
          <HomeBrandsSection />
        </main>
        <LandingFooter />
      </div>
    </>
  )
}
