'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { Users, Dumbbell, Wallet, ShieldAlert } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const CARDS = [
  {
    Icon: Users,
    title: 'Todos tus alumnos. Todo su historial.',
    body:
      'Nombre, rutina asignada, asistencia, pagos y progresión en un perfil. Sin buscar en conversaciones de WhatsApp. Sin abrir planillas.',
  },
  {
    Icon: Dumbbell,
    title: 'Rutinas que se diseñan en minutos.',
    body:
      'Armás la semana de entrenamiento con ejercicios, series, %1RM y RPE. Tu alumno lo ve en su celular. Vos ves cómo lo ejecutó.',
  },
  {
    Icon: Wallet,
    title: 'Cobros que se cobran solos.',
    body:
      'Configurás el valor y el vencimiento una sola vez. Blox avisa, cobra (mediante Mercado Pago, Stripe o PayPal) y te notifica. Sin mensajes incómodos. Sin meses sin cobrar.',
  },
  {
    Icon: ShieldAlert,
    title: 'Enterate quién está a punto de abandonar.',
    body:
      'Blox detecta cuando un alumno baja su frecuencia y te avisa. Actuás antes de que se vayan. Eso es ingreso que conservás.',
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
              TODO EN UN SOLO LUGAR
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <h2 className="text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[48px] lg:text-[52px]">
              Tu negocio,{' '}
              <span className="text-[var(--color-primary)]">en una sola pantalla.</span>
            </h2>
            <p className="w-full max-w-[640px] text-base leading-[1.6] text-muted-foreground sm:text-lg">
              Todo lo que hoy hacés en WhatsApp, Excel, transferencias y notas sueltas.
              Centralizado. Automatizado. Sin drama.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
                  delay: shouldReduce ? 0 : index * 0.08,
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
