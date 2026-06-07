'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Users, TrendingUp, Target, Zap, Mail } from 'lucide-react'
import { SiteNavbar } from '@/components/site-navbar'
import { LandingFooter } from '@/components/landing-footer'

const BG   = '#0c1e14'
const SURF = '#111c15'
const TEXT = '#edeae2'
const MUTED= '#a0a89e'
const PRIM = '#4db87a'
const BORD = 'rgba(42,107,74,0.20)'
const GLOW = 'rgba(42,107,74,0.10)'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-50px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const STATS = [
  { value: '5,000+', label: 'atletas activos en la plataforma' },
  { value: '200+',   label: 'coaches usando Blox en LATAM' },
  { value: '10×',   label: 'más engagement que redes sociales fitness' },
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
      <SiteNavbar forceDark />

      {/* Hero */}
      <section
        style={{ background: BG }}
        className="relative overflow-hidden px-4 pb-24 pt-36 sm:px-8 sm:pb-32 sm:pt-44"
      >
        <div
          className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
          aria-hidden
          style={{
            width: 800,
            height: 500,
            background: 'radial-gradient(ellipse at 50% 0%, rgba(42,107,74,0.18) 0%, transparent 70%)',
          }}
        />

        <div className="relative mx-auto max-w-[820px] text-center">
          <motion.div {...fU(0)}>
            <span
              className="mb-6 inline-flex items-center rounded-full border px-4 py-1.5 text-[12px] font-semibold uppercase tracking-wide"
              style={{ borderColor: BORD, background: GLOW, color: PRIM }}
            >
              Marcas y Partners
            </span>
          </motion.div>

          <motion.h1
            className="mt-4 text-[38px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[56px] md:text-[68px]"
            style={{ color: TEXT }}
            {...fU(0.06)}
          >
            Llegá a la comunidad fitness más{' '}
            <span style={{ color: PRIM }}>comprometida de LATAM.</span>
          </motion.h1>

          <motion.p
            className="mx-auto mt-6 max-w-[520px] text-[17px] leading-[1.7]"
            style={{ color: MUTED }}
            {...fU(0.12)}
          >
            Blox conecta tu marca con coaches y atletas de fitness funcional que entrenan en serio.
            No impresiones vacías — audiencia activa con alta intención de compra.
          </motion.p>

          <motion.div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center" {...fU(0.18)}>
            <a
              href="mailto:hola@getblox.io?subject=Partnership Blox"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-7 py-4 text-[15px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
            >
              <Mail className="size-4" />
              Hablemos
            </a>
            <Link
              href="/coaches"
              className="inline-flex items-center gap-2 rounded-2xl border px-7 py-4 text-[15px] font-semibold transition-all hover:opacity-80"
              style={{ borderColor: BORD, color: TEXT }}
            >
              Ver la plataforma
              <ArrowRight className="size-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section style={{ background: SURF }} className="px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-[1000px]">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {STATS.map((s, i) => (
              <motion.div key={s.label} className="text-center" {...fU(i * 0.06)}>
                <p className="text-[32px] font-black sm:text-[40px]" style={{ color: PRIM }}>{s.value}</p>
                <p className="mt-1 text-[13px] leading-[1.5]" style={{ color: MUTED }}>{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ¿Por qué Blox? */}
      <section style={{ background: BG }} className="px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1100px]">
          <motion.div className="mb-14 text-center" {...fU(0)}>
            <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[44px]" style={{ color: TEXT }}>
              ¿Por qué asociarte con Blox?
            </h2>
            <p className="mx-auto mt-4 max-w-[480px] text-[16px] leading-[1.7]" style={{ color: MUTED }}>
              El fitness funcional en LATAM tiene una audiencia pequeña, comprometida y con poder
              adquisitivo. Blox es el punto de contacto digital de esa audiencia.
            </p>
          </motion.div>

          <div className="grid gap-6 sm:grid-cols-2">
            {BENEFITS.map((b, i) => (
              <motion.div
                key={b.title}
                className="rounded-2xl border p-7"
                style={{ background: SURF, borderColor: BORD }}
                {...fU(i * 0.08)}
              >
                <div
                  className="mb-4 flex size-10 items-center justify-center rounded-xl"
                  style={{ background: GLOW, color: PRIM }}
                >
                  <b.icon className="size-5" />
                </div>
                <h3 className="mb-2 text-[17px] font-semibold" style={{ color: TEXT }}>{b.title}</h3>
                <p className="text-[14px] leading-[1.7]" style={{ color: MUTED }}>{b.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Formatos */}
      <section style={{ background: SURF }} className="px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[900px]">
          <motion.div className="mb-12 text-center" {...fU(0)}>
            <h2 className="text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[44px]" style={{ color: TEXT }}>
              Formatos de colaboración
            </h2>
            <p className="mx-auto mt-4 max-w-[440px] text-[16px] leading-[1.7]" style={{ color: MUTED }}>
              Armamos el formato según tu objetivo. Si tenés otra idea, también la podemos evaluar.
            </p>
          </motion.div>

          <div className="grid gap-4 sm:grid-cols-2">
            {FORMATS.map((f, i) => (
              <motion.div
                key={f.name}
                className="rounded-2xl border px-6 py-5"
                style={{ background: BG, borderColor: BORD }}
                {...fU(0.06 + i * 0.06)}
              >
                <div className="mb-2 flex items-center gap-2">
                  <div className="size-2 rounded-full" style={{ background: PRIM }} />
                  <h3 className="text-[15px] font-semibold" style={{ color: TEXT }}>{f.name}</h3>
                </div>
                <p className="text-[13px] leading-[1.65]" style={{ color: MUTED }}>{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section style={{ background: BG }} className="px-4 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[700px] text-center">
          <motion.div {...fU(0)}>
            <span
              className="mb-5 inline-block rounded-full border px-4 py-1.5 text-[12px] font-semibold uppercase tracking-wide"
              style={{ borderColor: BORD, background: GLOW, color: PRIM }}
            >
              Próximo paso
            </span>
          </motion.div>

          <motion.h2
            className="mt-4 text-[32px] font-medium leading-[1.15] tracking-[-0.02em] sm:text-[48px]"
            style={{ color: TEXT }}
            {...fU(0.06)}
          >
            Hablemos de tu marca
          </motion.h2>

          <motion.p
            className="mx-auto mt-5 max-w-[440px] text-[16px] leading-[1.7]"
            style={{ color: MUTED }}
            {...fU(0.12)}
          >
            Mandanos un mail contándonos tu marca y qué objetivo tenés. Respondemos en 24 horas con
            una propuesta específica para vos.
          </motion.p>

          <motion.div className="mt-10" {...fU(0.18)}>
            <a
              href="mailto:hola@getblox.io?subject=Partnership Blox"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-8 py-4 text-[16px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
            >
              <Mail className="size-4" />
              hola@getblox.io
            </a>
          </motion.div>

          <motion.p className="mt-6 text-[13px]" style={{ color: MUTED }} {...fU(0.22)}>
            Actualmente no tenemos partners confirmados — estamos construyendo las primeras
            colaboraciones. Si llegás ahora, llegás en el mejor momento.
          </motion.p>
        </div>
      </section>

      <LandingFooter forceDark />
    </>
  )
}
