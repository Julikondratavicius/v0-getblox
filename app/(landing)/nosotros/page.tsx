import type { Metadata, Viewport } from 'next'
import { ArrowRight } from 'lucide-react'
import { AccessRequestProvider } from '@/components/teams/request-access'
import { TeamsNavbar } from '@/components/teams/teams-navbar'
import { LandingFooter } from '@/components/landing-footer'
import { Section } from '@/components/teams/ui/section'
import { SectionLabel } from '@/components/teams/ui/section-label'
import { Reveal } from '@/components/teams/ui/reveal'
import { AccessButton } from '@/components/teams/ui/access-button'
import { BloxButton } from '@/components/teams/ui/blox-button'

export const metadata: Metadata = {
  title: 'Nosotros — El rendimiento empieza por el cuidado | Blox',
  description:
    'Somos el equipo que cree que la mejor forma de rendir es cuidando a quien entrena. Construimos el ecosistema de performance y cuidado para alumnos, cuerpo técnico y clubes de LATAM.',
  alternates: { canonical: 'https://www.getblox.io/nosotros' },
}

export const viewport: Viewport = {
  themeColor: '#0C0E0B',
}

export default function NosotrosPage() {
  return (
    <AccessRequestProvider>
      <div className="blox-teams relative min-h-screen overflow-x-hidden">
        <TeamsNavbar />
        <main>
          {/* Hero */}
          <Section className="pt-32 sm:pt-36">
            <div className="mx-auto max-w-[860px] text-center">
              <Reveal className="flex justify-center">
                <SectionLabel>Nosotros</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="h1">
                <span className="mt-6 block text-[40px] font-medium leading-[1.04] tracking-[-0.04em] text-white sm:text-[56px] lg:text-[64px]">
                  El rendimiento empieza por{' '}
                  <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
                    el cuidado.
                  </span>
                </span>
              </Reveal>
              <Reveal delay={0.12} as="p">
                <span className="mx-auto mt-7 block max-w-[620px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[19px]">
                  No somos otra planilla ni otro chat. Somos el equipo que cree que la mejor
                  forma de rendir es cuidando a quien entrena — y construimos el ecosistema
                  para que eso sea posible en toda LATAM.
                </span>
              </Reveal>
            </div>
          </Section>

          {/* El porqué */}
          <Section className="border-t border-[var(--blox-border)]">
            <div className="mx-auto max-w-[760px]">
              <Reveal>
                <SectionLabel>El porqué</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="h2">
                <span className="mt-6 block text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[38px]">
                  Vimos el mismo problema en todos lados.
                </span>
              </Reveal>
              <Reveal delay={0.12} as="p">
                <span className="mt-6 block text-[16.5px] leading-[1.7] text-white/65 sm:text-[18px]">
                  Coaches geniales perdiendo sus noches en Excel. Atletas que se iban sin
                  que nadie notara que algo andaba mal. Clubes cuidando de memoria a decenas
                  de personas. La información para cuidar mejor existía — pero estaba rota,
                  dispersa, llegando siempre tarde.{' '}
                  <span className="text-white">Nos propusimos juntarla.</span>
                </span>
              </Reveal>
            </div>
          </Section>

          {/* La creencia */}
          <Section className="border-t border-[var(--blox-border)]">
            <div className="mx-auto max-w-[820px] text-center">
              <Reveal className="flex justify-center">
                <SectionLabel>La creencia</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="p">
                <span className="mt-7 block text-[24px] font-medium leading-[1.32] tracking-[-0.02em] text-white/80 sm:text-[32px]">
                  El rendimiento que dura no se mide solo en resultados. Se sostiene cuando
                  hay alguien que cuida cómo se llega.
                </span>
              </Reveal>
            </div>
          </Section>

          {/* Lo que construimos */}
          <Section className="border-t border-[var(--blox-border)]">
            <div className="mx-auto max-w-[760px]">
              <Reveal>
                <SectionLabel>Lo que construimos</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="h2">
                <span className="mt-6 block text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[38px]">
                  Un ecosistema alrededor del atleta.
                </span>
              </Reveal>
              <Reveal delay={0.12} as="p">
                <span className="mt-6 block text-[16.5px] leading-[1.7] text-white/65 sm:text-[18px]">
                  Una app para el atleta, herramientas para el cuerpo técnico y una consola
                  para el club — conectadas por un mismo hilo de cuidado. Cada pieza existe
                  para que la persona en el centro llegue más lejos, acompañada.
                </span>
              </Reveal>
              <Reveal delay={0.18}>
                <BloxButton href="/funcionalidades" variant="secondary" size="lg" className="mt-8">
                  Conocé cada pieza
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
                </BloxButton>
              </Reveal>
            </div>
          </Section>

          {/* Hacia dónde vamos */}
          <Section className="border-t border-[var(--blox-border)]">
            <div className="mx-auto max-w-[760px]">
              <Reveal>
                <SectionLabel>Hacia dónde vamos</SectionLabel>
              </Reveal>
              <Reveal delay={0.06} as="h2">
                <span className="mt-6 block text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-white sm:text-[38px]">
                  Que cuidar sea el estándar,{' '}
                  <span className="text-[var(--blox-mint)]">no la excepción.</span>
                </span>
              </Reveal>
              <Reveal delay={0.12} as="p">
                <span className="mt-6 block text-[16.5px] leading-[1.7] text-white/65 sm:text-[18px]">
                  Empezamos con un club y algunos atletas. Vamos por un futuro donde cada
                  club, box y equipo de la región pueda cuidar a su gente con la misma
                  facilidad con la que hoy la entrena. Recién arrancamos — y estás a tiempo
                  de ser parte.
                </span>
              </Reveal>
            </div>
          </Section>

          {/* CTA */}
          <Section className="relative border-t border-[var(--blox-border)]">
            <div
              className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[360px] w-[600px] max-w-[92vw] -translate-x-1/2 rounded-full opacity-60 blur-[120px]"
              style={{ background: 'radial-gradient(closest-side, rgba(90,228,147,0.16), transparent)' }}
              aria-hidden
            />
            <div className="relative mx-auto max-w-[720px] text-center">
              <Reveal as="h2">
                <span className="block text-[30px] font-medium leading-[1.1] tracking-[-0.03em] text-white sm:text-[44px]">
                  Sumate al equipo que cuida el rendimiento.
                </span>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <AccessButton>Pedir acceso</AccessButton>
                  <BloxButton href="mailto:getbloxapp@gmail.com" variant="secondary" size="lg">
                    Hablar con nosotros
                  </BloxButton>
                </div>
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
