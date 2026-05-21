'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { MessageSquare, Wallet, Sparkles } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const CARDS = [
  {
    Icon: MessageSquare,
    title: 'Centralizá tu operación, no saltes de app en app',
    body:
      'Las reservas en una planilla, los pagos en el banco y el contacto por WhatsApp. Terminá con el desorden. Blox unifica tu base de datos y tus flujos en un solo lugar.',
  },
  {
    Icon: Wallet,
    title: 'Cobros automáticos y transparentes',
    body:
      'Dejá que el sistema trabaje por vos. Configurás los vencimientos una vez y Blox avisa y recuerda los pagos. Sin drama, sin discusiones incómodas, sin meses sin cobrar.',
  },
  {
    Icon: Sparkles,
    title: 'Diseñado para profesionales de verdad',
    body:
      'No te obligamos a usar métodos genéricos. Ya seas un box de CrossFit con entrenamientos basados en %RM/RPE o un estudio con control estricto de cupos, Blox se adapta a tu criterio, no al revés.',
  },
] as const

export function LandingWhy() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()
  const reduce = useReducedMotion() ?? false

  return (
    <section id="why" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-16 sm:py-20 scroll-mt-28">
      <div className="flex flex-col gap-16">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-1">
            <span className="text-[13px] font-semibold text-[var(--color-primary)]" aria-hidden>
              ⚡
            </span>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              SOLUCIONES REALES
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[48px] lg:text-[52px]">
              Sabemos exactamente{' '}
              <span className="text-[var(--color-primary)]">qué te quita energía</span>
            </h2>
            <p className="w-full max-w-[640px] text-lg leading-[1.6] text-muted-foreground">
              Construimos Blox porque nos cansamos de ver a los mejores profesionales del fitness
              atrapados en tareas administrativas.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {CARDS.map((card, index) => {
            const CardIcon = card.Icon
            return (
              <motion.div
                key={card.title}
                className="flex flex-col gap-6 rounded-[16px] border border-border bg-card p-8"
                initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(28) }}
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
                        boxShadow: '0 12px 32px rgba(0,0,0,0.06)',
                      }
                }
              >
                <div
                  className="flex size-11 items-center justify-center rounded-xl bg-[var(--color-avatar-bg)] text-[var(--color-primary)]"
                  aria-hidden
                >
                  <CardIcon className="size-5" strokeWidth={1.75} />
                </div>
                <div className="flex flex-col gap-3">
                  <h3 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                    {card.title}
                  </h3>
                  <p className="text-[15px] font-normal leading-[1.6] text-muted-foreground">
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
