'use client'

import { useRequireFeature } from '@/hooks/useRequireFeature'

export default function MensajesLayout({ children }: { children: React.ReactNode }) {
  const allowed = useRequireFeature('mensajes')
  if (!allowed) return null
  return <>{children}</>
}
