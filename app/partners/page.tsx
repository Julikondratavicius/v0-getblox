import type { Metadata, Viewport } from 'next'
import { PartnersLanding } from '@/components/partners/partners-landing'
import { AccessRequestProvider } from '@/components/teams/request-access'

const BASE = 'https://www.getblox.io'

export const metadata: Metadata = {
  title: 'Blox Partners | Marcas que cuidan al atleta',
  description:
    'Conectamos marcas de nutrición, recovery, hidratación, bienestar y performance con clubes, staffs y comunidades deportivas reales.',
  keywords: [
    'partners deportivos LATAM',
    'marcas deportivas Argentina',
    'activaciones con clubes',
    'sponsorship deportivo',
    'beneficios para atletas',
    'Blox Partners',
  ],
  alternates: { canonical: `${BASE}/partners` },
  openGraph: {
    title: 'Blox Partners | Marcas que cuidan al atleta',
    description:
      'Beneficios, experiencias y activaciones que aportan valor real al entrenamiento, la recuperación y el cuidado del jugador.',
    url: `${BASE}/partners`,
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox Partners | Marcas que cuidan al atleta',
    description:
      'Conectamos marcas seleccionadas con comunidades deportivas reales.',
  },
}

export const viewport: Viewport = {
  themeColor: '#0C0E0B',
}

const schema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Blox Partners',
  description:
    'Una red de marcas que ayudan a cuidar mejor al atleta a través de beneficios, experiencias, contenido y activaciones.',
  url: `${BASE}/partners`,
  inLanguage: 'es-419',
  isPartOf: {
    '@type': 'WebSite',
    name: 'Blox',
    url: BASE,
  },
}

export default function PartnersPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <AccessRequestProvider>
        <PartnersLanding />
      </AccessRequestProvider>
    </>
  )
}
