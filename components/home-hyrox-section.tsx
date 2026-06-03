'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, MapPin, BookOpen, Dumbbell } from 'lucide-react'

const BG   = '#0a110d'
const SURF = '#0f1a13'
const TEXT = '#edeae2'
const MUTED= '#a0a89e'
const PRIM = '#4db87a'
const BORD = 'rgba(42,107,74,0.20)'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 16 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-50px' },
  transition: { duration: 0.5, delay, ease: 'easeOut' as const },
})

const HUB_CARDS = [
  {
    href: '/ciudades',
    icon: MapPin,
    title: 'Ciudades LATAM',
    desc: 'Todos los eventos HYROX en Argentina, México, Colombia y Chile. Fechas, venues e inscripciones.',
    meta: '10+ ciudades',
  },
  {
    href: '/blog',
    icon: BookOpen,
    title: 'Guías en español',
    desc: 'Qué es HYROX, cómo prepararte, diferencias con CrossFit y todo lo que necesitás antes de tu primera carrera.',
    meta: '5 artículos',
  },
  {
    href: '/hyrox/entrenamiento',
    icon: Dumbbell,
    title: 'Las 8 estaciones',
    desc: 'Guía técnica completa: cómo ejecutar cada estación, errores comunes y pesos por división.',
    meta: '8 estaciones',
  },
] as const

export function HomeHyroxSection() {
  const reduce = useReducedMotion()
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <section style={{ background: BG }} className="relative overflow-hidden px-4 py-24 sm:px-8 sm:py-32">
      {/* Glow ambiental */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2"
        aria-hidden
        style={{
          width: 800,
          height: 400,
          background: 'radial-gradient(ellipse at 50% 50%, rgba(42,107,74,0.12) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto max-w-[1200px]">
        {/* Header centrado */}
        <div className="mb-14 flex flex-col items-center text-center">
          <motion.div {...fU(0)}>
            <span
              className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
              style={{ color: PRIM, background: 'rgba(42,107,74,0.12)', border: `1px solid ${BORD}` }}
            >
              Hub HYROX
            </span>
          </motion.div>

          <motion.h2
            className="mb-4 max-w-[680px] text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[44px]"
            style={{ color: TEXT }}
            {...fU(0.06)}
          >
            Todo lo que necesitás saber sobre HYROX,{' '}
            <span style={{ color: PRIM }}>en español.</span>
          </motion.h2>

          <motion.p
            className="max-w-[520px] text-[16px] leading-[1.7]"
            style={{ color: MUTED }}
            {...fU(0.12)}
          >
            El recurso más completo de HYROX para el atleta hispanohablante.
            Guías técnicas, eventos en LATAM y análisis de las 8 estaciones.
          </motion.p>
        </div>

        {/* Cards del hub */}
        <div className="mb-12 grid gap-4 sm:grid-cols-3">
          {HUB_CARDS.map((card, i) => (
            <motion.div key={card.href} {...fU(0.1 + i * 0.08)}>
              <Link
                href={card.href}
                className="group flex h-full flex-col rounded-2xl border p-6 transition-all hover:border-[rgba(42,107,74,0.40)]"
                style={{ background: SURF, borderColor: BORD }}
              >
                <div
                  className="mb-4 flex size-10 items-center justify-center rounded-xl transition-colors group-hover:bg-[rgba(42,107,74,0.2)]"
                  style={{ background: 'rgba(42,107,74,0.10)', color: PRIM }}
                >
                  <card.icon className="size-5" />
                </div>
                <p
                  className="mb-1 text-[11px] font-semibold uppercase tracking-wide"
                  style={{ color: MUTED }}
                >
                  {card.meta}
                </p>
                <h3 className="mb-2 text-[16px] font-semibold" style={{ color: TEXT }}>
                  {card.title}
                </h3>
                <p className="flex-1 text-[13px] leading-[1.65]" style={{ color: MUTED }}>
                  {card.desc}
                </p>
                <div className="mt-4 flex items-center gap-1 text-[13px] font-semibold" style={{ color: PRIM }}>
                  Ver más <ArrowRight className="size-3.5" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <motion.div className="flex justify-center" {...fU(0.36)}>
          <Link
            href="/hyrox"
            className="inline-flex items-center gap-2 rounded-2xl border px-6 py-3.5 text-[15px] font-semibold transition-all hover:bg-[rgba(42,107,74,0.10)] active:scale-[0.98]"
            style={{ borderColor: 'rgba(42,107,74,0.40)', color: PRIM }}
          >
            Explorar el Hub HYROX
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
