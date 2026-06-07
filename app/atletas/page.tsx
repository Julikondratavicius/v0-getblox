import type { Metadata } from 'next'
import { SiteNavbar }     from '@/components/site-navbar'
import { LandingFooter }  from '@/components/landing-footer'
import { AthletesPageClient } from './athletes-page-client'

export const metadata: Metadata = {
  title: 'Para Atletas — WODs, rutinas y leaderboard | Blox',
  description:
    'Cuando tu coach usa Blox, recibís una app personalizada con el WOD del día, tus rutinas, historial de PRs y el leaderboard de tu box. Sin instalar nada.',
  alternates: { canonical: 'https://www.getblox.io/atletas' },
  openGraph: {
    title: 'Blox para Atletas — Todo lo que hacés en el box, ahora queda registrado',
    description:
      'WOD del día, leaderboard en tiempo real, rutinas personalizadas e historial de PRs. Todo desde un link que te manda tu coach.',
    url: 'https://www.getblox.io/atletas',
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: '/og/og-athletes.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox para Atletas — WODs, rutinas y leaderboard',
    description:
      'Cuando tu coach usa Blox, recibís una app con WOD del día, leaderboard en tiempo real y tu historial de PRs. Sin instalar nada.',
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
