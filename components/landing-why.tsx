'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { MessageSquare, Wallet, Sparkles, Zap, Globe } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const CARDS = [
  {
    Icon: MessageSquare,
    title: 'El caos de WhatsApp y Excel',
    body:
      'Pasás más tiempo buscando el archivo correcto que diseñando el entrenamiento. Tener todo disperso en chats, planillas y notas del celu te agota — y se te pasan cosas.',
  },
  {
    Icon: Wallet,
    title: 'Perseguir pagos es agotador',
    body:
      'Cobrar a tus propios alumnos es incómodo. Dejá que Blox gestione los vencimientos y los recordatorios, para que vos puedas concentrarte en lo que sabés hacer.',
  },
  {
    Icon: Sparkles,
    title: 'Tu método no es genérico',
    body:
      'Las apps de fitness están diseñadas para el alumno, no para vos. Necesitás libertad para aplicar periodización real: %1RM, RPE, bloques de trabajo — sin que el software te limite.',
  },
  {
    Icon: Globe,
    title: 'Todo el software está en inglés',
    body:
      'Las herramientas pro para entrenadores cuestan en dólares, están en inglés y no contemplan la realidad de LATAM. Blox está hecho desde cero para vos.',
  },
] as const

export function LandingWhy() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()
  const reduce = useReducedMotion() ?? false

  return (
    <section id="why" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col gap-20">
        <div className="flex flex-col gap-8">
          <div className="flex items-center gap-1">
            <Zap className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              ¿Porqué blox?
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[56px]">
              Blox nace porque{' '}
              <span className="text-[var(--color-primary)]">el PF de LATAM merece mejor</span>
            </h2>
            <p className="w-full max-w-[686px] text-lg leading-[1.5] text-muted-foreground">
              No somos otra app genérica. Blox fue construido desde entrevistas reales con
              entrenadores de Argentina, México y Colombia para resolver exactamente los dolores
              que frenan tu crecimiento.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((card, index) => {
            const CardIcon = card.Icon
            return (
              <motion.div
                key={card.title}
                className="flex flex-col gap-8 rounded-[12px] border border-border bg-card p-8"
                initial={
                  shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(28) }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{
                  duration: duration(0.55),
                  delay: shouldReduce ? 0 : index * 0.1,
                  ease: 'easeOut',
                }}
                whileHover={
                  reduce
                    ? undefined
                    : {
                        y: -4,
                        boxShadow: '0 12px 32px rgba(0,0,0,0.08)',
                      }
                }
              >
                <div className="flex size-12 items-center justify-center text-[var(--color-primary)]" aria-hidden>
                  <CardIcon className="size-12" strokeWidth={1.25} />
                </div>
                <div className="flex flex-col gap-6">
                  <h3 className="text-2xl font-medium leading-[1.3] text-foreground">
                    {card.title}
                  </h3>
                  <p className="text-base font-normal leading-[1.5] text-muted-foreground">
                    {card.body}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
