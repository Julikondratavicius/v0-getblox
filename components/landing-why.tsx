'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { MessageSquare, Wallet, Sparkles, Zap } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const CARDS = [
  {
    Icon: MessageSquare,
    title: 'Tenés todo en mil lados y nada en su lugar',
    body:
      'El plan de entrenamiento en un Excel, los pagos en otro chat, las notas del alumno en el celu. Llegás a una sesión y tardás 5 minutos en encontrar lo que necesitás. Eso se termina.',
  },
  {
    Icon: Wallet,
    title: 'Cobrar a tus propios alumnos no debería ser incómodo',
    body:
      'La primera semana del mes la pasás mandando mensajes. Algunos pagan, otros te dejan en visto. Blox te saca de en medio: recordatorio automático, sin drama, sin vos de intermediario.',
  },
  {
    Icon: Sparkles,
    title: 'Tu criterio profesional no cabe en una app genérica',
    body:
      'No trabajás igual con todos. Tenés tu método, tus progresiones, tus porcentajes. Las apps que existen están hechas para el alumno, no para vos. Blox se adapta a cómo trabajás, no al revés.',
  },
] as const

export function LandingWhy() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()
  const reduce = useReducedMotion() ?? false

  return (
    <section id="why" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col gap-16">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-1">
            <Zap className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              ¿Por qué Blox?
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[52px]">
              Sabemos exactamente{' '}
              <span className="text-[var(--color-primary)]">qué te frena</span>
            </h2>
            <p className="w-full max-w-[560px] text-lg leading-[1.6] text-muted-foreground">
              Hablamos con entrenadores reales de Argentina, México y Colombia. Estos son los
              tres problemas que aparecen siempre.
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
