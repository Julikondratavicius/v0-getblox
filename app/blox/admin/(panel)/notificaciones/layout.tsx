'use client'

import { useRequireFeature } from '@/hooks/useRequireFeature'

export default function NotificacionesLayout({ children }: { children: React.ReactNode }) {
  const allowed = useRequireFeature('notificaciones')
  if (!allowed) return null
  return <>{children}</>
}
