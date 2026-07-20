import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  BadgePercent,
  BarChart3,
  BookOpen,
  Box,
  Check,
  Droplets,
  Dumbbell,
  Gift,
  HeartPulse,
  MapPin,
  MessageCircle,
  PackageOpen,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trophy,
  UsersRound,
  Zap,
} from 'lucide-react'
import { LandingFooter } from '@/components/landing-footer'
import { PartnerApplicationForm } from '@/components/partners/partner-application-form'
import { Reveal } from '@/components/teams/ui/reveal'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'

const CATEGORIES = [
  'Recovery',
  'Nutrición',
  'Hidratación',
  'Bienestar',
  'Equipamiento',
  'Indumentaria',
  'Tecnología deportiva',
  'Salud y prevención',
]

const WAYS_TO_JOIN = [
  {
    icon: BadgePercent,
    title: 'Beneficio exclusivo',
    description: 'Un código o condición especial que tenga valor real para la comunidad.',
  },
  {
    icon: PackageOpen,
    title: 'Sampling',
    description: 'Producto en manos de atletas, planteles y staffs en el momento indicado.',
  },
  {
    icon: Box,
    title: 'Packs deportivos',
    description: 'Recovery kits, hydration packs o soluciones pensadas para un equipo.',
  },
  {
    icon: Zap,
    title: 'Activaciones',
    description: 'Experiencias presenciales que conectan producto, educación y práctica.',
  },
  {
    icon: BookOpen,
    title: 'Educación',
    description: 'Guías, charlas y protocolos aplicables al día a día del atleta.',
  },
  {
    icon: Gift,
    title: 'Premios',
    description: 'Reconocimientos por constancia, hitos y participación del equipo.',
  },
]

const BRAND_VALUE = [
  { icon: MapPin, title: 'Contexto real', text: 'Tu marca aparece donde el producto tiene sentido.' },
  { icon: UsersRound, title: 'Comunidad', text: 'Relación con atletas, staffs, equipos y clubes.' },
  { icon: ScanLine, title: 'Acción medible', text: 'Códigos, links, canjes, interés y feedback.' },
  { icon: MessageCircle, title: 'Aprendizaje directo', text: 'Escuchá a quienes realmente usan tu producto.' },
  { icon: Trophy, title: 'Contenido auténtico', text: 'Historias y experiencias con deportistas reales.' },
  { icon: ShieldCheck, title: 'Alianza recurrente', text: 'Empezamos con un piloto y escalamos lo que funciona.' },
]

const ACTIVATIONS = [
  {
    number: '01',
    title: 'Recovery Session',
    label: 'Recuperación',
    text: 'Una sesión en club con demo, circuito práctico, contenido y un beneficio para jugadores.',
  },
  {
    number: '02',
    title: 'Nutrition & Hydration Day',
    label: 'Nutrición',
    text: 'Educación pre y post entreno, sampling, pack para el plantel y código exclusivo.',
  },
  {
    number: '03',
    title: 'Athlete Care Day',
    label: 'Bienestar',
    text: 'Hábitos, descanso, prevención y recuperación alrededor de una experiencia de equipo.',
  },
]

const STEPS = [
  ['Nos conocemos', 'Una llamada corta para entender la marca y el objetivo.'],
  ['Diseñamos el aporte', 'Beneficio, producto, contenido o activación.'],
  ['Activamos un piloto', 'En BLOX, un club o una comunidad concreta.'],
  ['Medimos', 'Interés, canjes, participación, feedback y contenido.'],
  ['Escalamos', 'Si funciona, lo llevamos a más equipos y momentos.'],
]

export function PartnersLanding() {
  return (
    <div className="blox-teams relative min-h-screen overflow-x-hidden bg-[var(--blox-deep)]">
      <PartnersLandingHeader />

      <main>
        <section className="relative flex min-h-[100svh] items-center overflow-hidden border-b border-white/[0.07] px-5 pb-20 pt-28 sm:px-10 lg:px-16">
          <div className="partners-orbit pointer-events-none absolute -right-[18rem] top-[-18rem] size-[48rem] rounded-full border border-[rgba(90,228,147,0.12)]" aria-hidden />
          <div className="pointer-events-none absolute left-[12%] top-[18%] size-2 rounded-full bg-[var(--blox-mint)] shadow-[0_0_36px_rgba(90,228,147,0.8)]" aria-hidden />

          <div className="relative z-[1] mx-auto grid w-full max-w-[1180px] items-center gap-16 lg:grid-cols-[1.08fr_0.92fr]">
            <div>
              <Reveal>
                <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(90,228,147,0.2)] bg-[rgba(90,228,147,0.07)] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-mint)]">
                  <Sparkles className="size-3.5" aria-hidden />
                  Blox Partners
                </div>
              </Reveal>
              <Reveal delay={0.05} as="h1">
                <span className="mt-6 block max-w-[780px] text-[clamp(46px,7.5vw,96px)] font-medium leading-[0.94] tracking-[-0.055em] text-white">
                  Marcas que cuidan al{' '}
                  <span className="text-[var(--blox-mint)]">atleta.</span>
                </span>
              </Reveal>
              <Reveal delay={0.1} as="p">
                <span className="mt-7 block max-w-[640px] text-[17px] leading-[1.65] text-white/62 sm:text-[20px]">
                  Conectamos marcas seleccionadas con clubes, staffs y comunidades deportivas para crear beneficios, experiencias y contenido que aporten valor real al entrenamiento, la recuperación y el cuidado del jugador.
                </span>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <a
                    href="#sumarte"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] px-6 py-3.5 text-[14px] font-semibold text-[var(--blox-deep)] transition-[background-color,transform] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97]"
                  >
                    Quiero ser partner
                    <ArrowRight className="size-4" aria-hidden />
                  </a>
                  <Link
                    href="/partners/deck"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.025] px-6 py-3.5 text-[14px] font-semibold text-white transition-[border-color,background-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.05] active:scale-[0.97]"
                  >
                    Ver la propuesta completa
                  </Link>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.12}>
              <EcosystemVisual />
            </Reveal>
          </div>
        </section>

        <section className="relative border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto max-w-[1180px]">
            <div className="grid gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:items-end">
              <Reveal>
                <div>
                  <SectionEyebrow number="01">La oportunidad</SectionEyebrow>
                  <h2 className="mt-6 max-w-[660px] text-[38px] font-medium leading-[1.02] tracking-[-0.04em] text-white sm:text-[56px]">
                    El atleta necesita más que entrenar.{' '}
                    <span className="text-white/40">Necesita ser cuidado.</span>
                  </h2>
                </div>
              </Reveal>
              <Reveal delay={0.08}>
                <p className="max-w-[600px] text-[17px] leading-[1.7] text-white/58">
                  Las marcas tienen productos útiles. Los clubes necesitan aliados que aporten valor. BLOX conecta ambos mundos en el momento donde la nutrición, la hidratación, la recuperación y el bienestar dejan de ser publicidad y se vuelven parte de la experiencia deportiva.
                </p>
              </Reveal>
            </div>

            <div className="mt-14 grid gap-4 md:grid-cols-3">
              {[
                [Dumbbell, 'Entrena', 'Preparación, carga y rendimiento.'],
                [Activity, 'Compite', 'Exigencia, foco y pertenencia.'],
                [HeartPulse, 'Se recupera', 'Descanso, prevención y vuelta al juego.'],
              ].map(([Icon, title, text], index) => {
                const IconComponent = Icon as typeof Dumbbell
                return (
                  <Reveal key={title as string} delay={index * 0.05}>
                    <div className="partners-card rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6 sm:p-7">
                      <IconComponent className="size-5 text-[var(--blox-mint)]" aria-hidden />
                      <h3 className="mt-8 text-[20px] font-semibold text-white">{title as string}</h3>
                      <p className="mt-2 text-[14px] leading-6 text-white/48">{text as string}</p>
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </section>

        <section className="relative border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto max-w-[1180px]">
            <Reveal className="mx-auto max-w-[820px] text-center">
              <SectionEyebrow number="02" centered>Qué es Blox Partners</SectionEyebrow>
              <h2 className="mt-6 text-[38px] font-medium leading-[1.05] tracking-[-0.04em] text-white sm:text-[58px]">
                Una red construida alrededor del{' '}
                <span className="text-[var(--blox-mint)]">cuidado.</span>
              </h2>
              <p className="mx-auto mt-6 max-w-[690px] text-[17px] leading-[1.7] text-white/58">
                No buscamos sumar marcas por sumar. Elegimos partners que puedan mejorar cómo una comunidad entrena, se recupera y sostiene mejores hábitos.
              </p>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="mt-14 flex flex-wrap justify-center gap-2.5">
                {CATEGORIES.map((category) => (
                  <span
                    key={category}
                    className="rounded-full border border-white/[0.09] bg-white/[0.025] px-4 py-2.5 text-[13px] font-medium text-white/68"
                  >
                    {category}
                  </span>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <blockquote className="mx-auto mt-16 max-w-[940px] border-y border-[rgba(90,228,147,0.18)] py-10 text-center text-[26px] font-medium leading-[1.35] tracking-[-0.025em] text-white sm:text-[38px]">
                “No es solo un descuento. Es estar presente cuando el atleta entrena, se recupera y se cuida.”
              </blockquote>
            </Reveal>
          </div>
        </section>

        <section className="border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto max-w-[1180px]">
            <Reveal>
              <SectionEyebrow number="03">Formas de sumarse</SectionEyebrow>
              <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <h2 className="max-w-[740px] text-[38px] font-medium leading-[1.04] tracking-[-0.04em] text-white sm:text-[58px]">
                  El aporte se diseña alrededor de un{' '}
                  <span className="text-white/40">momento real.</span>
                </h2>
                <p className="max-w-[370px] text-[15px] leading-6 text-white/48">
                  Empezamos por lo que tiene valor para el atleta, no por un formato publicitario cerrado.
                </p>
              </div>
            </Reveal>

            <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {WAYS_TO_JOIN.map((way, index) => (
                <Reveal key={way.title} delay={(index % 3) * 0.05}>
                  <div className="partners-card group h-full rounded-[24px] border border-white/[0.08] bg-white/[0.025] p-6">
                    <div className="flex size-10 items-center justify-center rounded-xl border border-[rgba(90,228,147,0.16)] bg-[rgba(90,228,147,0.08)] text-[var(--blox-mint)]">
                      <way.icon className="size-5" aria-hidden />
                    </div>
                    <h3 className="mt-8 text-[18px] font-semibold text-white">{way.title}</h3>
                    <p className="mt-2 text-[13.5px] leading-6 text-white/48">{way.description}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto grid max-w-[1180px] gap-14 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
            <Reveal>
              <div className="lg:sticky lg:top-28">
                <SectionEyebrow number="04">Valor para tu marca</SectionEyebrow>
                <h2 className="mt-6 text-[38px] font-medium leading-[1.04] tracking-[-0.04em] text-white sm:text-[56px]">
                  Más que visibilidad.{' '}
                  <span className="text-[var(--blox-mint)]">Contexto y prueba real.</span>
                </h2>
                <p className="mt-6 max-w-[470px] text-[16px] leading-7 text-white/52">
                  Tu producto no aparece en cualquier lugar. Aparece frente a personas que entrenan, compiten y toman decisiones ligadas a su rendimiento y bienestar.
                </p>
              </div>
            </Reveal>

            <div className="grid gap-3 sm:grid-cols-2">
              {BRAND_VALUE.map((item, index) => (
                <Reveal key={item.title} delay={(index % 2) * 0.05}>
                  <div className="rounded-[22px] border border-white/[0.08] bg-white/[0.025] p-5">
                    <item.icon className="size-5 text-[var(--blox-mint)]" aria-hidden />
                    <h3 className="mt-5 text-[16px] font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-[13px] leading-5 text-white/45">{item.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto max-w-[1180px]">
            <Reveal className="max-w-[760px]">
              <SectionEyebrow number="05">Activaciones posibles</SectionEyebrow>
              <h2 className="mt-6 text-[38px] font-medium leading-[1.04] tracking-[-0.04em] text-white sm:text-[58px]">
                Ideas que se viven,{' '}
                <span className="text-white/40">no solo se publican.</span>
              </h2>
            </Reveal>

            <div className="mt-14 grid gap-4 lg:grid-cols-3">
              {ACTIVATIONS.map((activation, index) => (
                <Reveal key={activation.title} delay={index * 0.05}>
                  <article className="partners-card relative min-h-[310px] overflow-hidden rounded-[26px] border border-white/[0.08] bg-white/[0.025] p-7">
                    <span className="absolute -right-2 -top-10 text-[120px] font-semibold tracking-[-0.08em] text-white/[0.025]" aria-hidden>
                      {activation.number}
                    </span>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--blox-mint)]">
                      {activation.label}
                    </p>
                    <h3 className="mt-20 text-[25px] font-semibold tracking-[-0.025em] text-white">
                      {activation.title}
                    </h3>
                    <p className="mt-4 text-[14px] leading-6 text-white/50">{activation.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto max-w-[1180px]">
            <Reveal className="text-center">
              <SectionEyebrow number="06" centered>Cómo arrancamos</SectionEyebrow>
              <h2 className="mt-6 text-[38px] font-medium tracking-[-0.04em] text-white sm:text-[58px]">
                Empezamos simple. Medimos. Mejoramos.
              </h2>
            </Reveal>

            <div className="relative mt-16 grid gap-8 md:grid-cols-5 md:gap-4">
              <div className="absolute left-[10%] right-[10%] top-5 hidden h-px bg-gradient-to-r from-transparent via-[rgba(90,228,147,0.28)] to-transparent md:block" aria-hidden />
              {STEPS.map(([title, text], index) => (
                <Reveal key={title} delay={index * 0.04}>
                  <div className="relative text-center md:px-2">
                    <div className="relative z-[1] mx-auto flex size-10 items-center justify-center rounded-full border border-[rgba(90,228,147,0.24)] bg-[#111611] text-[12px] font-semibold text-[var(--blox-mint)]">
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <h3 className="mt-5 text-[15px] font-semibold text-white">{title}</h3>
                    <p className="mt-2 text-[12px] leading-5 text-white/42">{text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="sumarte" className="scroll-mt-20 border-b border-white/[0.07] px-5 py-24 sm:px-10 sm:py-32 lg:px-16">
          <div className="mx-auto grid max-w-[1180px] gap-12 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
            <Reveal>
              <div>
                <SectionEyebrow number="07">Próximo paso</SectionEyebrow>
                <h2 className="mt-6 text-[42px] font-medium leading-[1.02] tracking-[-0.045em] text-white sm:text-[62px]">
                  ¿Listos para cuidar mejor al atleta?
                </h2>
                <p className="mt-6 max-w-[460px] text-[16px] leading-7 text-white/55">
                  Estamos seleccionando las primeras marcas para construir BLOX Partners junto a comunidades deportivas reales.
                </p>
                <p className="mt-8 text-[13px] text-white/38">
                  ¿Preferís escribirnos?{' '}
                  <a className="font-semibold text-white underline decoration-white/25 underline-offset-4" href="mailto:getbloxapp@gmail.com?subject=Propuesta para Blox Partners">
                    getbloxapp@gmail.com
                  </a>
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="rounded-[28px] border border-white/[0.09] bg-white/[0.025] p-5 shadow-[0_32px_100px_rgba(0,0,0,0.22)] sm:p-8">
                <PartnerApplicationForm />
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <div className="relative z-[1]">
        <LandingFooter forceDark />
      </div>
    </div>
  )
}

function PartnersLandingHeader() {
  return (
    <header className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-1.5rem)] max-w-[940px] -translate-x-1/2 items-center justify-between rounded-full border border-white/[0.09] bg-[rgba(12,14,11,0.78)] px-4 py-2.5 shadow-[0_16px_60px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:px-5">
      <div className="flex items-center gap-3">
        <TeamsLogo widthPx={76} />
        <span className="h-5 w-px bg-white/10" aria-hidden />
        <span className="text-[12px] font-semibold text-white/58">Partners</span>
      </div>
      <nav className="flex items-center gap-2" aria-label="Partners">
        <Link
          href="/partners/deck"
          className="hidden rounded-full px-3 py-2 text-[12px] font-semibold text-white/58 transition-colors hover:text-white sm:inline-flex"
        >
          Ver propuesta
        </Link>
        <a
          href="#sumarte"
          className="inline-flex rounded-full bg-[var(--blox-mint)] px-4 py-2.5 text-[12px] font-semibold text-[var(--blox-deep)] transition-[background-color,transform] duration-150 hover:bg-[var(--blox-soft-mint)] active:scale-[0.97]"
        >
          Quiero ser partner
        </a>
      </nav>
    </header>
  )
}

function SectionEyebrow({
  number,
  centered = false,
  children,
}: {
  number: string
  centered?: boolean
  children: React.ReactNode
}) {
  return (
    <div className={`flex items-center gap-2.5 ${centered ? 'justify-center' : ''}`}>
      <span className="font-mono text-[10px] font-semibold tabular-nums text-[var(--blox-mint)]">{number}</span>
      <span className="h-px w-6 bg-[rgba(90,228,147,0.35)]" aria-hidden />
      <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">{children}</span>
    </div>
  )
}

function EcosystemVisual() {
  const nodes = [
    [Droplets, 'Hidratación'],
    [HeartPulse, 'Recovery'],
    [BookOpen, 'Educación'],
    [Trophy, 'Experiencias'],
  ] as const

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[500px]">
      <div className="absolute inset-[9%] rounded-full border border-white/[0.07]" aria-hidden />
      <div className="absolute inset-[25%] rounded-full border border-[rgba(90,228,147,0.14)] bg-[radial-gradient(circle,rgba(90,228,147,0.12),rgba(90,228,147,0.02)_58%,transparent_72%)]" aria-hidden />
      <div className="absolute left-1/2 top-1/2 flex size-[126px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-[rgba(90,228,147,0.28)] bg-[#111611] shadow-[0_0_80px_rgba(90,228,147,0.12)]">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/34">Conexión</span>
        <span className="mt-1 text-[22px] font-semibold text-white">BLOX</span>
      </div>
      {nodes.map(([Icon, label], index) => {
        const positions = [
          'left-1/2 top-0 -translate-x-1/2',
          'right-0 top-1/2 -translate-y-1/2',
          'bottom-0 left-1/2 -translate-x-1/2',
          'left-0 top-1/2 -translate-y-1/2',
        ]
        return (
          <div
            key={label}
            className={`absolute ${positions[index]} flex min-w-[116px] flex-col items-center rounded-2xl border border-white/[0.09] bg-[#141613] px-4 py-3 text-center shadow-[0_18px_50px_rgba(0,0,0,0.28)]`}
          >
            <Icon className="size-4 text-[var(--blox-mint)]" aria-hidden />
            <span className="mt-2 text-[11px] font-semibold text-white/70">{label}</span>
          </div>
        )
      })}
    </div>
  )
}
