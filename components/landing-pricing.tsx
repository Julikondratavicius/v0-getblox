'use client'

import { motion } from 'framer-motion'
import { Check, Zap } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const PLANS = [
  {
    id: 'fundador',
    name: 'Fundador',
    price: '$12',
    period: 'USD / mes',
    badge: 'Precio de lanzamiento',
    description: 'Para el PF que quiere dejar atrás el caos de Excel y WhatsApp.',
    features: [
      'Hasta 15 clientes',
      'Rutinas con %1RM y RPE',
      'Vista de rutina para el alumno (sin app)',
      'Seguimiento de sesiones y RPE',
      'Alertas de clientes en riesgo',
      'Biblioteca de ejercicios personalizada',
      'Soporte por email',
    ],
    cta: 'Sumate a la lista',
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$28',
    period: 'USD / mes',
    badge: 'Más popular',
    description: 'Para el PF que ya escala y necesita herramientas de primer nivel.',
    features: [
      'Clientes ilimitados',
      'Todo lo del plan Fundador',
      'Cobros automáticos (Mercado Pago · Stripe)',
      'Recordatorios de pago por WhatsApp',
      'Reportes de adherencia y progreso',
      'Branding propio en la app del alumno',
      'Soporte prioritario',
    ],
    cta: 'Sumate a la lista',
    highlight: true,
  },
] as const

export function LandingPricing() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()

  return (
    <section id="precios" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col items-center gap-12">
        {/* Encabezado */}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-1">
            <Zap className="size-[18px] text-[var(--color-primary)]" strokeWidth={2} aria-hidden />
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              Precios
            </p>
          </div>
          <h2 className="w-full max-w-[640px] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[52px]">
            Al precio justo{' '}
            <span className="text-[var(--color-primary)]">para LATAM</span>
          </h2>
          <p className="max-w-md text-lg text-muted-foreground">
            Sin trucos. Sin planes anuales obligatorios. Cancelás cuando querés.
          </p>
        </div>

        {/* Cards */}
        <div className="grid w-full max-w-[860px] grid-cols-1 gap-6 md:grid-cols-2">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.id}
              className={`flex flex-col gap-6 rounded-[20px] border p-8 ${
                plan.highlight
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                  : 'border-border bg-card'
              }`}
              initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(24) }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: duration(0.55), delay: shouldReduce ? 0 : i * 0.1, ease: 'easeOut' }}
            >
              {/* Badge */}
              <span
                className={`self-start rounded-full px-3 py-1 text-[12px] font-semibold ${
                  plan.highlight
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--color-avatar-bg)] text-[var(--color-primary)]'
                }`}
              >
                {plan.badge}
              </span>

              {/* Precio */}
              <div>
                <p className={`text-[14px] font-semibold ${plan.highlight ? 'text-white/70' : 'text-muted-foreground'}`}>
                  {plan.name}
                </p>
                <div className="mt-1 flex items-end gap-2">
                  <span className={`text-[48px] font-bold leading-none ${plan.highlight ? 'text-white' : 'text-foreground'}`}>
                    {plan.price}
                  </span>
                  <span className={`mb-1.5 text-[15px] ${plan.highlight ? 'text-white/70' : 'text-muted-foreground'}`}>
                    {plan.period}
                  </span>
                </div>
                <p className={`mt-2 text-[14px] leading-relaxed ${plan.highlight ? 'text-white/80' : 'text-muted-foreground'}`}>
                  {plan.description}
                </p>
              </div>

              {/* Features */}
              <ul className="flex flex-col gap-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check
                      className={`mt-0.5 size-4 shrink-0 ${plan.highlight ? 'text-white' : 'text-[var(--color-primary)]'}`}
                      strokeWidth={2.5}
                    />
                    <span className={`text-[14px] ${plan.highlight ? 'text-white' : 'text-foreground'}`}>
                      {f}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <div className="mt-auto">
                <a
                  href="#waitlist"
                  className={`flex h-12 w-full items-center justify-center rounded-xl text-[15px] font-bold transition-colors ${
                    plan.highlight
                      ? 'bg-white text-[var(--color-primary)] hover:bg-white/90'
                      : 'bg-[var(--color-primary)] text-white hover:bg-[#235a3e]'
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            </motion.div>
          ))}
        </div>

        <p className="text-center text-[13px] text-muted-foreground">
          Los precios son en USD. Facturación mensual. Sin permanencia mínima.
        </p>
      </div>
    </section>
  )
}
