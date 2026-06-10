'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'
import { analytics } from '@/lib/analytics'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

const ANNUAL_DISCOUNT = 20 // %

type Plan = {
  id: string
  name: string
  monthlyPrice: number
  annualMonthlyPrice: number
  badge: string
  description: string
  features: string[]
  cta: string
  ctaHref: string
  highlight: boolean
  isFree: boolean
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 0,
    annualMonthlyPrice: 0,
    badge: 'Gratis para siempre',
    description: 'Para el PF que recién arranca y quiere probar el producto.',
    features: [
      'Hasta 5 alumnos',
      'Gestión básica de alumnos',
      'Creación de rutinas simples',
      'Vista web para el alumno',
      'Soporte por email',
    ],
    cta: 'Agendar demo',
    ctaHref: DEMO_CALENDLY_URL,
    highlight: false,
    isFree: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 15,
    annualMonthlyPrice: 12,
    badge: 'Recomendado',
    description: 'Para el PF profesional con 6–30 alumnos.',
    features: [
      'Hasta 30 alumnos',
      'Rutinas avanzadas con %1RM y RPE',
      'Cobros automáticos (Mercado Pago / Stripe / PayPal)',
      'Alertas de alumnos en riesgo de abandono',
      'Biblioteca de ejercicios personalizada',
      'Branding propio en la app del alumno',
      'Soporte prioritario',
    ],
    cta: 'Agendar demo',
    ctaHref: DEMO_CALENDLY_URL,
    highlight: true,
    isFree: false,
  },
  {
    id: 'studio',
    name: 'Studio',
    monthlyPrice: 30,
    annualMonthlyPrice: 25,
    badge: 'Para equipos',
    description: 'Para boxes, estudios boutique o PF con equipo.',
    features: [
      'Hasta 60 miembros',
      'Múltiples entrenadores (hasta 3 cuentas)',
      'Reservas y turnos en tiempo real',
      'Coordinación de clases con cupos',
      'Branding propio en la app del alumno',
      'Soporte prioritario + chat',
    ],
    cta: 'Agendar demo',
    ctaHref: DEMO_CALENDLY_URL,
    highlight: false,
    isFree: false,
  },
  {
    id: 'gym',
    name: 'Gym',
    monthlyPrice: 59,
    annualMonthlyPrice: 49,
    badge: 'Escalable',
    description: 'Para gimnasios medianos, múltiples sedes o +60 miembros.',
    features: [
      'Miembros ilimitados',
      'Entrenadores ilimitados',
      'Múltiples sedes',
      'Reportes avanzados y analíticas',
      'API para integraciones custom',
      'Soporte 24/7 + onboarding dedicado',
    ],
    cta: 'Hablar con el equipo',
    ctaHref: 'mailto:getbloxapp@gmail.com',
    highlight: false,
    isFree: false,
  },
]

export function LandingPricing() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()
  const [annual, setAnnual] = useState(false)

  function displayPrice(plan: Plan) {
    if (plan.isFree) return '$0'
    return annual ? `$${plan.annualMonthlyPrice}` : `$${plan.monthlyPrice}`
  }

  function annualTotal(plan: Plan) {
    return plan.annualMonthlyPrice * 12
  }

  return (
    <section id="precios" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-16 sm:py-20 scroll-mt-28">
      <div className="flex flex-col items-center gap-10">

        {/* Encabezado */}
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
            PRECIOS
          </p>
          <h2 className="w-full max-w-[720px] text-[28px] font-medium leading-[1.2] text-foreground sm:text-[36px] md:text-[48px] lg:text-[52px]">
            Empezá donde estás.{' '}
            <span className="text-[var(--color-primary)]">Escalá cuando crezcas.</span>
          </h2>
          <p className="max-w-[640px] text-lg leading-[1.6] text-muted-foreground">
            Sin sorpresas. Cambiás de plan cuando querés, sin penalidades.
          </p>
        </div>

        {/* Toggle mensual / anual */}
        <div className="flex items-center gap-3">
          <span className={`text-[14px] font-medium ${!annual ? 'text-foreground' : 'text-muted-foreground'}`}>
            Mensual
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={annual}
            onClick={() => {
              setAnnual((v) => {
                analytics.pricingToggle(!v)
                return !v
              })
            }}
            className={`relative h-7 w-12 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
              annual ? 'bg-[var(--color-primary)]' : 'bg-[#d1d5db] dark:bg-[#2a3a2a]'
            }`}
          >
            <span
              className={`absolute top-[3px] left-[3px] size-[22px] rounded-full bg-white shadow-sm transition-transform ${
                annual ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
          <span className={`flex items-center gap-1.5 text-[14px] font-medium ${annual ? 'text-foreground' : 'text-muted-foreground'}`}>
            Anual
            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#15803d] dark:bg-[#1a3322] dark:text-[#3d8f63]">
              -{ANNUAL_DISCOUNT}%
            </span>
          </span>
        </div>

        {/* Cards */}
        <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.id}
              className={`flex flex-col gap-5 rounded-[20px] border p-6 sm:p-7 ${
                plan.highlight
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
                  : 'border-border bg-card'
              }`}
              initial={shouldReduce ? { opacity: 1, y: 0 } : { opacity: 0, y: yIn(24) }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: duration(0.55), delay: shouldReduce ? 0 : i * 0.08, ease: 'easeOut' }}
            >
              {/* Badge */}
              <span
                className={`self-start rounded-full px-3 py-1 text-[11px] font-semibold ${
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
                <div className="mt-1 flex items-end gap-1.5">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={`${plan.id}-${annual ? 'annual' : 'monthly'}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className={`text-[40px] font-bold leading-none ${plan.highlight ? 'text-white' : 'text-foreground'}`}
                    >
                      {displayPrice(plan)}
                    </motion.span>
                  </AnimatePresence>
                  <span className={`mb-1 text-[13px] ${plan.highlight ? 'text-white/70' : 'text-muted-foreground'}`}>
                    {plan.isFree ? '' : 'USD / mes'}
                  </span>
                </div>

                {/* Nota anual */}
                <AnimatePresence>
                  {annual && !plan.isFree && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`mt-1 text-[11px] font-medium ${plan.highlight ? 'text-white/60' : 'text-muted-foreground'}`}
                    >
                      ${annualTotal(plan)} USD facturado al año
                    </motion.p>
                  )}
                </AnimatePresence>

                <p className={`mt-2 text-[13px] leading-relaxed ${plan.highlight ? 'text-white/80' : 'text-muted-foreground'}`}>
                  {plan.description}
                </p>
              </div>

              {/* Features */}
              <ul className="flex flex-col gap-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check
                      className={`mt-0.5 size-3.5 shrink-0 ${plan.highlight ? 'text-white' : 'text-[var(--color-primary)]'}`}
                      strokeWidth={2.5}
                    />
                    <span className={`text-[13px] ${plan.highlight ? 'text-white' : 'text-foreground'}`}>
                      {f}
                    </span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <div className="mt-auto">
                <a
                  href={plan.ctaHref}
                  target={plan.ctaHref.startsWith('http') ? '_blank' : undefined}
                  rel={plan.ctaHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                  onClick={() => {
                    const price = annual ? plan.annualMonthlyPrice : plan.monthlyPrice
                    analytics.pricingPlanClick(plan.name, price, annual)
                  }}
                  className={`flex h-11 w-full items-center justify-center rounded-xl text-[14px] font-bold transition-colors ${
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

        <div className="flex flex-col items-center gap-2 text-center">
          <p className="max-w-[560px] text-[14px] leading-[1.65] text-foreground">
            Empezá con el plan Starter <strong>100% gratis</strong>. No requerimos
            tarjeta de crédito. Escalá cuando tu negocio lo necesite.
          </p>
          <p className="text-[12px] text-muted-foreground">
            Precios en USD · Podés cambiar de plan o cancelar en cualquier momento
          </p>
        </div>
      </div>
    </section>
  )
}
