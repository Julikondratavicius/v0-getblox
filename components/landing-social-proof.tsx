'use client'

import { motion } from 'framer-motion'
import { Star } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const TESTIMONIALS = [
  {
    quote:
      'Antes tardaba 40 minutos en armar una rutina en Excel. Con Blox lo hago en 5, con cargas en %RM y todo. Mis clientes me preguntan cómo quedó tan prolijo.',
    name: 'Martín R.',
    role: 'PF independiente · Buenos Aires',
    initials: 'MR',
  },
  {
    quote:
      'El tema de los pagos me mataba. Pasaba la primera semana del mes persiguiendo a 12 personas por WhatsApp. Ya no.',
    name: 'Camila V.',
    role: 'Entrenadora personal · Guadalajara',
    initials: 'CV',
  },
  {
    quote:
      'Mis alumnos reciben un link y ven su rutina sin instalar nada. Eso solo ya valió la pena. El seguimiento de RPE es un golazo.',
    name: 'Diego F.',
    role: 'Coach de fuerza · Bogotá',
    initials: 'DF',
  },
]

export function LandingSocialProof() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  return (
    <section className="bg-[var(--color-section-alt)] px-4 py-20 sm:px-16">
      <div className="mx-auto max-w-[1280px]">
        {/* Métricas */}
        <motion.div
          className="mb-14 flex flex-wrap items-center justify-center gap-x-12 gap-y-6 text-center"
          initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(16) }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: duration(0.55), ease: 'easeOut' }}
        >
          {[
            { num: '127+', label: 'Entrenadores en lista de espera' },
            { num: '4', label: 'Países de LATAM' },
            { num: '< 5 min', label: 'Para crear una rutina completa' },
          ].map((m) => (
            <div key={m.label} className="flex flex-col items-center gap-1">
              <p className="text-[36px] font-bold leading-none text-[var(--color-primary)] sm:text-[44px]">
                {m.num}
              </p>
              <p className="text-[14px] text-muted-foreground">{m.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Testimonios */}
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
              {/* Estrellas */}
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
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-avatar-bg)] text-[13px] font-bold text-[var(--color-primary)]"
                >
                  {t.initials}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-foreground">{t.name}</p>
                  <p className="text-[12px] text-muted-foreground">{t.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
