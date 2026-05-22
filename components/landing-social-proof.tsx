'use client'

import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const METRICS = [
  {
    num: '10 min',
    label: 'de setup promedio.',
  },
  {
    num: '$0',
    label: 'comisión extra de Blox sobre tus cobros.',
  },
  {
    num: 'LATAM',
    label: 'Disponible en toda la región.',
  },
] as const

const TESTIMONIALS = [
  {
    quote:
      'Antes perdía horas armando progresiones de fuerza en Excel. Con Blox programo el WOD de la semana en minutos.',
    name: 'Martín R.',
    initials: 'MR',
  },
  {
    quote:
      'Perseguir los pagos de las membresías a principio de mes me quitaba la vida. Con los recordatorios de Blox mis ingresos mejoraron, sin mensajes incómodos.',
    name: 'Camila V.',
    initials: 'CV',
  },
  {
    quote:
      'Mis clientes ven su planificación al instante. Registran sus marcas y yo veo todo en tiempo real. Es otro nivel.',
    name: 'Diego F.',
    initials: 'DF',
  },
] as const

export function LandingSocialProof() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  return (
    <section className="bg-[var(--color-section-alt)] px-4 py-14 sm:px-16 sm:py-20">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          className="mb-14 grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-8"
          initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(16) }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: duration(0.55), ease: 'easeOut' }}
        >
          {METRICS.map((m) => (
            <div key={m.num} className="flex flex-col items-center gap-2 text-center">
              <p className="text-[32px] font-bold leading-none text-[var(--color-primary)] sm:text-[40px]">
                {m.num}
              </p>
              <p className="max-w-[300px] text-[14px] leading-[1.5] text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <motion.div
              key={t.name}
              className="flex flex-col gap-6 rounded-[16px] border border-border bg-card p-7"
              initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(24) }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: duration(0.55), delay: shouldReduce ? 0 : i * 0.1, ease: 'easeOut' }}
            >
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, j) => (
                  <Star
                    key={j}
                    className="size-4 fill-[var(--color-primary)] text-[var(--color-primary)]"
                    strokeWidth={0}
                  />
                ))}
              </div>

              <p className="flex-1 text-[15px] leading-[1.6] text-foreground">
                &ldquo;{t.quote}&rdquo;
              </p>

              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-avatar-bg)] text-[13px] font-bold text-[var(--color-primary)]">
                  {t.initials}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-foreground">{t.name}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
