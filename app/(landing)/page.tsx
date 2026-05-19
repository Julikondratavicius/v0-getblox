import type { Metadata } from 'next'
import { LandingNavbar } from '@/components/landing-navbar'
import { LandingHero } from '@/components/landing-hero'
import { LandingQuote } from '@/components/landing-quote'
import { LandingWhy } from '@/components/landing-why'
import { LandingFeatures } from '@/components/landing-features'
import { LandingSocialProof } from '@/components/landing-social-proof'
import { LandingPricing } from '@/components/landing-pricing'
import { LandingFaq } from '@/components/landing-faq'
import { LandingCta } from '@/components/landing-cta'
import { LandingFooter } from '@/components/landing-footer'

export const metadata: Metadata = {
  title: 'Blox — Tu negocio fitness, organizado | Software para entrenadores personales en LATAM',
  description:
    'Blox reemplaza el Excel, el WhatsApp y el bloc de notas con una herramienta unificada de gestión de clientes, rutinas y cobros. En español, al precio justo para LATAM.',
  keywords: [
    'software para entrenadores personales',
    'gestión de clientes fitness',
    'app para personal trainers',
    'rutinas de entrenamiento',
    'cobros automáticos gym',
    'LATAM fitness software',
    'entrenador personal app',
  ],
  alternates: { canonical: 'https://www.getblox.io' },
  openGraph: {
    title: 'Blox — Tu negocio fitness, organizado',
    description:
      'Dejá atrás el Excel y el WhatsApp. Blox unifica gestión de clientes, rutinas y cobros para entrenadores personales de LATAM.',
    url: 'https://www.getblox.io',
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [{ url: 'https://www.getblox.io/og/og-home.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox — Tu negocio fitness, organizado',
    description: 'Software para entrenadores personales de LATAM. Gestión de clientes, rutinas y cobros en un solo lugar.',
    images: ['https://www.getblox.io/og/og-home.png'],
  },
}

const schemaOrg = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'SoftwareApplication'],
      '@id': 'https://www.getblox.io/#organization',
      name: 'Blox',
      url: 'https://www.getblox.io',
      logo: 'https://www.getblox.io/blox-logo.svg',
      description:
        'Plataforma SaaS para entrenadores personales en LATAM. Gestión de clientes, rutinas, seguimiento y cobros en español.',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, iOS, Android',
      offers: [
        {
          '@type': 'Offer',
          name: 'Plan Fundador',
          price: '12',
          priceCurrency: 'USD',
          description: 'Para el PF que quiere dejar de improvisar. Hasta 15 clientes.',
        },
        {
          '@type': 'Offer',
          name: 'Plan Pro',
          price: '28',
          priceCurrency: 'USD',
          description: 'Para el PF que escala. Clientes ilimitados, cobros automáticos.',
        },
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'getbloxapp@gmail.com',
        contactType: 'customer support',
        availableLanguage: 'Spanish',
      },
      areaServed: ['AR', 'MX', 'CO', 'CL'],
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://www.getblox.io/#faq',
      mainEntity: [
        {
          '@type': 'Question',
          name: '¿Para quién es Blox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Blox está diseñado para entrenadores personales independientes que tienen entre 8 y 15 clientes y quieren dejar de gestionar todo con Excel y WhatsApp.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Mis alumnos necesitan instalar una app?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Tus alumnos acceden a su rutina desde cualquier navegador del celular con el link que les mandás. Sin registro, sin descarga, sin fricción.',
          },
        },
        {
          '@type': 'Question',
          name: '¿En qué se diferencia Blox de Trainerize o TrueCoach?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Blox es más simple, está en español rioplatense, y tiene un precio pensado para la realidad de LATAM. Trainerize y TrueCoach están pensados para el mercado anglosajón.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cuándo abre el registro?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Estamos en lista de espera. Los primeros 200 en anotarse acceden al precio Fundador cuando abramos.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Puedo cancelar cuando quiero?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí. No hay contratos, no hay multas. Cancelás desde tu cuenta en cualquier momento.',
          },
        },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://www.getblox.io/#website',
      url: 'https://www.getblox.io',
      name: 'Blox',
      inLanguage: 'es-AR',
      publisher: { '@id': 'https://www.getblox.io/#organization' },
    },
  ],
}

/** Web pública getblox.io — solo componentes landing; sin admin ni blox-app. */
export default function LandingHome() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
      />
      <div className="min-h-screen bg-background">
        <LandingNavbar />
        <main className="mt-[110px]">
          <LandingHero />
          <LandingSocialProof />
          <LandingQuote />
          <LandingWhy />
          <LandingFeatures />
          <LandingPricing />
          <LandingFaq />
          <LandingCta />
        </main>
        <LandingFooter />
      </div>
    </>
  )
}
