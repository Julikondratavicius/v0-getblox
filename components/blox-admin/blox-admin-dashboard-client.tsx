'use client'

import { AdminOnboardingDialog } from '@/components/admin/admin-onboarding-dialog'
import { ActivationChecklist } from '@/components/admin/activation-checklist'
import { BloxAdminPageHeading } from '@/components/blox-admin/blox-admin-page-heading'

export function BloxAdminDashboardClient() {
  return (
    <div className="px-8 py-[28px]" style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}>
      <AdminOnboardingDialog onExplore={() => {}} />
      <BloxAdminPageHeading
        title="Mi negocio"
        subtitle="Resumen de tu negocio y estado del panel. Datos de ejemplo en esta versión."
      />
      <div className="mx-auto max-w-3xl space-y-8">
        <ActivationChecklist />
        <section className="blox-panel border-dashed p-6 text-center">
          <p className="text-sm text-[#8f8e8b]">
            Métricas y gráficos podrán conectarse a tus datos reales en una siguiente iteración.
          </p>
        </section>
      </div>
    </div>
  )
}
