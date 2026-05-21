'use client'

import Image from 'next/image'
import { motion } from 'framer-motion'
import { WaitlistForm } from '@/components/waitlist-form'
import { useSafeAnimation } from '@/utils/useReducedMotion'

export function LandingHero() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  const enter = (y: number, d: number, delay: number) => ({
    initial: shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(y) },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: duration(d),
      delay: shouldReduce ? 0 : delay,
      ease: 'easeOut' as const,
    },
  })

  return (
    <header
      id="waitlist"
      className="scroll-mt-28 bg-background px-4 pb-16 pt-24 sm:px-8 sm:pb-20 md:px-16 md:pb-[120px] md:pt-[80px]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col items-center">
        <motion.div
          className="rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] px-3 py-1.5 sm:px-4"
          {...enter(16, 0.5, 0)}
        >
          <p className="text-center text-[11px] font-semibold text-[var(--color-primary)] sm:text-[13px]">
            🚀 PROGRAMA DE MIEMBROS FUNDADORES ABIERTO
          </p>
        </motion.div>

        <div className="mt-1 flex flex-col items-center gap-4 text-center sm:gap-6">
          <motion.h1
            className="w-full max-w-[884px] text-[32px] font-medium leading-[1.15] sm:text-[44px] md:text-[52px] lg:text-[64px]"
            {...enter(20, 0.55, 0.1)}
          >
            <span className="block text-foreground">Tu negocio fitness,</span>
            <span className="block text-[var(--color-primary)]">organizado.</span>
          </motion.h1>
          <motion.p
            className="w-full max-w-[640px] text-base leading-[1.6] text-muted-foreground sm:text-lg"
            {...enter(20, 0.55, 0.2)}
          >
            Eliminá el caos de WhatsApp, las planillas y los cobros cruzados. Blox te da una
            plataforma limpia para gestionar tus alumnos, clases y finanzas en un solo lugar.
            Diseñado en LATAM para los gimnasios, boxes y entrenadores exigentes que liderarán la
            próxima era de la IA.
          </motion.p>
        </div>

        <motion.div
          className="mt-6 flex w-full flex-col items-center gap-3 sm:mt-8"
          {...enter(16, 0.5, 0.3)}
        >
          <WaitlistForm variant="hero" />
          <p className="text-[12px] text-muted-foreground sm:text-[13px]">
            Cupos limitados • Congelá tu tarifa para siempre.
          </p>
        </motion.div>

        <div className="mt-6 flex w-full shrink-0 flex-col items-center justify-center rounded-[16px] bg-[#edece7] px-3 pt-6 sm:mt-8 sm:rounded-[20px] sm:px-10 sm:pt-10 md:px-[80px] md:pt-[80px]">
          <div className="relative aspect-[1066/512] w-full max-w-[1066px] overflow-hidden rounded-tl-lg rounded-tr-lg">
            <Image
              src="/adminblox-misclientes.svg"
              alt="Panel del entrenador"
              fill
              className="object-cover object-top"
              sizes="(max-width: 640px) 100vw, (max-width: 1066px) 90vw, 1066px"
              priority
            />
          </div>
        </div>
      </div>
    </header>
  )
}
