'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Calendar } from 'lucide-react'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

export function CoachesHero() {
  const reduce = useReducedMotion()

  const e = (y: number, delay: number) => ({
    initial:    reduce ? { opacity: 1, y: 0 } : { opacity: 0, y },
    animate:    { opacity: 1, y: 0 },
    transition: { duration: reduce ? 0 : 0.6, delay: reduce ? 0 : delay, ease: 'easeOut' as const },
  })

  return (
    <header
      id="demo"
      className="relative overflow-hidden scroll-mt-28 bg-background px-4 pb-20 pt-24 sm:px-8 sm:pb-24 sm:pt-28"
    >
      {/* Glow ambiental */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        aria-hidden
        style={{
          width: 900,
          height: 400,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(42,107,74,0.09) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
        {/* Badge */}
        <motion.div {...e(14, 0)}>
          <span className="inline-flex items-center rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-primary)]">
            Precio especial de lanzamiento mientras estemos en beta
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          className="mt-5 w-full text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[52px] md:text-[64px]"
          {...e(20, 0.08)}
        >
          <span className="block">Tu negocio fitness,</span>
          <span className="block text-[var(--color-primary)]">organizado.</span>
        </motion.h1>

        {/* Bajada */}
        <motion.p
          className="mt-5 max-w-[580px] text-base leading-[1.65] text-muted-foreground sm:text-lg"
          {...e(16, 0.16)}
        >
          Reemplazá el Excel, el WhatsApp y el bloc de notas. Gestión de alumnos,
          rutinas, seguimiento y cobros en un solo lugar, hecho para el PF independiente en LATAM.
        </motion.p>

        {/* CTA — agendar demo */}
        <motion.div
          className="mt-8 flex w-full flex-col items-center gap-3"
          {...e(14, 0.24)}
        >
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-7 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#235a3e]"
          >
            <Calendar className="size-4" strokeWidth={2.5} />
            Agendar llamada demo
          </a>
          <p className="text-[12px] text-muted-foreground sm:text-[13px]">
            30 minutos · sin compromiso · gratis
          </p>
        </motion.div>

      </div>
    </header>
  )
}
