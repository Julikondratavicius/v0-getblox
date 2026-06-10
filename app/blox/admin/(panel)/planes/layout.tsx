'use client'

import { useRequireFeature } from '@/hooks/useRequireFeature'

export default function PlanesLayout({ children }: { children: React.ReactNode }) {
  const allowed = useRequireFeature('planesDePago')
  if (!allowed) return null
  return <>{children}</>
}
