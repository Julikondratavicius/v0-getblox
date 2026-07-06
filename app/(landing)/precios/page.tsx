import type { Metadata, Viewport } from 'next'
import { ArrowRight } from 'lucide-react'
import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { LandingFooter } from '@/components/landing-footer'
import { Section } from '@/components/teams/ui/section'
import { SectionLabel } from '@/components/teams/ui/section-label'
import { Reveal } from '@/components/teams/ui/reveal'
import { PricingSection } from '@/components/teams/pricing-section'
import { PricingCompare } from '@/components/teams/pricing-compare'
import { FeatureFAQ } from '@/components/teams/feature/feature-faq'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

export const metadata: Metadata = {
  title: 'Precios — Un plan para cada estructura | Blox',
  description:
    'Planes en dólares para coaches, boxes, clubes y organizaciones, con 20% off anual. Free, Coach, Box, Club / Red y A medida. Cada plan arranca con una demo.',
  alternates: { canonical: 'https://www.getblox.io/precios' },
}

export const viewport: Viewport = {
  themeColor: '#0C0E0B',
}

const FAQ = [
  { q: '¿Los precios están en dólares?', a: 'Sí, todos los planes se cobran en USD. Podés pagar mensual o anual — al año tenés un 20% de descuento.' },
  { q: '¿Puedo cambiar de plan cuando quiera?', a: 'Sí. Subís o bajás de plan cuando quieras, sin penalidades ni permanencia.' },
  { q: '¿Hay contrato o permanencia?', a: 'No. Cancelás cuando quieras; no atamos a nadie con contratos.' },
  { q: '¿Qué pasa si supero el límite de atletas?', a: 'Te avisamos y pasás al plan que corresponda, sin cortes ni sorpresas en el medio.' },
  { q: '¿Cómo empiezo?', a: 'Agendás una demo con nuestro equipo: te mostramos el producto, entendemos tu estructura y activamos tu cuenta con el plan que mejor te sirva.' },
  { q: '¿Y si soy una organización muy grande?', a: 'El plan A medida es para eso: nos sentamos, entendemos tu escala y armamos algo hecho para tu volumen.' },
]

export default function PreciosPage() {
  return (
    <AccessRequestProvider>
      <div className="blox-teams relative min-h-screen overflow-x-hidden">
        <TeamsNavbar />
        <main>
          {/* Hero */}
          <Section className="pt-32 sm:pt-36">
            <div className="mx-auto max-w-[820px] text-center">
              <Reveal className="flex justify-center">
                <SectionLabel>Precios</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="h1">
                <span className="mt-6 block text-[40px] font-medium leading-[1.04] tracking-[-0.035em] text-white sm:text-[54px] lg:text-[62px]">
                  Un plan para cada{' '}
                  <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
                    estructura.
                  </span>
                </span>
              </Reveal>
              <Reveal delay={0.12} as="p">
                <span className="mx-auto mt-6 block max-w-[600px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[18.5px]">
                  Empezá donde estás y escalá cuando crezcas. Precios en dólares, con 20% off
                  si pagás al año. Cada plan arranca con una demo con nuestro equipo.
                </span>
              </Reveal>
            </div>
          </Section>

          <div className="pt-2 sm:pt-4">
            <PricingSection />
          </div>

          <PricingCompare />

          <FeatureFAQ items={FAQ} />

          {/* CTA final → demo */}
          <Section className="relative border-t border-[var(--blox-border)]">
            <div
              className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[340px] w-[580px] max-w-[92vw] -translate-x-1/2 rounded-full opacity-60 blur-[120px]"
              style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.16), transparent)' }}
              aria-hidden
            />
            <div className="relative mx-auto max-w-[680px] text-center">
              <Reveal as="h2">
                <span className="block text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[44px]">
                  ¿No sabés qué plan te conviene?
                </span>
              </Reveal>
              <Reveal delay={0.08} as="p">
                <span className="mx-auto mt-5 block max-w-[520px] text-[16.5px] leading-[1.6] text-white/70">
                  Agendá una demo. Miramos tu estructura juntos y te decimos exactamente cuál te sirve.
                </span>
              </Reveal>
              <Reveal delay={0.14}>
                <a
                  href={DEMO_CALENDLY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="teams-sweep mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] px-8 text-[15.5px] font-semibold text-[var(--blox-deep)] shadow-[0_10px_30px_-8px_rgba(90,228,147,0.5)] transition-colors hover:bg-[var(--blox-soft-mint)]"
                >
                  Agendar demo
                  <ArrowRight className="size-4" strokeWidth={2.2} aria-hidden />
                </a>
              </Reveal>
            </div>
          </Section>
        </main>
        <div className="relative z-[1]">
          <LandingFooter forceDark />
        </div>
      </div>
    </AccessRequestProvider>
  )
}
