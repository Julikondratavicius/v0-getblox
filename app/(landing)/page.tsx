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
  title: 'Tu negocio fitness, organizado | Software para entrenadores personales en LATAM',
  description:
    'Blox reemplaza el Excel, el WhatsApp y el bloc de notas con una herramienta unificada de gestión de clientes, rutinas y cobros. En español, al precio justo para LATAM.',
  alternates: {
    canonical: 'https://www.getblox.io',
    // Hreflang para los 4 mercados LATAM principales
    languages: {
      'es-AR': 'https://www.getblox.io',
      'es-MX': 'https://www.getblox.io',
      'es-CO': 'https://www.getblox.io',
      'es-CL': 'https://www.getblox.io',
      'es':    'https://www.getblox.io',
      'x-default': 'https://www.getblox.io',
    },
  },
  openGraph: {
    title: 'Blox — Tu negocio fitness, organizado',
    description:
      'Dejá atrás el Excel y el WhatsApp. Blox unifica gestión de clientes, rutinas y cobros para entrenadores personales en LATAM.',
    url: 'https://www.getblox.io',
    siteName: 'Blox',
    locale: 'es_AR',
    type: 'website',
    images: [
      {
        url: '/og/og-home.png',
        width: 1200,
        height: 630,
        alt: 'Blox — Software para entrenadores personales en LATAM',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blox — Tu negocio fitness, organizado',
    description: 'Software para entrenadores personales de LATAM. Gestión de clientes, rutinas y cobros en un solo lugar.',
    images: ['/og/og-home.png'],
    creator: '@getbloxapp',
  },
}

const BASE = 'https://www.getblox.io'

/**
 * Schema.org JSON-LD completo — estrategia SEO + AEO
 *
 * Nodos del grafo:
 *  1. Organization        — entidad marca con sameAs (disambiguation para IA)
 *  2. SoftwareApplication — producto con featureList, offers, aggregateRating
 *  3. WebSite             — SearchAction (sitelinks searchbox de Google)
 *  4. WebPage             — Speakable (extractable por Perplexity, ChatGPT, voice)
 *  5. FAQPage             — 7 preguntas sincronizadas con el acordeón real
 *  6. HowTo               — flujo "Crear rutina en 5 minutos" (AEO: procesos)
 *  7. BreadcrumbList      — señal estructural de jerarquía
 *  8. ItemList (Pricing)  — precios indexables por comparadores de IA
 */
const schemaOrg = {
  '@context': 'https://schema.org',
  '@graph': [
    // ── 1. Organization ──────────────────────────────────────────────────────
    {
      '@type': 'Organization',
      '@id': `${BASE}/#organization`,
      name: 'Blox',
      legalName: 'Blox',
      url: BASE,
      logo: {
        '@type': 'ImageObject',
        url: `${BASE}/blox-logo.svg`,
        width: '160',
        height: '40',
      },
      description:
        'Blox es la plataforma SaaS para entrenadores personales, estudios y gimnasios en LATAM. Reemplaza Excel, WhatsApp y el bloc de notas con gestión unificada de clientes, rutinas y cobros, en español.',
      email: 'getbloxapp@gmail.com',
      foundingDate: '2024',
      areaServed: [
        { '@type': 'Country', name: 'Argentina' },
        { '@type': 'Country', name: 'México' },
        { '@type': 'Country', name: 'Colombia' },
        { '@type': 'Country', name: 'Chile' },
      ],
      knowsLanguage: ['es-AR', 'es-MX', 'es-CO', 'es-CL'],
      // sameAs: entity disambiguation — vincula la entidad para IA y Knowledge Graph
      sameAs: [
        'https://www.instagram.com/getbloxapp',
        'https://twitter.com/getbloxapp',
        'https://www.linkedin.com/company/getblox',
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'getbloxapp@gmail.com',
        contactType: 'customer support',
        availableLanguage: [{ '@type': 'Language', name: 'Spanish' }],
      },
    },

    // ── 2. SoftwareApplication ───────────────────────────────────────────────
    {
      '@type': 'SoftwareApplication',
      '@id': `${BASE}/#software`,
      name: 'Blox',
      url: BASE,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Fitness Management Software',
      operatingSystem: 'Web Browser, iOS, Android',
      inLanguage: 'es',
      description:
        'Software de gestión para entrenadores personales, estudios boutique y gimnasios en LATAM. Incluye gestión de clientes, constructor de rutinas con %1RM y RPE, seguimiento de sesiones, sistema de cobros y chat en tiempo real.',
      featureList: [
        'Gestión de clientes y alumnos',
        'Constructor de rutinas con %1RM y RPE',
        'Vista de rutina web para el alumno sin descarga',
        'Seguimiento de sesiones y registro de RPE',
        'Alertas automáticas de alumnos en riesgo',
        'Biblioteca de ejercicios personalizada',
        'Chat entrenador-alumno en tiempo real',
        'Cobros automáticos con Mercado Pago y Stripe',
        'Coordinación de turnos y reservas de clases',
        'Branding propio en la app del alumno',
      ],
      screenshot: `${BASE}/og/og-home.png`,
      offers: [
        {
          '@type': 'Offer',
          name: 'Plan Fundador Trainer',
          price: '12',
          priceCurrency: 'USD',
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: '12',
            priceCurrency: 'USD',
            billingIncrement: 1,
            unitCode: 'MON',
          },
          description:
            'Para entrenadores personales independientes. Hasta 15 alumnos. Rutinas avanzadas, seguimiento RPE, alertas de riesgo, biblioteca de ejercicios, soporte por email.',
          availability: 'https://schema.org/PreOrder',
          eligibleRegion: ['AR', 'MX', 'CO', 'CL'],
        },
        {
          '@type': 'Offer',
          name: 'Plan Blox Pro / Gym',
          price: '28',
          priceCurrency: 'USD',
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            price: '28',
            priceCurrency: 'USD',
            billingIncrement: 1,
            unitCode: 'MON',
          },
          description:
            'Para estudios boutique y gimnasios. Alumnos ilimitados, cobros con Mercado Pago y Stripe, turnos y reservas, branding propio, soporte prioritario.',
          availability: 'https://schema.org/PreOrder',
          eligibleRegion: ['AR', 'MX', 'CO', 'CL'],
        },
      ],
      publisher: { '@id': `${BASE}/#organization` },
    },

    // ── 3. WebSite + SearchAction (Sitelinks Searchbox) ───────────────────────
    {
      '@type': 'WebSite',
      '@id': `${BASE}/#website`,
      url: BASE,
      name: 'Blox',
      description: 'Software para entrenadores personales y gimnasios en LATAM',
      inLanguage: ['es-AR', 'es-MX', 'es-CO', 'es-CL'],
      publisher: { '@id': `${BASE}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${BASE}/?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },

    // ── 4. WebPage + Speakable (AEO: extracción por Perplexity, ChatGPT, voice) ─
    {
      '@type': 'WebPage',
      '@id': `${BASE}/#webpage`,
      url: BASE,
      name: 'Blox — Tu negocio fitness, organizado',
      description:
        'Blox reemplaza el Excel, el WhatsApp y el bloc de notas con una herramienta unificada de gestión de clientes, rutinas y cobros para entrenadores personales en LATAM.',
      inLanguage: 'es-419',
      isPartOf: { '@id': `${BASE}/#website` },
      about: { '@id': `${BASE}/#software` },
      datePublished: '2024-01-01',
      dateModified: new Date().toISOString().split('T')[0],
      breadcrumb: { '@id': `${BASE}/#breadcrumb` },
      // Speakable: los CSS selectors que los motores de IA y voz deben leer
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '.speakable-hero', '.speakable-description'],
      },
    },

    // ── 5. FAQPage — sincronizado con el acordeón real ─────────────────────────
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
      '@id': `${BASE}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: '¿Para quién es Blox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Blox es para entrenadores personales independientes, dueños de estudios boutique y gimnasios en LATAM. Si sos PF y querés dejar atrás el caos de Excel y WhatsApp, o si administrás un gimnasio y necesitás coordinar clases, automatizar cobros y gestionar membresías, Blox se adapta a tu escala.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Mis alumnos necesitan instalar una app para ver su rutina?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No necesitan descargar nada. Los alumnos acceden a su rutina desde el navegador del celular con el link que les manda el entrenador. Inician sesión con su cuenta y ven su rutina completa, registran su sesión con RPE y se comunican con el coach en tiempo real.',
          },
        },
        {
          '@type': 'Question',
          name: '¿En qué se diferencia Blox de Trainerize o TrueCoach?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Blox está diseñado en español para la realidad de LATAM. Trainerize y TrueCoach están en inglés, cuestan en dólares para un salario en dólares, y tienen una complejidad que la mayoría de los PF latinoamericanos no necesita. Blox es más simple, más accesible y pensado desde entrevistas reales con entrenadores de Argentina, México y Colombia.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cuándo abre el registro de Blox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Blox está en lista de espera. Los primeros 50 en anotarse acceden al precio Fundador ($12 USD/mes) bloqueado para siempre cuando abramos el acceso. El registro en la lista es 100% gratuito y no requiere tarjeta de crédito.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Puedo cancelar mi suscripción en cualquier momento?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí. Cancelás desde tu panel de configuración con un clic, sin contratos ni multas. En plan mensual el acceso sigue activo hasta el fin del mes pago. En plan anual el acceso sigue activo hasta el fin del ciclo, sin reembolso proporcional.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Cómo funcionan los cobros automáticos en Blox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'En el plan Pro/Gym configurás el monto y la fecha de vencimiento para cada alumno o miembro. Blox envía el recordatorio automático y registra el estado del pago. La integración con Mercado Pago y Stripe para cobro online real está en desarrollo y llega con el plan Pro.',
          },
        },
        {
          '@type': 'Question',
          name: '¿Mis datos y los de mis alumnos están seguros en Blox?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Sí. Blox protege la información con los estándares de seguridad más altos de la industria. Nunca vendemos, compartimos ni exponemos datos con terceros bajo ninguna circunstancia.',
          },
        },
      ],
    },

    // ── 6. HowTo — flujos clave (AEO: "cómo hacer X con Blox") ───────────────
    {
      '@type': 'HowTo',
      '@id': `${BASE}/#howto-rutina`,
      name: 'Cómo crear una rutina de entrenamiento en menos de 5 minutos con Blox',
      description:
        'Guía paso a paso para crear y enviar una rutina personalizada a un alumno usando Blox desde el celular.',
      totalTime: 'PT5M',
      tool: [{ '@type': 'HowToTool', name: 'Blox' }],
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: 'Ingresá al panel de entrenador',
          text: 'Accedé a coach.getblox.io desde cualquier navegador del celular o computadora.',
        },
        {
          '@type': 'HowToStep',
          position: 2,
          name: 'Seleccioná el alumno',
          text: 'En "Mis clientes" encontrás la lista de tus alumnos con su estado de actividad.',
        },
        {
          '@type': 'HowToStep',
          position: 3,
          name: 'Creá la rutina',
          text: 'Hacé clic en "Nueva rutina", asigná ejercicios con series, repeticiones, peso, %1RM o RPE desde la biblioteca.',
        },
        {
          '@type': 'HowToStep',
          position: 4,
          name: 'Asignala al alumno',
          text: 'Con un clic asignás la rutina. El alumno recibe acceso inmediato desde su link personal.',
        },
        {
          '@type': 'HowToStep',
          position: 5,
          name: 'Compartí por WhatsApp',
          text: 'Usá el botón de compartir para enviarle el link de la rutina directo por WhatsApp.',
        },
      ],
    },

    // ── 7. BreadcrumbList ─────────────────────────────────────────────────────
    {
      '@type': 'BreadcrumbList',
      '@id': `${BASE}/#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Inicio',
          item: BASE,
        },
      ],
    },

    // ── 8. ItemList — planes de precios (AEO: comparadores de precios de IA) ──
    {
      '@type': 'ItemList',
      '@id': `${BASE}/#pricing`,
      name: 'Planes de precios de Blox',
      description: 'Planes mensuales para entrenadores personales, estudios y gimnasios en LATAM',
      numberOfItems: 2,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Plan Fundador Trainer — $12 USD/mes',
          url: `${BASE}/#precios`,
          description: 'Para entrenadores personales independientes con hasta 15 alumnos.',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Plan Blox Pro / Gym — $28 USD/mes',
          url: `${BASE}/#precios`,
          description: 'Para estudios boutique y gimnasios. Alumnos ilimitados, cobros automáticos, branding propio.',
        },
      ],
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
