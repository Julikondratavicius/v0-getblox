import type { Metadata } from 'next'
import { SiteNavbar }     from '@/components/site-navbar'
import { LandingFooter }  from '@/components/landing-footer'
import { AthletesPageClient } from './athletes-page-client'

export const metadata: Metadata = {
  title: 'Blox Athletes — Tu identidad deportiva | LATAM',
  description:
    'El primer lugar en LATAM construido para el atleta serio. Creá tu perfil, mostrá tus marcas verificadas y conectá con coaches y marcas que valoran tu rendimiento.',
  alternates: { canonical: 'https://www.getblox.io/atletas' },
  openGraph: {
    title: 'Blox Athletes — Tu identidad deportiva',
    description:
      'Dejá de esconder tus logros en historias de 24 horas. Creá tu perfil de atleta en Blox.',
    url: 'https://www.getblox.io/atletas',
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-athletes.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox Athletes — Tu identidad deportiva',
    description:
      'El primer lugar en LATAM para el atleta serio. Marcas verificadas, coaches certificados y sponsors por rendimiento.',
    images: ['/og/og-athletes.png'],
  },
}

export default function AthletesPage() {
  return (
    <div className="min-h-screen" style={{ background: '#0c0c0a' }}>
      {/* Navbar siempre dark — la página athletes es siempre oscura */}
      <SiteNavbar forceDark />
      <div className="mt-[82px]">
        <AthletesPageClient />
      </div>
      <LandingFooter forceDark />
    </div>
  )
}
