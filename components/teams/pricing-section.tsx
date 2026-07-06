'use client'

import { useState } from 'react'
import { Check, ArrowRight } from 'lucide-react'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

const ANNUAL_DISCOUNT = 20

type Plan = {
  id: string
  name: string
  monthly: number
  annual: number // precio mensual equivalente facturando al año
  description: string
  features: string[]
  highlight?: boolean
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    monthly: 0,
    annual: 0,
    description: 'Para empezar y probar el producto.',
    features: [
      'Hasta 5 atletas',
      'App web del atleta',
      'Rutinas básicas',
      'Registro de sesiones y RPE',
    ],
  },
  {
    id: 'coach',
    name: 'Coach',
    monthly: 19,
    annual: 15,
    description: 'Para el profe que lleva sus propios atletas.',
    features: [
      'Todo lo de Free, más:',
      'Hasta 30 atletas',
      'Edición avanzada de perfiles',
      'Plantillas, progresión y %1RM/RPE',
      'Cobros y recordatorios',
      'Dashboard del negocio',
    ],
  },
  {
    id: 'box',
    name: 'Box',
    monthly: 49,
    annual: 39,
    description: 'Para un box, estudio o equipo.',
    features: [
      'Todo lo de Coach, más:',
      'Hasta 100 atletas',
      'Reportes de operación',
      'Métricas de asistencia y progreso',
      'Onboarding prioritario',
    ],
  },
  {
    id: 'club',
    name: 'Club / Red',
    monthly: 129,
    annual: 103,
    description: 'Para clubes, sedes o redes que necesitan operar con más estructura.',
    highlight: true,
    features: [
      'Todo lo de Box, más:',
      'Atletas ilimitados',
      'Multi-equipo, roster y sedes',
      'Calendario, convocatorias y asistencia',
      'Permisos por rol + altas médicas',
      'Reportes consolidados',
    ],
  },
]

const CUSTOM = {
  name: 'A medida',
  description: 'Para organizaciones grandes que necesitan una implementación propia.',
  features: ['Volumen y equipos ilimitados', 'Integraciones y API dedicada', 'Onboarding y soporte dedicados', 'Acuerdos a medida (SLA)'],
}

function demoLinkProps() {
  return { href: DEMO_CALENDLY_URL, target: '_blank' as const, rel: 'noopener noreferrer' }
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false)

  return (
    <section id="planes" className="relative z-[1] px-5 sm:px-8">
      <div className="mx-auto" style={{ maxWidth: 'var(--teams-container)' }}>
        {/* Toggle */}
        <div className="flex items-center justify-center gap-3">
          <span className={`text-[14px] font-medium ${!annual ? 'text-white' : 'text-white/45'}`}>Mensual</span>
          <button
            type="button"
            role="switch"
            aria-checked={annual}
            aria-label="Alternar facturación anual"
            onClick={() => setAnnual((v) => !v)}
            className={`relative h-7 w-12 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blox-mint)] ${
              annual ? 'bg-[var(--blox-mint)]' : 'bg-white/15'
            }`}
          >
            <span className={`absolute left-[3px] top-[3px] size-[22px] rounded-full bg-white transition-transform ${annual ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
          <span className={`flex items-center gap-1.5 text-[14px] font-medium ${annual ? 'text-white' : 'text-white/45'}`}>
            Anual
            <span className="rounded-full bg-[rgba(90,228,147,0.14)] px-2 py-0.5 text-[11px] font-bold text-[var(--blox-mint)]">
              −{ANNUAL_DISCOUNT}%
            </span>
          </span>
        </div>

        {/* Cards */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((plan) => {
            const isFree = plan.monthly === 0
            const price = annual ? plan.annual : plan.monthly
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-[var(--teams-radius-lg)] border p-6 ${
                  plan.highlight
                    ? 'border-[rgba(90,228,147,0.4)] bg-[rgba(90,228,147,0.05)] shadow-[0_0_60px_-20px_rgba(90,228,147,0.5)]'
                    : 'border-[var(--blox-border)] bg-[var(--blox-surface)]'
                }`}
              >
                {plan.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--blox-mint)] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[var(--blox-deep)]">
                    El más elegido
                  </span>
                )}
                <p className="text-[15px] font-semibold text-white">{plan.name}</p>
                <div className="mt-3 flex items-end gap-1.5">
                  <span className="text-[40px] font-bold leading-none text-white">${price}</span>
                  <span className="mb-1 text-[13px] text-white/50">{isFree ? 'Gratis' : 'USD / mes'}</span>
                </div>
                <p className="mt-1 h-4 text-[11.5px] font-medium text-[var(--blox-soft-mint)]">
                  {!isFree && annual ? `$${plan.annual * 12} facturado al año` : ''}
                </p>
                <p className="mt-3 text-[13px] leading-[1.5] text-white/60">{plan.description}</p>

                <ul className="mt-5 flex flex-1 flex-col gap-2.5">
                  {plan.features.map((f, i) => (
                    <li key={f} className="flex items-start gap-2">
                      {i === 0 && f.startsWith('Todo lo de') ? (
                        <span className="text-[13px] font-semibold text-white/80">{f}</span>
                      ) : (
                        <>
                          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-[rgba(90,228,147,0.14)] text-[var(--blox-mint)]">
                            <Check className="size-2.5" strokeWidth={3} aria-hidden />
                          </span>
                          <span className="text-[13px] leading-[1.45] text-white/75">{f}</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>

                <a
                  {...demoLinkProps()}
                  className={`mt-6 flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-[14px] font-semibold transition-all duration-200 ${
                    plan.highlight
                      ? 'teams-sweep bg-[var(--blox-mint)] text-[var(--blox-deep)] hover:bg-[var(--blox-soft-mint)]'
                      : 'border border-[var(--blox-border-strong)] text-white hover:border-[var(--blox-soft-mint)] hover:bg-[var(--blox-hover)]'
                  }`}
                >
                  Agendar demo
                </a>
              </div>
            )
          })}
        </div>

        {/* Banda A medida (custom, la escala más grande) */}
        <div className="mt-4 flex flex-col gap-6 rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface-2)] p-7 lg:flex-row lg:items-center lg:justify-between lg:p-9">
          <div className="max-w-[560px]">
            <p className="text-[20px] font-semibold text-white">{CUSTOM.name}</p>
            <p className="mt-2 text-[14.5px] leading-[1.55] text-white/60">{CUSTOM.description}</p>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {CUSTOM.features.map((f) => (
                <li key={f} className="flex items-center gap-1.5 text-[13px] text-white/75">
                  <span className="size-1.5 rounded-full bg-[var(--blox-mint)]" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <a
            {...demoLinkProps()}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] px-7 text-[15px] font-semibold text-[var(--blox-deep)] transition-colors hover:bg-[var(--blox-soft-mint)]"
          >
            Agendar demo
            <ArrowRight className="size-4" strokeWidth={2.2} aria-hidden />
          </a>
        </div>

        <p className="mt-8 text-center text-[12.5px] text-white/45">
          Precios en USD · Cambiás de plan cuando querés, sin penalidades · Cada demo es con nuestro equipo
        </p>
      </div>
    </section>
  )
}
