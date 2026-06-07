'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Flame, Trophy, ClipboardList, Smartphone } from 'lucide-react'

const BG   = '#0c0c0a'
const SURF = '#161614'
const SURF2 = '#1e1e1b'
const TEXT = '#edeae2'
const MUTED= '#a0a89e'
const PRIM = '#4db87a'
const BORD = 'rgba(255,255,255,0.07)'
const GREEN_GLOW = 'rgba(42,107,74,0.15)'
const GREEN_BORD = 'rgba(61,143,99,0.25)'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const FEATURES = [
  {
    icon: Flame,
    title: 'WOD del día antes de llegar al box',
    desc:  'Publicás el workout desde tu panel y tus atletas lo ven en el celu. Con las instrucciones Rx y Scaled, sin necesidad de grupos de WhatsApp.',
  },
  {
    icon: Trophy,
    title: 'Leaderboard en tiempo real',
    desc:  'Cada atleta registra su score y aparece en el ranking del box al instante. Más engagement, más motivación, más retención.',
  },
  {
    icon: ClipboardList,
    title: 'Rutinas personalizadas en su celu',
    desc:  'Armás la rutina desde el panel y tu atleta la sigue set por set, con cargas y notas. Sin imprimir nada, sin reenviar PDFs.',
  },
  {
    icon: Smartphone,
    title: 'Sin app que instalar',
    desc:  'Les mandás un link por WhatsApp. Lo abren, crean su cuenta en 30 segundos y ya tienen su app del box funcionando.',
  },
] as const

function AthleteAppMock() {
  return (
    <div className="relative mx-auto w-full max-w-[340px]">
      {/* WOD card */}
      <motion.div
        className="overflow-hidden rounded-2xl border shadow-2xl"
        style={{ background: SURF, borderColor: GREEN_BORD }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="border-b px-4 py-3" style={{ background: '#111110', borderColor: BORD }}>
          <div className="flex items-center justify-between">
            <span
              className="rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
              style={{ color: PRIM, background: GREEN_GLOW, border: `1px solid ${GREEN_BORD}` }}
            >
              🔥 WOD de hoy
            </span>
            <span className="text-[11px] font-semibold" style={{ color: PRIM }}>Publicado</span>
          </div>
        </div>

        <div className="p-5">
          <h4 className="mb-1 text-[16px] font-black" style={{ color: TEXT }}>For Time</h4>
          <pre className="mb-4 whitespace-pre-wrap text-[13px] leading-relaxed font-sans" style={{ color: MUTED }}>
            {`5 Rounds:\n10 Thrusters 43 kg\n15 Pull-ups\n200 m Run`}
          </pre>
          <div
            className="w-full rounded-xl py-2.5 text-center text-[13px] font-bold text-white"
            style={{ background: '#2a6b4a' }}
          >
            Registrar score
          </div>
        </div>

        {/* Leaderboard preview */}
        <div className="border-t px-4 pb-4" style={{ borderColor: BORD }}>
          <p className="mb-2.5 pt-3 text-[11px] font-semibold uppercase tracking-wide" style={{ color: MUTED }}>
            Leaderboard
          </p>
          {[
            { pos: '🥇', name: 'Martín R.', score: '18:42', pr: true },
            { pos: '🥈', name: 'Camila F.', score: '19:15', pr: true },
            { pos: '🥉', name: 'Lucas M.',  score: '20:01', pr: false },
          ].map((row) => (
            <div
              key={row.name}
              className="mb-1.5 flex items-center gap-2.5 rounded-xl px-3 py-2"
              style={{ background: SURF2 }}
            >
              <span className="text-[14px]">{row.pos}</span>
              <span className="flex-1 text-[12px] font-semibold" style={{ color: TEXT }}>{row.name}</span>
              {row.pr && (
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-bold"
                  style={{ color: '#fbbf24', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)' }}
                >
                  PR
                </span>
              )}
              <span className="text-[12px] font-black" style={{ color: TEXT }}>{row.score}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Badge flotante */}
      <motion.div
        className="absolute -bottom-3 -right-3 hidden rounded-2xl border px-3.5 py-2.5 shadow-xl sm:block"
        style={{ background: SURF2, borderColor: GREEN_BORD }}
        initial={{ opacity: 0, x: 12, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.65, duration: 0.45, ease: 'easeOut' }}
      >
        <p className="text-[11px] font-semibold" style={{ color: TEXT }}>⚡ Actualización en vivo</p>
        <p className="text-[10px]" style={{ color: PRIM }}>8 atletas registraron hoy</p>
      </motion.div>
    </div>
  )
}

export function HomeAthletesSection() {
  const reduce = useReducedMotion()
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <section id="atletas" style={{ background: BG }} className="overflow-x-hidden px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">

          {/* Mockup */}
          <div className="order-2 flex justify-center lg:order-1 lg:justify-start">
            <AthleteAppMock />
          </div>

          {/* Texto */}
          <div className="order-1 lg:order-2">
            <motion.div {...fU(0)}>
              <span
                className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
                style={{ color: PRIM, background: 'rgba(42,107,74,0.10)', border: '1px solid rgba(61,143,99,0.25)' }}
              >
                Para tus atletas
              </span>
            </motion.div>

            <motion.h2
              className="mb-5 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[44px]"
              style={{ color: TEXT }}
              {...fU(0.06)}
            >
              Tu app del box,{' '}
              <span style={{ color: PRIM }}>lista en minutos.</span>
            </motion.h2>

            <motion.p
              className="mb-8 max-w-[480px] text-[16px] leading-[1.7]"
              style={{ color: MUTED }}
              {...fU(0.12)}
            >
              Cada atleta tuyo recibe una app personalizada con el WOD del día, sus rutinas y el leaderboard del box. Sin instalar nada — solo un link.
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

            <motion.div {...fU(0.40)}>
              <Link
                href="/atletas"
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
                style={{ background: '#2a6b4a' }}
              >
                Ver la experiencia del atleta
                <ArrowRight className="size-4" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
