'use client'

/**
 * Gate de página por feature. Redirige a /blox/admin/clientes con un toast
 * informativo si el coach actual no tiene la feature en su plan.
 *
 * Uso:
 *   export default function MensajesPage() {
 *     const allowed = useRequireFeature('mensajes')
 *     if (!allowed) return null
 *     return <MensajesPageClient />
 *   }
 *
 * Por qué redirigir y no mostrar 403:
 *   El sidebar ya oculta el link. Si alguien llega vía URL directa,
 *   es probable que sea por copy/paste de otro plan o link viejo.
 *   Redirigir es más amigable que mostrar un error.
 */

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useFeatures } from '@/hooks/useFeatures'
import type { FeatureFlags } from '@/lib/config/features.config'

/** Etiquetas user-facing para usar en el toast del redirect. */
const FEATURE_LABELS: Partial<Record<keyof FeatureFlags, string>> = {
  mensajes:        'Mensajes',
  notificaciones:  'Notificaciones',
  planesDePago:    'Planes de pago',
  miNegocio:       'Mi negocio',
  referidos:       'Referidos',
  wods:            'WODs',
  equipoCoaches:   'Equipo de coaches',
  reportes:        'Reportes',
  rutinasGrupales: 'Rutinas grupales',
}

export function useRequireFeature(feature: keyof FeatureFlags): boolean {
  const features = useFeatures()
  const router = useRouter()
  const allowed = !!features[feature]

  useEffect(() => {
    if (!allowed) {
      const label = FEATURE_LABELS[feature] ?? feature
      toast.error(`${label} no está disponible en tu plan actual.`)
      router.replace('/blox/admin/clientes')
    }
  }, [allowed, feature, router])

  return allowed
}
