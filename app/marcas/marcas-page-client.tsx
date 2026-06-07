'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Users, TrendingUp, Target, Zap, Mail } from 'lucide-react'
import { SiteNavbar } from '@/components/site-navbar'
import { LandingFooter } from '@/components/landing-footer'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-50px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const STATS = [
  { value: '5,000+', label: 'atletas activos en la plataforma' },
  { value: '200+',   label: 'coaches usando Blox en LATAM' },
  { value: '10×',    label: 'más engagement que redes sociales fitness' },
  { value: 'LATAM',  label: 'Argentina, México, Colombia, Chile' },
]

const BENEFITS = [
  {
    icon: Target,
    title: 'Audiencia de alta intención',
    desc:  'Los atletas y coaches de Blox son consumidores activos de equipamiento, suplementación, indumentaria y servicios de fitness. No es una audiencia pasiva.',
  },
  {
    icon: Users,
    title: 'Comunidad, no publicidad',
    desc:  'Tus activaciones llegan dentro del contexto del entrenamiento — el WOD del día, la rutina semanal, el leaderboard post-competencia. Máxima relevancia.',
  },
  {
    icon: TrendingUp,
    title: 'LATAM fitness en crecimiento',
    desc:  'El fitness funcional en LATAM creció más del 40% en los últimos 3 años. Llegá ahora, antes de que todos los demás lleguen.',
  },
  {
    icon: Zap,
    title: 'Formatos flexibles',
    desc:  'Desde menciones en el hub de HYROX hasta activaciones dentro de la app del atleta. Armamos el formato según tu objetivo de marca.',
  },
]

const FORMATS = [
  {
    name: 'Hub HYROX',
    desc: 'Presencia en el hub de contenidos HYROX de Blox — el recurso de referencia para atletas que se preparan para competir en Argentina y LATAM.',
  },
  {
    name: 'Newsletter',
    desc: 'Mención en el newsletter de coaches y atletas. Comunidad de alto engagement, no de volumen.',
  },
  {
    name: 'App del atleta',
    desc: 'Activaciones dentro de la experiencia del atleta en Blox — antes del WOD, después de registrar un PR, en el leaderboard.',
  },
  {
    name: 'Co-branding',
    desc: 'Eventos y competencias patrocinadas, contenido conjunto, acceso a la comunidad de coaches para activaciones en box.',
  },
]

export function MarcasPageClient() {
  const reduce = useReducedMotion()
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <>
      <SiteNavbar />

      {/* Hero */}
      <header className="relative overflow-hidden bg-background px-4 pb-20 pt-28 sm:px-8 sm:pb-28 sm:pt-32">
        <div
          className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
          aria-hidden
          style={{
            width: 900,
            height: 500,
            background: 'radial-gradient(ellipse at 50% 0%, rgba(42,107,74,0.09) 0%, transparent 70%)',
          }}
        />
        <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
          <motion.div {...fU(0)}>
            <span className="inline-flex items-center rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-primary)]">
              Marcas y Partners
            </span>
          </motion.div>

          <motion.h1
            className="mt-5 w-full max-w-[820px] text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[52px] md:text-[64px]"
            {...fU(0.08)}
          >
            Llegá a la comunidad fitness más{' '}
            <span className="text-[var(--color-primary)]">comprometida de LATAM.</span>
          </motion.h1>

          <motion.p
            className="mt-5 max-w-[540px] text-base leading-[1.65] text-muted-foreground sm:text-lg"
            {...fU(0.16)}
          >
            Blox conecta tu marca con coaches y atletas de fitness funcional que entrenan en serio.
            No impresiones vacías — audiencia activa con alta intención de compra.
          </motion.p>

          <motion.div
            className="mt-8 grid w-full max-w-[440px] grid-cols-1 gap-3 sm:grid-cols-2"
            {...fU(0.24)}
          >
            <a
              href="mailto:hola@getblox.io?subject=Partnership Blox"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#2a6b4a] px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
            >
              <Mail className="size-4" />
              Hablemos
            </a>
            <Link
              href="/coaches"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border bg-card px-6 py-3.5 text-[15px] font-semibold text-foreground transition-all hover:border-[var(--color-primary)]/30 active:scale-[0.98]"
            >
              Ver la plataforma
              <ArrowRight className="size-4" />
            </Link>
          </motion.div>
        </div>
      </header>

      {/* Stats */}
      <section className="bg-[var(--color-section-alt)] px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-[1000px]">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {STATS.map((s, i) => (
              <motion.div key={s.label} className="text-center" {...fU(i * 0.06)}>
                <p className="text-[30px] font-semibold text-[var(--color-primary)] sm:text-[38px]">{s.value}</p>
                <p className="mt-1 text-[13px] leading-[1.5] text-muted-foreground">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Por qué Blox */}
      <section className="bg-background px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1100px]">
          <motion.div className="mb-14 text-center" {...fU(0)}>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Por qué Blox
            </p>
            <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[44px]">
              ¿Por qué asociarte con Blox?
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] text-[16px] leading-[1.7] text-muted-foreground">
              El fitness funcional en LATAM tiene una audiencia pequeña, comprometida y con poder
              adquisitivo. Blox es el punto de contacto digital de esa audiencia.
            </p>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-2">
            {BENEFITS.map((b, i) => (
              <motion.div
                key={b.title}
                className="rounded-[20px] border border-border bg-card p-7"
                {...fU(i * 0.08)}
              >
                <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-[var(--color-avatar-bg)] text-[var(--color-primary)]">
                  <b.icon className="size-5" />
                </div>
                <h3 className="mb-2 text-[17px] font-semibold text-foreground">{b.title}</h3>
                <p className="text-[14px] leading-[1.7] text-muted-foreground">{b.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Formatos */}
      <section className="bg-[var(--color-section-alt)] px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[900px]">
          <motion.div className="mb-12 text-center" {...fU(0)}>
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Formatos
            </p>
            <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-foreground sm:text-[44px]">
              Formas de colaborar
            </h2>
            <p className="mx-auto mt-4 max-w-[440px] text-[16px] leading-[1.7] text-muted-foreground">
              Armamos el formato según tu objetivo. Si tenés otra idea, también la evaluamos.
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FORMATS.map((f, i) => (
              <motion.div
                key={f.name}
                className="rounded-[20px] border border-border bg-card px-6 py-5"
                {...fU(0.06 + i * 0.06)}
              >
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="size-2 rounded-full bg-[var(--color-primary)]" />
                  <h3 className="text-[15px] font-semibold text-foreground">{f.name}</h3>
                </div>
                <p className="text-[13px] leading-[1.65] text-muted-foreground">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="bg-[var(--color-section-alt)] px-4 py-16 sm:px-16 sm:py-28">
        <motion.div
          className="mx-auto flex max-w-[768px] flex-col items-center gap-6 text-center"
          {...fU(0)}
        >
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
            Próximo paso
          </p>
          <h2 className="text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[44px]">
            Hablemos de tu marca
          </h2>
          <p className="max-w-[480px] text-lg leading-[1.6] text-muted-foreground">
            Mandanos un mail contándonos tu marca y qué objetivo tenés. Respondemos en 24 horas
            con una propuesta específica para vos.
          </p>
          <a
            href="mailto:hola@getblox.io?subject=Partnership Blox"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-8 py-4 text-[16px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
          >
            <Mail className="size-4" />
            hola@getblox.io
          </a>
          <p className="text-[13px] text-muted-foreground">
            Actualmente estamos construyendo las primeras colaboraciones — si llegás ahora, llegás en el mejor momento.
          </p>
        </motion.div>
      </section>

      <LandingFooter />
    </>
  )
}
