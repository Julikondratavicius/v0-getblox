'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Users, Zap, CreditCard } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

const fadeUp = (delay = 0) => ({
  initial:    { opacity: 0, y: 18 },
  whileInView:{ opacity: 1, y: 0 },
  viewport:   { once: true, margin: '-60px' },
  transition: { duration: 0.55, delay, ease: 'easeOut' as const },
})

const FEATURES = [
  {
    icon: Users,
    title: 'Gestión de clientes en tiempo real',
    desc:  'Tus alumnos, rutinas y pagos en un solo panel. Sabés quién faltó, quién paga y quién necesita atención sin abrir ninguna planilla.',
  },
  {
    icon: Zap,
    title: 'Rutinas en 5 minutos desde el celu',
    desc:  'Constructor con %1RM, RPE y biblioteca de ejercicios personalizada. El alumno las ve desde su celular sin descargar nada.',
  },
  {
    icon: CreditCard,
    title: 'Cobros que se cobran solos',
    desc:  'Recordatorios automáticos y registro de pagos. Sin perseguir por WhatsApp la primera semana del mes.',
  },
] as const

function CoachMockup({ isDark }: { isDark: boolean }) {
  const bg      = isDark ? '#161614' : '#ffffff'
  const surface = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.025)'
  const border  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const text    = isDark ? '#F0F2EF' : '#0f1f12'
  const muted   = isDark ? '#a0a89e' : '#6b7280'
  const accent  = isDark ? '#4db87a' : '#2a6b4a'   // ← contraste correcto en ambos modos
  const accentBg = 'rgba(42,107,74,0.10)'

  const clients = [
    { initials: 'ML', name: 'Martina López',   status: 'Activa',       ok: true },
    { initials: 'CR', name: 'Carlos Ramírez',  status: 'Rutina nueva', ok: true },
    { initials: 'FG', name: 'Fernanda Gómez',  status: '⚠ Cobro',      ok: false },
    { initials: 'DS', name: 'Diego Salinas',   status: 'Activa',       ok: true },
  ]

  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {/* Main card */}
      <motion.div
        className="rounded-2xl border shadow-2xl"
        style={{ background: bg, borderColor: border }}
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: border }}>
          <div className="flex items-center gap-2.5">
            <div className="size-6 rounded-md bg-[#2a6b4a]" />
            <span className="text-[14px] font-semibold" style={{ color: text }}>Panel Blox</span>
          </div>
          <div className="rounded-lg px-2.5 py-1 text-[11px] font-semibold" style={{ background: accentBg, color: accent }}>
            4 activos
          </div>
        </div>

        {/* Client list */}
        <div className="space-y-1.5 p-4">
          {clients.map(c => (
            <div
              key={c.name}
              className="flex items-center justify-between rounded-xl px-3 py-2.5"
              style={{ background: surface, border: `1px solid ${border}` }}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-7 items-center justify-center rounded-full text-[10px] font-bold"
                  style={{ background: accentBg, color: accent }}
                >
                  {c.initials}
                </div>
                <span className="text-[13px] font-medium" style={{ color: text }}>{c.name}</span>
              </div>
              <span className="text-[11px] font-semibold" style={{ color: c.ok ? accent : '#D79B41' }}>
                {c.status}
              </span>
            </div>
          ))}
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-2 gap-2 border-t px-4 pb-4 pt-3" style={{ borderColor: border }}>
          <div className="rounded-xl px-3 py-2.5" style={{ background: accentBg, border: '1px solid rgba(42,107,74,0.15)' }}>
            <p className="text-[11px] font-medium" style={{ color: accent }}>Cobros</p>
            <p className="mt-0.5 text-[15px] font-semibold" style={{ color: text }}>$480 USD</p>
          </div>
          <div className="rounded-xl px-3 py-2.5" style={{ background: surface, border: `1px solid ${border}` }}>
            <p className="text-[11px] font-medium" style={{ color: muted }}>Rutinas</p>
            <p className="mt-0.5 text-[15px] font-semibold" style={{ color: text }}>12 activas</p>
          </div>
        </div>
      </motion.div>

      {/* Floating cards — sólo sm+ para no desbordar en móvil */}
      <motion.div
        className="absolute -right-4 -top-5 hidden rounded-2xl border px-3.5 py-2.5 shadow-xl sm:-right-8 sm:block"
        style={{ background: isDark ? '#1e1e1b' : '#ffffff', borderColor: border }}
        initial={{ opacity: 0, x: 16, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.55, duration: 0.5, ease: 'easeOut' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-full" style={{ background: accentBg }}>
            <span className="text-[12px]">✓</span>
          </div>
          <div>
            <p className="text-[12px] font-semibold" style={{ color: text }}>Cobro recibido</p>
            <p className="text-[11px]" style={{ color: muted }}>Martina · $120 USD</p>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="absolute -bottom-4 -left-4 hidden rounded-2xl border px-3.5 py-2.5 shadow-xl sm:-left-8 sm:block"
        style={{ background: isDark ? '#1e1e1b' : '#ffffff', borderColor: border }}
        initial={{ opacity: 0, x: -16, y: 8 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.7, duration: 0.5, ease: 'easeOut' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-full" style={{ background: 'rgba(215,155,65,0.15)' }}>
            <span className="text-[12px]">⚠</span>
          </div>
          <div>
            <p className="text-[12px] font-semibold" style={{ color: text }}>Alumno sin rutina</p>
            <p className="text-[11px]" style={{ color: muted }}>Diego · 3 días sin actividad</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export function HomeCoachesSection({ hideCta = false }: { hideCta?: boolean }) {
  const [mounted, setMounted] = useState(false)
  const { resolvedTheme }     = useTheme()
  const reduce                = useReducedMotion()
  useEffect(() => setMounted(true), [])

  const isDark = mounted && resolvedTheme === 'dark'
  const fU = reduce ? () => ({}) : fadeUp

  return (
    <section id="coaches" className="overflow-x-hidden bg-background px-4 py-24 sm:px-8 sm:py-32">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid items-center gap-16 lg:grid-cols-2 lg:gap-20">

          {/* Text side */}
          <div>
            <motion.div {...fU(0)}>
              <span
                className="mb-5 inline-block rounded-lg px-3 py-1 text-[12px] font-semibold uppercase tracking-wide"
                style={{
                  color:      'var(--color-primary)',
                  background: 'var(--color-avatar-bg)',
                  border:     '1px solid rgba(61,143,99,0.25)',
                }}
              >
                Para entrenadores
              </span>
            </motion.div>

            <motion.h2
              className="mb-5 text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[44px]"
              {...fU(0.06)}
            >
              Tu operación,{' '}
              <span style={{ color: 'var(--color-primary)' }}>sin el caos.</span>
            </motion.h2>

            <motion.p
              className="mb-8 max-w-[480px] text-[16px] leading-[1.7] text-muted-foreground"
              {...fU(0.12)}
            >
              Reemplazá el Excel, el WhatsApp y el bloc de notas con una herramienta
              hecha para la realidad del PF independiente en LATAM.
            </motion.p>

            <div className="mb-10 space-y-5">
              {FEATURES.map((f, i) => (
                <motion.div key={f.title} className="flex gap-4" {...fU(0.16 + i * 0.06)}>
                  <div
                    className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'var(--color-avatar-bg)', color: 'var(--color-primary)' }}
                  >
                    <f.icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-foreground">{f.title}</p>
                    <p className="mt-0.5 text-[13px] leading-[1.6] text-muted-foreground">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {!hideCta && (
              <motion.div {...fU(0.36)}>
                <Link
                  href="/coaches"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
                >
                  Ver para entrenadores
                  <ArrowRight className="size-4" />
                </Link>
              </motion.div>
            )}

          </div>

          {/* Mockup side */}
          <div className="flex justify-center lg:justify-end">
            <CoachMockup isDark={isDark} />
          </div>
        </div>
      </div>
    </section>
  )
}
