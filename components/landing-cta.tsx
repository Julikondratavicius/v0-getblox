'use client'

import { motion } from 'framer-motion'
import { WaitlistForm } from '@/components/waitlist-form'
import { useSafeAnimation } from '@/utils/useReducedMotion'

export function LandingCta() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  return (
    <section
      id="lista"
      className="bg-[var(--color-section-alt)] px-4 py-16 sm:px-16 sm:py-28 scroll-mt-28"
    >
      <motion.div
        className="mx-auto flex max-w-[768px] flex-col items-center gap-8"
        initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(32) }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: duration(0.65), ease: 'easeOut' }}
      >
        <div className="flex items-center justify-center gap-1">
          <span className="text-[13px] font-semibold text-[var(--color-primary)]" aria-hidden>
            ⭐️
          </span>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
            EL FUTURO EMPIEZA HOY
          </p>
        </div>
        <h2 className="text-center text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[42px] lg:text-[48px]">
          Terminá con el caos de gestión{' '}
          <span className="text-[var(--color-primary)]">de una vez por todas</span>
        </h2>
        <p className="w-full max-w-[644px] text-center text-lg leading-[1.6] text-muted-foreground">
          Los mejores gimnasios, boxes y centros híbridos de la región ya están asegurando su lugar.
          Sumate al Programa de Miembros Fundadores antes de que cerremos el cupo de lanzamiento y
          bloqueá tu tarifa preferencial para toda la vida.
        </p>
        <div className="flex w-full flex-col items-center gap-3">
          <WaitlistForm variant="cta" />
          <p className="text-[13px] text-muted-foreground">
            Cupos limitados • Congelá tu tarifa para siempre.
          </p>
        </div>
      </motion.div>
    </section>
  )
}
