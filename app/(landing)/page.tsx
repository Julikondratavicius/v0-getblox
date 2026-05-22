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
      '@type': 'Organization',
      '@id': 'https://www.getblox.io/#organization',
      name: 'Blox',
      url: 'https://www.getblox.io',
      logo: 'https://www.getblox.io/blox-logo.svg',
      description:
        'Plataforma SaaS para entrenadores personales en LATAM. Gestión de clientes, rutinas, seguimiento y cobros en español.',
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'getbloxapp@gmail.com',
        contactType: 'customer support',
        availableLanguage: 'Spanish',
      },
      areaServed: ['AR', 'MX', 'CO', 'CL'],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://www.getblox.io/#app',
      name: 'Blox',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: [
        {
          '@type': 'Offer',
          name: 'Starter',
          price: '0',
          priceCurrency: 'USD',
          description: 'Gratis para siempre. Para el PF que recién arranca. Hasta 5 alumnos.',
        },
        {
          '@type': 'Offer',
          name: 'Pro',
          price: '15',
          priceCurrency: 'USD',
          description: 'Para el PF profesional con 6-30 alumnos. Rutinas avanzadas, cobros automáticos.',
        },
        {
          '@type': 'Offer',
          name: 'Studio',
          price: '30',
          priceCurrency: 'USD',
          description: 'Para boxes, estudios boutique o PF con equipo. Hasta 60 miembros, 3 entrenadores.',
        },
        {
          '@type': 'Offer',
          name: 'Gym',
          price: '59',
          priceCurrency: 'USD',
          description: 'Para gimnasios medianos, múltiples sedes o +60 miembros. Miembros y entrenadores ilimitados.',
        },
      ],
      provider: { '@id': 'https://www.getblox.io/#organization' },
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
            text: 'Blox es para entrenadores personales independientes, dueños de boxes CrossFit, estudios de fitness o centros híbridos, y entrenadores de fuerza que prescriben rutinas complejas con %1RM, RPE o progresiones periodizadas.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Hay un plan gratis?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí. El plan Starter es gratis para siempre, hasta 5 alumnos. No necesitás tarjeta de crédito para empezar.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Qué pasa cuando llego al límite de alumnos de mi plan?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Te avisamos cuando llegás al 80% del límite. Podés hacer upgrade en cualquier momento desde tu dashboard. No cortamos el acceso de golpe.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Mis alumnos necesitan instalar una app?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. Tus alumnos acceden desde el navegador del celular. Es responsive, rápido, y funciona offline. Apps nativas para iOS y Android están en desarrollo.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cuándo abre el registro?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Estamos en lista de espera. Los primeros 200 en anotarse acceden al precio del plan que elijan cuando abramos.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Puedo cancelar mi suscripción en cualquier momento?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí. Cancelás desde tu panel de configuración con un solo clic, sin contratos, sin vueltas y sin multas de salida.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cómo funciona el sistema de cobros?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Configurás el monto y la fecha de vencimiento para cada cliente. Blox envía el recordatorio automático y registra el estado del pago. La integración con Mercado Pago, Stripe y PayPal llega con el plan Pro.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Mis datos y los de mis alumnos están seguros?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Totalmente. Protegemos tu información con los estándares de seguridad más altos. Nunca vendemos, compartimos ni exponemos tu información con terceros.',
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
