'use client'

import { motion } from 'framer-motion'
import { Calendar } from 'lucide-react'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'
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
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
          EL FUTURO EMPIEZA HOY
        </p>
        <h2 className="text-center text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[42px] lg:text-[48px]">
          Terminá con el caos de gestión{' '}
          <span className="text-[var(--color-primary)]">de una vez por todas</span>
        </h2>
        <p className="w-full max-w-[644px] text-center text-lg leading-[1.6] text-muted-foreground">
          Si te interesa, agendá una llamada de 30 minutos. Te muestro cómo funciona
          Blox, vemos si te encaja, y arrancás con el plan que mejor te quede.
        </p>
        <div className="flex w-full flex-col items-center gap-3">
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-7 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#235a3e]"
          >
            <Calendar className="size-4" strokeWidth={2.5} />
            Agendar llamada demo
          </a>
          <p className="text-[13px] text-muted-foreground">
            30 minutos · sin compromiso · gratis
          </p>
        </div>
      </motion.div>
    </section>
  )
}
