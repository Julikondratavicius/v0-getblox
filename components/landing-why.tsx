'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { MessageSquare, Wallet, Sparkles, Zap } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const CARDS = [
  {
    Icon: MessageSquare,
    title: 'El caos de WhatsApp y Excel',
    body:
      'Perder horas saltando de un chat a una planilla para ver qué le tocaba hoy a tu alumno te agota. El desorden de tener la información dispersa te quita tiempo y energía.',
  },
  {
    Icon: Wallet,
    title: 'Perseguir pagos es agotador',
    body:
      'Perseguir alumnos para que te paguen es incómodo. Dejá que Blox gestione tus cobros y vencimientos, para que vos solo te concentres en entrenar.',
  },
  {
    Icon: Sparkles,
    title: 'Tu método no es genérico',
    body:
      'La mayoría de las apps te obligan a usar sus ejercicios y sus métodos. Vos necesitás libertad para subir tus videos y aplicar tu criterio profesional, no el de un algoritmo.',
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
            <p className="font-[family-name:var(--font-outfit)] text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              ¿Porqué blox?
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <h2 className="font-[family-name:var(--font-general-sans)] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[56px]">
              Blox nace para que{' '}
              <span className="text-[var(--color-primary)]">recuperes tu tiempo</span>
            </h2>
            <p className="w-full max-w-[686px] font-[family-name:var(--font-outfit)] text-lg leading-[1.5] text-muted-foreground">
              No somos otra plataforma que te dice cómo trabajar. Somos el apoyo que necesitás
              para que tu negocio crezca sin que vos pierdas la cabeza (ni el toque humano).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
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
                  <h3 className="font-[family-name:var(--font-outfit)] text-2xl font-medium leading-[1.3] text-foreground">
                    {card.title}
                  </h3>
                  <p className="font-[family-name:var(--font-outfit)] text-base font-normal leading-[1.5] text-muted-foreground">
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
