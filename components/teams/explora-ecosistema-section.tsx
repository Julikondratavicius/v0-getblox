import Link from 'next/link'
import { Bell, LayoutDashboard, CalendarDays, Smartphone, ShieldCheck, ArrowUpRight } from 'lucide-react'
import { Section } from './ui/section'
import { SectionLabel } from './ui/section-label'
import { Reveal } from './ui/reveal'

const FEATURES: { icon: typeof Bell; name: string; benefit: string; href: string }[] = [
  { icon: Bell, name: 'Alertas de bienestar', benefit: 'El cuidado que se adelanta.', href: '/funcionalidades/alertas-de-bienestar' },
  { icon: LayoutDashboard, name: 'Dashboard del coach', benefit: 'Planificá sin horas extra.', href: '/funcionalidades/dashboard-del-coach' },
  { icon: CalendarDays, name: 'Gestión del club', benefit: 'Calendario, convocatorias y roster.', href: '/funcionalidades/gestion-del-club' },
  { icon: Smartphone, name: 'App del atleta', benefit: 'Progreso, marcas y pertenencia.', href: '/funcionalidades/app-del-atleta' },
  { icon: ShieldCheck, name: 'Permisos y multi-equipo', benefit: 'Roles y control por rol.', href: '/funcionalidades/permisos-y-multiequipo' },
]

export function ExploraEcosistemaSection() {
  return (
    <Section id="funcionalidades" className="border-t border-[var(--blox-border)]">
      <div className="mx-auto max-w-[720px] text-center">
        <Reveal className="flex justify-center">
          <SectionLabel>Explorá el ecosistema</SectionLabel>
        </Reveal>
        <Reveal delay={0.06} as="h2">
          <span className="mt-6 block text-[30px] font-medium leading-[1.12] tracking-[-0.03em] text-white sm:text-[42px] lg:text-[48px]">
            Cada parte, <span className="text-[var(--blox-mint)]">contada a fondo.</span>
          </span>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, name, benefit, href }, i) => (
          <Reveal key={href} delay={0.05 * i}>
            <Link
              href={href}
              className="teams-card group flex h-full flex-col rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] p-6"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[rgba(90,228,147,0.1)] text-[var(--blox-mint)]">
                  <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                </span>
                <ArrowUpRight
                  className="size-5 text-white/30 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--blox-mint)]"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
              <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.01em] text-white">{name}</h3>
              <p className="mt-1.5 text-[14px] leading-[1.5] text-white/55">{benefit}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </Section>
  )
}
