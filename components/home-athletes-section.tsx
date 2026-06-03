'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Link2, Medal, Share2 } from 'lucide-react'

// Esta sección usa fondo oscuro fijo (identidad Athletes)
const BG   = '#0c0c0a'
const SURF = '#161614'
const TEXT = '#edeae2'
const MUTED= '#a0a89e'
const PRIM = '#4db87a'
const BORD = 'rgba(255,255,255,0.07)'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const FEATURES = [
  {
    icon: Link2,
    title: 'URL propia permanente',
    desc:  'athletes.getblox.io/tu-nombre. En tu bio de Instagram, en competencias, en tu firma. Tu marca personal con un solo link.',
  },
  {
    icon: Medal,
    title: 'Todos tus PRs en un lugar',
    desc:  'Fuerza, HYROX, benchmarks, endurance. Historial ordenado y verificado que mostrás con orgullo.',
  },
  {
    icon: Share2,
    title: 'Compartí cada resultado',
    desc:  'Generá cards de Instagram con un click después de cada PR. Diseño impecable, sin editar nada.',
  },
] as const

function AthleteProfileMockup() {
  const prs = [
    { name: 'HYROX 2025', val: '78:43', label: '↑ PR' },
    { name: 'Back Squat',  val: '120 kg', label: '↑ +5 kg' },
    { name: 'Fran',        val: '4:20',   label: '↑ −0:45' },
  ]

  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      {/* Profile card */}
      <motion.div
        className="overflow-hidden rounded-2xl border shadow-2xl"
        style={{ background: SURF, borderColor: BORD }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        {/* URL bar */}
        <div
          className="flex items-center gap-2.5 border-b px-4 py-2.5"
          style={{ background: '#111110', borderColor: BORD }}
        >
          <div className="flex gap-1.5">
            {[0,1,2].map(i => (
              <div key={i} className="size-2.5 rounded-full" style={{ background: MUTED, opacity: 0.45 }} />
            ))}
          </div>
          <div
            className="flex-1 rounded-md px-3 py-1 text-center text-[11px]"
            style={{ background: BG, color: MUTED }}
          >
            athletes.getblox.io/martinalopez
          </div>
        </div>

        {/* Contenido */}
        <div className="p-5">
          {/* Avatar + nombre */}
          <div className="mb-5 flex items-center gap-3">
            <div
              className="flex size-12 items-center justify-center rounded-full text-[16px] font-bold text-white"
              style={{ background: '#2a6b4a' }}
            >
              ML
            </div>
            <div>
              <p className="text-[15px] font-semibold" style={{ color: TEXT }}>Martina López</p>
              <p className="text-[12px]" style={{ color: MUTED }}>CrossFit · Buenos Aires</p>
            </div>
          </div>

          {/* PRs */}
          <div className="space-y-2">
            {prs.map(pr => (
              <div
                key={pr.name}
                className="flex items-center justify-between rounded-xl px-3 py-2.5"
                style={{ background: BG, border: `1px solid ${BORD}` }}
              >
                <span className="text-[12px]" style={{ color: MUTED }}>{pr.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-semibold" style={{ color: TEXT }}>{pr.val}</span>
                  <span
                    className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                    style={{ background: 'rgba(77,184,122,0.12)', color: PRIM }}
                  >
                    {pr.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Share card flotante — sólo sm+ */}
      <motion.div
        className="absolute -bottom-4 -right-4 hidden rounded-2xl border px-4 py-3 shadow-xl sm:-right-8 sm:block"
        style={{ background: '#1e1e1b', borderColor: BORD }}
        initial={{ opacity: 0, x: 16, y: 12 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.6, duration: 0.5, ease: 'easeOut' }}
      >
        <p className="text-[12px] font-semibold" style={{ color: TEXT }}>Compartir PR</p>
        <p className="text-[11px]" style={{ color: PRIM }}>↑ Historia para Instagram →</p>
      </motion.div>
    </div>
  )
}

export function HomeAthletesSection() {
  const reduce = useReducedMotion()
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <section style={{ background: BG }} className="overflow-x-hidden px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">

          {/* Mockup (izquierda en desktop) */}
          <div className="order-2 flex justify-center lg:order-1 lg:justify-start">
            <AthleteProfileMockup />
          </div>

          {/* Text side (derecha en desktop) */}
          <div className="order-1 lg:order-2">
            <motion.div {...fU(0)}>
              <span
                className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
                style={{ color: PRIM, background: 'rgba(42,107,74,0.10)', border: '1px solid rgba(61,143,99,0.25)' }}
              >
                Para atletas
              </span>
            </motion.div>

            <motion.h2
              className="mb-5 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[44px]"
              style={{ color: TEXT }}
              {...fU(0.06)}
            >
              Tu rendimiento,{' '}
              <span style={{ color: PRIM }}>un solo link.</span>
            </motion.h2>

            <motion.p
              className="mb-8 max-w-[480px] text-[16px] leading-[1.7]"
              style={{ color: MUTED }}
              {...fU(0.12)}
            >
              Un perfil público con tus marcas, historial y resultados. Todo lo que
              construiste como atleta, en un lugar que podés compartir.
            </motion.p>

            <div className="mb-10 space-y-5">
              {FEATURES.map((f, i) => (
                <motion.div key={f.title} className="flex gap-4" {...fU(0.16 + i * 0.06)}>
                  <div
                    className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'rgba(42,107,74,0.10)', color: PRIM }}
                  >
                    <f.icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold" style={{ color: TEXT }}>{f.title}</p>
                    <p className="mt-0.5 text-[13px] leading-[1.6]" style={{ color: MUTED }}>{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div {...fU(0.36)}>
              <Link
                href="/atletas"
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
                style={{ background: '#2a6b4a' }}
              >
                Crear mi perfil
                <ArrowRight className="size-4" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
