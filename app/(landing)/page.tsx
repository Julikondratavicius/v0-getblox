import type { Metadata, Viewport } from 'next'
import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { HeroSection } from '@/components/teams/hero-section'
import { EcosistemaSection } from '@/components/teams/ecosistema-section'
import { InteligenciaSection } from '@/components/teams/inteligencia-section'
import { ComparativaSection } from '@/components/teams/comparativa-section'
import { ManifiestoSection } from '@/components/teams/manifiesto-section'
import { PartnersSection } from '@/components/teams/partners-section'
import { PruebaSocialSection } from '@/components/teams/prueba-social-section'
import { ExploraEcosistemaSection } from '@/components/teams/explora-ecosistema-section'
import { HaciaDondeVamosSection } from '@/components/teams/hacia-donde-vamos-section'
import { CierreSection } from '@/components/teams/cierre-section'
import { LandingFooter } from '@/components/landing-footer'

const BASE = 'https://www.getblox.io'

const TITLE = 'Blox — El rendimiento empieza por el cuidado'
const DESCRIPTION =
  'Un ecosistema que conecta el seguimiento de tus atletas, el trabajo de tu cuerpo técnico y la gestión de tu espacio. Menos planillas, menos WhatsApp — más tiempo para tu gente.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'ecosistema deportivo',
    'app para atletas',
    'dashboard del coach',
    'gestión de clubes y boxes',
    'alertas de bienestar',
    'seguimiento de atletas',
    'planificación de entrenamientos',
    'cuidado del atleta',
    'retención de alumnos',
    'performance y bienestar',
    'software deportivo LATAM',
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
      'El ecosistema que conecta atletas, cuerpo técnico y gestión. Porque el rendimiento empieza por el cuidado.',
    url: BASE,
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-home.png', width: 1200, height: 630, alt: 'Blox — El rendimiento empieza por el cuidado' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: 'El ecosistema que conecta atletas, cuerpo técnico y gestión. El rendimiento empieza por el cuidado.',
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
        'Blox es un ecosistema de performance y cuidado que conecta a atletas, cuerpo técnico y la gestión de clubes, equipos y boxes en un solo lugar.',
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
            <EcosistemaSection />
            <InteligenciaSection />
            <ComparativaSection />
            <ManifiestoSection />
            <PartnersSection />
            <PruebaSocialSection />
            <ExploraEcosistemaSection />
            <HaciaDondeVamosSection />
            <CierreSection />
          </main>
          <div className="relative z-[1]">
            <LandingFooter forceDark />
          </div>
        </div>
      </AccessRequestProvider>
    </>
  )
}
