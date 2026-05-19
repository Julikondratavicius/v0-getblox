'use client'

import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { WaitlistForm } from '@/components/waitlist-form'
import { useSafeAnimation } from '@/utils/useReducedMotion'

export function LandingCta() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  return (
    <section
      id="lista"
      className="bg-[var(--color-section-alt)] px-4 py-28 sm:px-16 scroll-mt-28"
    >
      <motion.div
        className="mx-auto flex max-w-[768px] flex-col items-center gap-8"
        initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(32) }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: duration(0.65), ease: 'easeOut' }}
      >
        <div className="flex items-center justify-center gap-1">
          <Star className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
            Sumate a la lista de espera
          </p>
        </div>
        <h2 className="text-center text-[36px] font-medium leading-[1.2] text-foreground sm:text-[42px] md:text-[48px]">
          Dejá atrás el caos de gestión{' '}
          <span className="text-[var(--color-primary)]">de una vez por todas.</span>
        </h2>
        <p className="w-full max-w-[644px] text-center text-lg leading-[1.5] text-muted-foreground">
          Los mejores profesionales, estudios y gimnasios de LATAM están reservando su lugar.
          Sumate a la lista de espera antes de que cerremos el cupo de lanzamiento y asegurá
          tu tarifa de Miembro Fundador para siempre.
        </p>
        <WaitlistForm variant="cta" />
      </motion.div>
    </section>
  )
}
