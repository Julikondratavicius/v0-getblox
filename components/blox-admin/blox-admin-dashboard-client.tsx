'use client'

import { AdminOnboardingDialog } from '@/components/admin/admin-onboarding-dialog'
import { ActivationChecklist } from '@/components/admin/activation-checklist'
import { BloxAdminTopbar } from '@/components/blox-admin/blox-admin-topbar'

export function BloxAdminDashboardClient() {
  return (
    <>
      <AdminOnboardingDialog onExplore={() => {}} />
      <BloxAdminTopbar
        title="Dashboard"
        subtitle="Resumen de tu negocio y estado del panel. Datos de ejemplo en esta versión."
      />
      <div className="mx-auto max-w-3xl space-y-8 p-6 md:p-10">
        <ActivationChecklist />
        <section className="blox-panel border-dashed p-6 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            Métricas y gráficos podrán conectarse a tus datos reales en una siguiente iteración.
          </p>
        </section>
      </div>
    </>
  )
}
