import type { Metadata } from 'next'
import Link from 'next/link'
import { Bell, LayoutDashboard, CalendarDays, Smartphone, ShieldCheck, ArrowRight } from 'lucide-react'
import { Section } from '@/components/teams/ui/section'
import { SectionLabel } from '@/components/teams/ui/section-label'
import { Reveal } from '@/components/teams/ui/reveal'
import { AccessButton } from '@/components/teams/ui/access-button'
import { FeatureCTABanner } from '@/components/teams/feature/feature-cta-banner'

export const metadata: Metadata = {
  title: 'Funcionalidades — El ecosistema BLOX, pieza por pieza | Blox',
  description:
    'Todo lo que BLOX hace para que cuidar a tu gente sea parte de entrenarla: alertas de bienestar, dashboard del coach, gestión, app del atleta y permisos.',
  alternates: { canonical: 'https://www.getblox.io/funcionalidades' },
}

const FEATURES: { icon: typeof Bell; name: string; desc: string; href: string }[] = [
  {
    icon: Bell,
    name: 'Alertas de bienestar',
    desc: 'Detectá ausencias, dolor y fatiga antes de que sean un problema. El cuidado que se adelanta.',
    href: '/funcionalidades/alertas-de-bienestar',
  },
  {
    icon: LayoutDashboard,
    name: 'Dashboard del coach',
    desc: 'Planificá con plantillas y leé la fatiga real del plantel, sin horas extra.',
    href: '/funcionalidades/dashboard-del-coach',
  },
  {
    icon: CalendarDays,
    name: 'Gestión del club',
    desc: 'Calendario, convocatorias, roster multi-equipo y altas médicas en una sola consola.',
    href: '/funcionalidades/gestion-del-club',
  },
  {
    icon: Smartphone,
    name: 'App del atleta',
    desc: 'Plan del día, marcas, evolución y ranking sano. El progreso que se siente tuyo.',
    href: '/funcionalidades/app-del-atleta',
  },
  {
    icon: ShieldCheck,
    name: 'Permisos y multi-equipo',
    desc: 'Roles y permisos reales: cada uno ve lo que le toca, en varios equipos.',
    href: '/funcionalidades/permisos-y-multiequipo',
  },
]

export default function FuncionalidadesIndexPage() {
  return (
    <>
      <Section className="pt-32 sm:pt-36">
        <div className="mx-auto max-w-[820px] text-center">
          <Reveal className="flex justify-center">
            <SectionLabel>El ecosistema</SectionLabel>
          </Reveal>
          <Reveal delay={0.06} as="h1">
            <span className="mt-6 block text-[40px] font-medium leading-[1.04] tracking-[-0.035em] text-white sm:text-[54px] lg:text-[62px]">
              El ecosistema,{' '}
              <span className="teams-shimmer bg-gradient-to-r from-[var(--blox-mint)] via-[var(--blox-soft-mint)] to-[var(--blox-mint)] bg-clip-text text-transparent">
                pieza por pieza.
              </span>
            </span>
          </Reveal>
          <Reveal delay={0.12} as="p">
            <span className="mx-auto mt-6 block max-w-[620px] text-[16.5px] leading-[1.6] text-white/70 sm:text-[18.5px]">
              Todo lo que BLOX hace para que cuidar a tu gente sea parte de entrenarla.
              Entrá a cada pieza y mirá cómo funciona, paso a paso.
            </span>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="mt-9 flex justify-center">
              <AccessButton>Empezar ahora</AccessButton>
            </div>
          </Reveal>
        </div>
      </Section>

      <Section className="border-t border-[var(--blox-border)] !pt-0">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, name, desc, href }, i) => (
            <Reveal key={href} delay={0.05 * i}>
              <Link
                href={href}
                className="teams-card group flex h-full flex-col rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-7"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                  <Icon className="size-6" strokeWidth={1.6} aria-hidden />
                </span>
                <h2 className="mt-5 text-[19px] font-semibold tracking-[-0.01em] text-white">{name}</h2>
                <p className="mt-2.5 flex-1 text-[14.5px] leading-[1.6] text-white/60">{desc}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--blox-mint)]">
                  Ver cómo funciona
                  <ArrowRight
                    className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    strokeWidth={2}
                    aria-hidden
                  />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Section>

      <FeatureCTABanner title="Un ecosistema que cuida a tu gente. Probalo." />
    </>
  )
}
