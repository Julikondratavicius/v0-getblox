'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useSafeAnimation } from '@/utils/useReducedMotion'

const ANNUAL_DISCOUNT = 30 // %

const PLANS = [
  {
    id: 'fundador',
    name: 'Fundador Trainer',
    monthlyPrice: 12,
    badge: 'Precio de lanzamiento',
    description: 'Para el PF que quiere dejar de improvisar, ordenar su comunidad y gestionar como un profesional.',
    features: [
      'Gestionás hasta 15 alumnos en simultáneo',
      'Diseñás rutinas avanzadas con %1RM y RPE',
      'Ofrecés vista de rutina web para tu alumno',
      'Supervisás sesiones y respuestas de RPE',
      'Recibís alertas automáticas de alumnos en riesgo',
      'Creás tu propia biblioteca de ejercicios',
      'Accedés a soporte directo por email',
    ],
    cta: 'Sumate a la lista',
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Blox Pro / Gym',
    monthlyPrice: 28,
    badge: 'Escalable',
    description: 'Para estudios y gimnasios que escalan, automatizan sus procesos y construyen marca propia.',
    features: [
      'Recibís alumnos y miembros ilimitados',
      'Desbloqueás todo el plan Fundador',
      'Sincronizás tus cobros con Mercado Pago y Stripe',
      'Automatizás el envío de recordatorios de pago',
      'Coordinás turnos y reservas de clases en tiempo real',
      'Mostrás tu propio branding en la app del alumno',
      'Accedés a soporte técnico prioritario',
    ],
    cta: 'Sumate a la lista',
    highlight: true,
  },
] as const

export function LandingPricing() {
  const { shouldReduce, yIn, duration } = useSafeAnimation()
  const [annual, setAnnual] = useState(false)

  function displayPrice(monthly: number) {
    if (!annual) return `$${monthly}`
    return `$${Math.round(monthly * (1 - ANNUAL_DISCOUNT / 100))}`
  }

  function annualTotal(monthly: number) {
    return Math.round(monthly * (1 - ANNUAL_DISCOUNT / 100)) * 12
  }

  return (
    <section id="precios" className="mx-auto max-w-[1280px] px-4 py-20 sm:px-16 scroll-mt-28">
      <div className="flex flex-col items-center gap-10">

        {/* Encabezado */}
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-1">
            <span className="text-[13px] font-semibold text-[var(--color-primary)]" aria-hidden>
              ⚡
            </span>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-primary)]">
              PROGRAMA FUNDADOR
            </p>
          </div>
          <h2 className="w-full max-w-[720px] text-[36px] font-medium leading-[1.2] text-foreground sm:text-[48px] md:text-[52px]">
            Elegí tu plan.{' '}
            <span className="text-[var(--color-primary)]">Congelá tu tarifa para siempre.</span>
          </h2>
          <p className="max-w-[640px] text-lg leading-[1.6] text-muted-foreground">
            Sin contratos largos ni comisiones ocultas. Asegurá tu precio de lanzamiento hoy, accedé a
            todas las futuras actualizaciones de IA sin pagar de más, y dejá que nosotros mudemos tus
            datos gratis en 24 horas.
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
            onClick={() => setAnnual((v) => !v)}
            className={`relative h-7 w-12 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
              annual ? 'bg-[var(--color-primary)]' : 'bg-[#d1d5db]'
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
            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#15803d]">
              -{ANNUAL_DISCOUNT}%
            </span>
          </span>
        </div>

        {/* Cards */}
        <div className="grid w-full max-w-[860px] grid-cols-1 gap-6 md:grid-cols-2">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.id}
              className={`flex flex-col gap-6 rounded-[20px] border p-8 ${
                plan.highlight
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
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
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={`${plan.id}-${annual ? 'annual' : 'monthly'}`}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className={`text-[48px] font-bold leading-none ${plan.highlight ? 'text-white' : 'text-foreground'}`}
                    >
                      {displayPrice(plan.monthlyPrice)}
                    </motion.span>
                  </AnimatePresence>
                  <span className={`mb-1.5 text-[15px] ${plan.highlight ? 'text-white/70' : 'text-muted-foreground'}`}>
                    USD / mes
                  </span>
                </div>

                {/* Nota anual */}
                <AnimatePresence>
                  {annual && (
                    <motion.p
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`mt-1 text-[12px] font-medium ${plan.highlight ? 'text-white/60' : 'text-muted-foreground'}`}
                    >
                      ${annualTotal(plan.monthlyPrice)} USD facturado una vez al año
                    </motion.p>
                  )}
                </AnimatePresence>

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

        <div className="flex flex-col items-center gap-2 text-center">
          <p className="max-w-[560px] text-[14px] leading-[1.65] text-foreground">
            Sumarte a la lista de espera es <strong>100% gratis</strong>. No requerimos
            tarjeta de crédito. Asegurás tu lugar y congelás esta tarifa preferencial para
            cuando liberemos tu lote de acceso.
          </p>
          <p className="text-[12px] text-muted-foreground">
            Precios en USD · Podés cambiar de plan o cancelar en cualquier momento
          </p>
        </div>
      </div>
    </section>
  )
}
