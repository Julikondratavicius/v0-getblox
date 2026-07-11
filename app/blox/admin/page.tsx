'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useFeatures } from '@/hooks/useFeatures'

/**
 * Landing del panel del coach.
 *
 * Igual que en el panel de club, el Dashboard es lo primero que ve el coach.
 * Pero el Dashboard es una feature de plan pago (`miNegocio`): un coach del
 * plan free todavía no lo tiene, así que a ese lo mandamos a "Mis atletas".
 * La decisión es client-side porque el plan/flags se resuelven después de
 * autenticar (ver BloxAdminAccessGate) — el index ya monta dentro del provider.
 */
export default function BloxAdminIndexPage() {
  const router = useRouter()
  const features = useFeatures()

  React.useEffect(() => {
    router.replace(features.miNegocio ? '/blox/admin/dashboard' : '/blox/admin/clientes')
  }, [features.miNegocio, router])

  return (
    <div className="blox-admin flex min-h-[60vh] items-center justify-center bg-white">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E7EAE6] border-t-[#2a6b4a]" />
    </div>
  )
}
