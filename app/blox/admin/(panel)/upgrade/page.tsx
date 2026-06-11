'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Check, Lock, Sparkles } from 'lucide-react'
import { cheapestPlanWith, PLAN_META, type FeatureFlags } from '@/lib/config/features.config'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

// Pitch por feature — qué es y qué obtenés al desbloquearla.
const FEATURE_PITCH: Partial<Record<keyof FeatureFlags, { title: string; desc: string; bullets: string[] }>> = {
  miNegocio: {
    title: 'Mi negocio',
    desc: 'El tablero con la salud de tu negocio de un vistazo.',
    bullets: ['Ingresos y cobros del mes', 'Alumnos activos y en riesgo', 'Adherencia y retención'],
  },
  planesDePago: {
    title: 'Planes de pago',
    desc: 'Cobrá a tiempo sin perseguir a nadie por WhatsApp.',
    bullets: ['Recordatorios automáticos de cobro', 'Seguimiento de pagos por alumno', 'Estado de cuenta de cada cliente'],
  },
  editarCliente: {
    title: 'Edición avanzada de clientes',
    desc: 'Gestioná el perfil completo de cada alumno.',
    bullets: ['Datos de salud y lesiones', 'Notas privadas', 'Historial detallado'],
  },
  equipoCoaches: {
    title: 'Equipo de coaches',
    desc: 'Sumá entrenadores a tu estudio y repartí la cartera.',
    bullets: ['Varios coaches en una cuenta', 'Asignación de alumnos por coach', 'Visión del equipo'],
  },
  reportes: {
    title: 'Reportes y analytics',
    desc: 'Métricas profundas de tu operación.',
    bullets: ['Reportes exportables', 'Evolución mes a mes', 'NPS de tus alumnos'],
  },
}

function UpgradeInner() {
  const router = useRouter()
  const params = useSearchParams()
  const feature = params.get('f') as keyof FeatureFlags | null

  const targetPlan = feature ? cheapestPlanWith(feature) : null
  const planMeta = targetPlan ? PLAN_META[targetPlan] : PLAN_META.pro
  const pitch = (feature && FEATURE_PITCH[feature]) || {
    title: 'Función premium',
    desc: 'Esta función está disponible en un plan superior.',
    bullets: ['Más herramientas para tu negocio', 'Acompañamiento de BLOX'],
  }

  return (
    <div className="mx-auto max-w-[480px] px-5 py-6" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <button
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1.5 text-[13px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#302f2b]"
      >
        <ArrowLeft className="size-4" />
        Volver
      </button>

      <div className="overflow-hidden rounded-3xl border border-[#edece7] bg-white">
        {/* Hero */}
        <div
          className="relative overflow-hidden px-6 py-7 text-center"
          style={{ background: 'linear-gradient(135deg, #1a3829 0%, #2a6b4a 100%)' }}
        >
          <div
            className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.18), transparent)' }}
          />
          <div className="relative mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-white/12">
            <Lock className="size-7 text-[#72e0a0]" strokeWidth={1.75} />
          </div>
          <p className="relative inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#72e0a0]">
            <Sparkles className="size-3" strokeWidth={2.5} />
            Plan {planMeta.label}
          </p>
          <h1 className="relative mt-3 text-[24px] font-black leading-tight text-white">{pitch.title}</h1>
          <p className="relative mt-1.5 text-[14px] leading-relaxed text-white/70">{pitch.desc}</p>
        </div>

        {/* Bullets */}
        <div className="px-6 py-6">
          <p className="mb-3 text-[12px] font-bold uppercase tracking-widest text-[#8f8e8b]">Qué vas a obtener</p>
          <ul className="space-y-2.5">
            {pitch.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#f0f9f4]">
                  <Check className="size-3 text-[#2a6b4a]" strokeWidth={3} />
                </span>
                <span className="text-[14px] text-[#302f2b]">{b}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-2">
            <a
              href={DEMO_CALENDLY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
            >
              Quiero el plan {planMeta.label}
            </a>
            <Link
              href="/blox/admin/clientes"
              className="flex h-11 w-full items-center justify-center rounded-xl text-[13px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#302f2b]"
            >
              Ahora no
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function UpgradePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center"><div className="size-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" /></div>}>
      <UpgradeInner />
    </Suspense>
  )
}
