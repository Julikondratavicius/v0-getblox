'use client'

import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LayoutGrid } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const IMG = '/feature-placeholder.svg'

type FeatureRowProps = {
  reversed: boolean
  title: string
  children: ReactNode
}

function FeatureRow({ reversed, title, children }: FeatureRowProps) {
  const { shouldReduce, duration } = useSafeAnimation()
  const reduce = useReducedMotion() ?? false
  const textX = shouldReduce ? 0 : reversed ? 24 : -24
  const imgX = shouldReduce ? 0 : reversed ? -24 : 24

  return (
    <div
      className={
        reversed
          ? 'flex w-full flex-col items-center gap-10 lg:flex-row-reverse lg:gap-20'
          : 'flex w-full flex-col items-center gap-10 lg:flex-row lg:gap-20'
      }
    >
      <motion.div
        className="flex flex-1 flex-col gap-6 w-full"
        initial={shouldReduce ? { opacity: 1, x: 0 } : { opacity: 0, x: textX }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: duration(0.6), ease: 'easeOut' }}
      >
        <h3 className="w-full font-[family-name:var(--font-outfit)] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[40px]">
          {title}
        </h3>
        {children}
      </motion.div>
      <motion.div
        className="aspect-[600/640] w-full max-w-[600px] flex-1 overflow-hidden rounded-[20px] lg:max-w-none"
        initial={shouldReduce ? { opacity: 1, x: 0 } : { opacity: 0, x: imgX }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: duration(0.6), ease: 'easeOut' }}
        whileHover={
          reduce
            ? undefined
            : {
                scale: 1.01,
                transition: { duration: 0.3, ease: 'easeInOut' },
              }
        }
        style={{ transformOrigin: 'center' }}
      >
        <img src={IMG} alt="" className="size-full object-cover" />
      </motion.div>
    </div>
  )
}

export function LandingFeatures() {
  return (
    <section id="features" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col items-center gap-20">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center justify-center gap-1">
            <LayoutGrid className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="font-[family-name:var(--font-outfit)] text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Funcionalidades
            </p>
          </div>
          <h2 className="w-full max-w-[782px] text-center font-[family-name:var(--font-general-sans)] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[56px]">
            Un sistema que trabaja{' '}
            <span className="text-[var(--color-primary)]">mientras vos entrenás</span>
          </h2>
        </div>

        <div className="flex w-full flex-col gap-10">
          <FeatureRow reversed={false} title="Rutinas en minutos">
            <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
              No pierdas tu tiempo con Excel.{' '}
              <span className="font-[family-name:var(--font-outfit)] font-semibold text-[var(--color-primary)]">
                Armá rutinas y planes profesionales
              </span>{' '}
              en minutos usando tus propios ejercicios y plantillas personalizadas.
            </p>
          </FeatureRow>

          <FeatureRow reversed title="Automatizá los pagos">
            <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
              Chau charlas incómodas. Integrado con Mercado Pago, Stripe y PayPal para cobrar
              acá o en el exterior sin perseguir a nadie.
            </p>
          </FeatureRow>

          <FeatureRow reversed={false} title="App con tu marca">
            <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
              No sos un entrenador más en una lista. Tus alumnos se descargan una App que
              tiene tu identidad, tus videos y tu sello personal.
            </p>
          </FeatureRow>

          <FeatureRow reversed title="Seguimiento real">
            <p className="w-full font-[family-name:var(--font-outfit)] text-lg font-normal leading-[1.5] text-muted-foreground">
              Conocé exactamente quién está entrenando, quién faltó y quién está a punto de
              abandonar.{' '}
              <span className="font-[family-name:var(--font-outfit)] font-semibold text-[var(--color-primary)]">
                Actuá antes de perder un cliente.
              </span>
            </p>
          </FeatureRow>
        </div>
      </div>
    </section>
  )
}
