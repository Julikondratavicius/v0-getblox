'use client'

import { AdminOnboardingDialog } from '@/components/admin/admin-onboarding-dialog'
import { ActivationChecklist } from '@/components/admin/activation-checklist'

export function AdminDashboardHome() {
  return (
    <>
      <AdminOnboardingDialog onExplore={() => {}} />
      <div className="mx-auto max-w-3xl space-y-8 p-6 md:p-10">
        <header>
          <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold tracking-tight text-slate-900 md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600">
            Resumen del panel. Completá el checklist para dejar tu espacio listo para tus
            alumnos.
          </p>
        </header>
        <ActivationChecklist />
        <section className="rounded-xl border border-dashed border-slate-200 bg-white/80 p-6 text-center">
          <p className="text-sm text-slate-500">
            Datos de ejemplo (beta): métricas y gráficos llegarán en la siguiente iteración.
          </p>
        </section>
      </div>
    </>
  )
}
