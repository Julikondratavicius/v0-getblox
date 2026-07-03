import type { Metadata, Viewport } from 'next'
import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { HeroSection } from '@/components/teams/hero-section'
import { ProblemSection } from '@/components/teams/problem-section'
import { ManifestoSection } from '@/components/teams/manifesto-section'
import { ProductOverviewSection } from '@/components/teams/product-overview-section'
import { DashboardPreview } from '@/components/teams/dashboard-preview'
import { HowItWorksSection } from '@/components/teams/how-it-works-section'
import { PersonasSection } from '@/components/teams/personas-section'
import { UseCasesSection } from '@/components/teams/use-cases-section'
import { FinalCTA } from '@/components/teams/final-cta'
import { LandingFooter } from '@/components/landing-footer'

const BASE = 'https://www.getblox.io'

const TITLE = 'Blox — Seguimiento deportivo para clubes y equipos'
const DESCRIPTION =
  'Blox ayuda a clubes, equipos y staffs deportivos a ordenar seguimiento, disponibilidad, señales y comunicación de sus atletas en un solo lugar.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'seguimiento deportivo',
    'gestión de planteles',
    'disponibilidad de atletas',
    'software para clubes deportivos',
    'plataforma para equipos deportivos',
    'staff deportivo',
    'cuidado del atleta',
    'carga y recuperación',
    'alertas deportivas',
    'retorno al entrenamiento',
    'clubes deportivos LATAM',
  ],
  alternates: {
    canonical: BASE,
    languages: {
      'es-AR': BASE,
      'es-MX': BASE,
      'es-CO': BASE,
      'es-CL': BASE,
      es: BASE,
      'x-default': BASE,
    },
  },
  openGraph: {
    title: TITLE,
    description:
      'Más contexto. Mejores decisiones. Seguimiento del plantel para clubes, equipos y staffs deportivos.',
    url: BASE,
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-home.png', width: 1200, height: 630, alt: 'Blox Teams — seguimiento deportivo' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: 'Seguimiento, disponibilidad y comunicación del plantel en un solo lugar.',
    images: ['/og/og-home.png'],
    creator: '@getbloxapp',
  },
}

// La Home Teams es dark: color del chrome del navegador móvil acorde,
// scopeado a esta página (no afecta las páginas legacy en modo claro).
export const viewport: Viewport = {
  themeColor: '#243119',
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
        'Blox es una plataforma para clubes, equipos y staffs deportivos: seguimiento, disponibilidad, señales y comunicación del plantel en un solo lugar.',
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
    },
    {
      '@type': 'WebPage',
      '@id': `${BASE}/#webpage`,
      url: BASE,
      name: TITLE,
      description: DESCRIPTION,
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
      <AccessRequestProvider>
        <div className="blox-teams relative min-h-screen overflow-x-hidden">
          <TeamsNavbar />
          <main>
            <HeroSection />
            <ProblemSection />
            <ManifestoSection />
            <ProductOverviewSection />
            <DashboardPreview />
            <HowItWorksSection />
            <PersonasSection />
            <UseCasesSection />
            <FinalCTA />
          </main>
          <div className="relative z-[1]">
            <LandingFooter forceDark />
          </div>
        </div>
      </AccessRequestProvider>
    </>
  )
}
