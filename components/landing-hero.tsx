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
      className="scroll-mt-28 bg-background px-[64px] pb-[120px] pt-[80px]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-col items-center">
        <motion.div
          className="rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] px-4 py-1.5"
          {...enter(16, 0.5, 0)}
        >
          <p className="text-center text-[13px] font-semibold text-[var(--color-primary)]">
            🚀 INSCRIPCIONES ABIERTAS PARA LA LISTA DE ESPERA
          </p>
        </motion.div>

        <div className="mt-1 flex flex-col items-center gap-6 text-center">
          {/* speakable-hero — referenciado en el Speakable schema del JSON-LD */}
          <motion.h1
            className="speakable-hero w-full max-w-[884px] text-[40px] font-medium leading-[1.15] sm:text-[52px] md:text-[64px]"
            {...enter(20, 0.55, 0.1)}
          >
            <span className="block text-foreground">Tu negocio fitness,</span>
            <span className="block text-[var(--color-primary)]">organizado.</span>
          </motion.h1>
          <motion.p
            className="speakable-description w-full max-w-[560px] text-lg leading-[1.6] text-muted-foreground"
            {...enter(20, 0.55, 0.2)}
          >
            Dejá atrás el Excel, los grupos de WhatsApp y el bloc de notas. Blox unifica
            la gestión de clientes, rutinas y cobros en un solo lugar. En español, al
            precio justo para LATAM.
          </motion.p>
        </div>

        <motion.div
          className="mt-8 flex w-full flex-col items-center gap-3"
          {...enter(16, 0.5, 0.3)}
        >
          <WaitlistForm variant="hero" />
          <p className="text-[13px] text-muted-foreground">
            Cupos limitados · Precio Fundador bloqueado para los primeros 50
          </p>
        </motion.div>

        <div className="mt-8 flex w-full shrink-0 flex-col items-center justify-center rounded-[20px] bg-[#edece7] px-[80px] pt-[80px]">
          <div className="relative h-[512px] w-full max-w-[1066px] overflow-hidden rounded-tl-lg rounded-tr-lg">
            <Image
              src="/adminblox-misclientes.svg"
              alt="Panel del entrenador"
              fill
              className="object-cover object-top"
              sizes="(max-width: 1066px) 100vw, 1066px"
              priority
            />
          </div>
        </div>
      </div>
    </header>
  )
}
