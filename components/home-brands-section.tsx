'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Filter, MapPin } from 'lucide-react'

// Fondo oscuro fijo — identidad Athletes/Brands
const BG   = '#0c0c0a'
const SURF = '#161614'
const SURF2= '#1e1e1b'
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
  { title: 'Descubrí atletas por rendimiento',  desc: 'Filtrá por disciplina, nivel, región y tipo de logro. No por seguidores.' },
  { title: 'Directorio con perfiles verificados', desc: 'Cada PR, cada evento completado. Todo verificado por la plataforma.' },
  { title: 'Acceso anticipado disponible',       desc: 'Posicioná tu marca ahora en la comunidad más comprometida del deporte funcional en LATAM.' },
] as const

const ATHLETES = [
  { initials: 'ML', name: 'Martina López',   sport: 'HYROX',     location: 'Buenos Aires', badge: 'Top 8%' },
  { initials: 'DT', name: 'Diego Torres',    sport: 'CrossFit',  location: 'Medellín',     badge: 'RX' },
  { initials: 'AR', name: 'Ana Rodríguez',   sport: 'Triatlón',  location: 'CDMX',         badge: 'Ironman' },
  { initials: 'JM', name: 'Juan Morales',    sport: 'HYROX',     location: 'Santiago',     badge: 'Top 15%' },
] as const

const FILTERS = ['HYROX', 'CrossFit', 'LATAM'] as const

function BrandsMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {/* Main card */}
      <motion.div
        className="overflow-hidden rounded-2xl border shadow-2xl"
        style={{ background: SURF, borderColor: BORD }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: BORD }}>
          <div className="flex items-center gap-2.5">
            <div className="size-6 rounded-md bg-[#2a6b4a]" />
            <span className="text-[13px] font-semibold" style={{ color: TEXT }}>Blox Brands</span>
          </div>
          <div
            className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
            style={{ background: 'rgba(42,107,74,0.10)', color: PRIM }}
          >
            <Filter className="size-3" />
            Filtrar
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex gap-2 border-b px-5 py-3" style={{ borderColor: BORD }}>
          {FILTERS.map((f, i) => (
            <div
              key={f}
              className="rounded-full px-3 py-1 text-[11px] font-semibold"
              style={i === 0
                ? { background: 'rgba(42,107,74,0.15)', color: PRIM, border: `1px solid rgba(42,107,74,0.3)` }
                : { background: SURF2, color: MUTED, border: `1px solid ${BORD}` }
              }
            >
              {f}
            </div>
          ))}
        </div>

        {/* Athlete list */}
        <div className="space-y-1 p-3">
          {ATHLETES.map((a, i) => (
            <motion.div
              key={a.name}
              className="flex items-center justify-between rounded-xl px-3 py-2.5"
              style={{ background: i === 0 ? 'rgba(42,107,74,0.06)' : BG, border: `1px solid ${i === 0 ? 'rgba(42,107,74,0.15)' : BORD}` }}
              initial={{ opacity: 0, x: 10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 + i * 0.07, duration: 0.4, ease: 'easeOut' }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-8 items-center justify-center rounded-full text-[11px] font-bold"
                  style={{ background: 'rgba(42,107,74,0.18)', color: PRIM }}
                >
                  {a.initials}
                </div>
                <div>
                  <p className="text-[13px] font-medium leading-none" style={{ color: TEXT }}>{a.name}</p>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px]" style={{ color: MUTED }}>
                    <MapPin className="size-2.5" />
                    {a.location} · {a.sport}
                  </div>
                </div>
              </div>
              <div
                className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                style={{ background: 'rgba(42,107,74,0.12)', color: PRIM }}
              >
                {a.badge}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Stat card flotante — sólo sm+ */}
      <motion.div
        className="absolute -right-4 -top-5 hidden rounded-2xl border px-4 py-3 shadow-xl sm:-right-8 sm:block"
        style={{ background: SURF2, borderColor: BORD }}
        initial={{ opacity: 0, x: 16, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.6, duration: 0.5, ease: 'easeOut' }}
      >
        <p className="text-[12px] font-semibold" style={{ color: TEXT }}>Atletas verificados</p>
        <p className="text-[20px] font-bold leading-none" style={{ color: PRIM }}>1.200+</p>
        <p className="text-[10px]" style={{ color: MUTED }}>en LATAM</p>
      </motion.div>

      {/* CTA flotante — sólo sm+ */}
      <motion.div
        className="absolute -bottom-4 -left-4 hidden rounded-2xl border px-4 py-3 shadow-xl sm:-left-8 sm:block"
        style={{ background: SURF2, borderColor: BORD }}
        initial={{ opacity: 0, x: -16, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.75, duration: 0.5, ease: 'easeOut' }}
      >
        <p className="text-[11px] font-semibold" style={{ color: PRIM }}>Acceso anticipado</p>
        <p className="text-[10px]" style={{ color: MUTED }}>Indumentaria, suplementación →</p>
      </motion.div>
    </div>
  )
}

export function HomeBrandsSection() {
  const reduce = useReducedMotion()
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <section id="marcas" style={{ background: BG }} className="scroll-mt-20 overflow-x-hidden px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">

          {/* Text side */}
          <div>
            <motion.div {...fU(0)}>
              <span
                className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
                style={{ color: PRIM, background: 'rgba(42,107,74,0.10)', border: '1px solid rgba(61,143,99,0.25)' }}
              >
                Marcas partner
              </span>
            </motion.div>

            <motion.h2
              className="mb-5 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] sm:text-[44px]"
              style={{ color: TEXT }}
              {...fU(0.06)}
            >
              El sponsorship deportivo{' '}
              <span style={{ color: PRIM }}>está roto.</span>
            </motion.h2>

            <motion.p
              className="mb-8 max-w-[480px] text-[16px] leading-[1.7]"
              style={{ color: MUTED }}
              {...fU(0.12)}
            >
              Hoy las marcas miran seguidores. Blox las ayuda a descubrir atletas
              por rendimiento, disciplina y credibilidad real. Queremos que las
              oportunidades lleguen a quienes realmente entrenan.
            </motion.p>

            <div className="mb-10 space-y-4">
              {FEATURES.map((f, i) => (
                <motion.div key={f.title} className="flex gap-3" {...fU(0.16 + i * 0.06)}>
                  <div
                    className="mt-1 size-1.5 shrink-0 rounded-full"
                    style={{ background: PRIM }}
                  />
                  <div>
                    <p className="text-[14px] font-semibold" style={{ color: TEXT }}>{f.title}</p>
                    <p className="text-[13px] leading-[1.6]" style={{ color: MUTED }}>{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div {...fU(0.36)}>
              <a
                href="mailto:getbloxapp@gmail.com?subject=Quiero ser marca partner de Blox Athletes"
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
                style={{ background: '#2a6b4a' }}
              >
                Quiero ser marca partner
                <ArrowRight className="size-4" />
              </a>
            </motion.div>
          </div>

          {/* Mockup side */}
          <div className="flex justify-center lg:justify-end">
            <BrandsMockup />
          </div>
        </div>
      </div>
    </section>
  )
}
