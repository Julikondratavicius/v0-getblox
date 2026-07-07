'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { IconCheck as Check, IconSparkles as Sparkles, IconArrowUpRight as ArrowUpRight, IconTrendingUp as TrendingUp } from '@tabler/icons-react'
import { cheapestPlanWith, PLAN_META, type FeatureFlags } from '@/lib/config/features.config'
import { useCoach } from '@/components/blox-admin/coach-context'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

// Pitch por feature — qué es y qué obtenés al desbloquearla.
const FEATURE_PITCH: Partial<Record<keyof FeatureFlags, { title: string; hook: string; bullets: string[] }>> = {
  miNegocio: {
    title: 'Mi negocio',
    hook: 'Dejá de adivinar. Mirá el estado de tu negocio de un vistazo y tomá mejores decisiones.',
    bullets: ['Ingresos y cobros del mes en tiempo real', 'Alumnos activos, nuevos y en riesgo', 'Adherencia y retención por alumno'],
  },
  planesDePago: {
    title: 'Planes de pago',
    hook: 'Cobrá a tiempo todos los meses sin perseguir a nadie por WhatsApp.',
    bullets: ['Recordatorios automáticos de cobro', 'Seguimiento de pagos por alumno', 'Estado de cuenta de cada cliente'],
  },
  editarCliente: {
    title: 'Edición avanzada de clientes',
    hook: 'Gestioná el perfil completo de cada alumno, sin perder ningún dato.',
    bullets: ['Notas privadas por alumno', 'Historial detallado', 'Datos administrativos editables'],
  },
  equipoCoaches: {
    title: 'Equipo de coaches',
    hook: 'Escalá tu estudio sumando entrenadores y repartiendo la cartera.',
    bullets: ['Varios coaches en una cuenta', 'Asignación de alumnos por coach', 'Visión completa del equipo'],
  },
  reportes: {
    title: 'Reportes y analytics',
    hook: 'Entendé tu operación con métricas profundas y exportables.',
    bullets: ['Reportes exportables', 'Evolución mes a mes', 'NPS de tus alumnos'],
  },
}

function UpgradeInner() {
  const params = useSearchParams()
  const { plan: currentPlan } = useCoach()
  const feature = params.get('f') as keyof FeatureFlags | null

  const targetPlan = (feature ? cheapestPlanWith(feature) : null) ?? 'pro'
  const planMeta = PLAN_META[targetPlan]
  const currentMeta = PLAN_META[currentPlan] ?? PLAN_META.free
  const pitch = (feature && FEATURE_PITCH[feature]) || {
    title: 'Función premium',
    hook: 'Llevá tu gestión al siguiente nivel con más herramientas de BLOX.',
    bullets: ['Más herramientas para tu negocio', 'Acompañamiento del equipo de BLOX'],
  }

  return (
    <div className="mx-auto max-w-[460px] px-5 py-8" style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}>
      <div className="overflow-hidden rounded-[28px] border border-[#E7EAE6] bg-white shadow-[0_20px_50px_-20px_rgba(42,107,74,0.35)]">
        {/* ── Hero ─────────────────────────────────────────────────────────── */}
        <div
          className="relative overflow-hidden px-7 pb-8 pt-9 text-center"
          style={{ background: '#1a3829' }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.22), transparent 70%)' }} />
          <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full" style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.10), transparent 70%)' }} />

          <span className="relative inline-flex items-center gap-1.5 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/12 px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-[#72e0a0]">
            <Sparkles className="size-3" strokeWidth={2.5} />
            Plan {planMeta.label}
          </span>

          <h1 className="relative mt-4 text-[28px] font-black leading-[1.1] tracking-tight text-white">
            {pitch.title}
          </h1>
          <p className="relative mx-auto mt-2.5 max-w-[320px] text-[14px] leading-relaxed text-white/75">
            {pitch.hook}
          </p>

          {/* Precio */}
          <div className="relative mt-5 inline-flex items-baseline gap-1.5 rounded-lg bg-white/10 px-5 py-2.5 backdrop-blur-sm">
            <span className="text-[22px] font-black text-white">{planMeta.priceLabel}</span>
          </div>
        </div>

        {/* ── Body ─────────────────────────────────────────────────────────── */}
        <div className="px-7 py-7">
          {/* Comparativa de plan */}
          <div className="mb-6 flex items-center justify-center gap-2 text-[13px] font-semibold">
            <span className="rounded-lg bg-[#F3F5F2] px-2.5 py-1 text-[#667069]">{currentMeta.label}</span>
            <TrendingUp className="size-4 text-[#2a6b4a]" strokeWidth={2.5} />
            <span className="rounded-lg bg-[#f0f9f4] px-2.5 py-1 text-[#2a6b4a]">{planMeta.label}</span>
          </div>

          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.14em] text-[#667069]">Qué vas a desbloquear</p>
          <ul className="space-y-3">
            {pitch.bullets.map((b) => (
              <li key={b} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--admin-btn)]">
                  <Check className="size-3 text-[var(--admin-btn-fg)]" strokeWidth={3.5} />
                </span>
                <span className="text-[14px] font-medium leading-snug text-[#0C0E0C]">{b}</span>
              </li>
            ))}
          </ul>

          {/* CTA */}
          <a
            href={DEMO_CALENDLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-7 flex h-[54px] w-full items-center justify-center gap-2 rounded-lg text-[16px] font-black text-white shadow-[0_10px_24px_-8px_rgba(42,107,74,0.6)] transition-all active:scale-[0.98]"
            style={{ background: '#1a3829' }}
          >
            Quiero el plan {planMeta.label}
            <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2.75} />
          </a>
          <p className="mt-2.5 text-center text-[12px] text-[#667069]">
            Coordinás una llamada de 15 min con el equipo de BLOX. Sin compromiso.
          </p>

          <Link
            href="/blox/admin/clientes"
            className="mt-3 flex h-10 w-full items-center justify-center rounded-xl text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#667069]"
          >
            Ahora no
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function UpgradePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><div className="size-7 animate-spin rounded-full border-[3px] border-[#E7EAE6] border-t-[#2a6b4a]" /></div>}>
      <UpgradeInner />
    </Suspense>
  )
}
