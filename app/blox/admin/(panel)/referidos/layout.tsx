'use client'

import { useRequireFeature } from '@/hooks/useRequireFeature'

export default function ReferidosLayout({ children }: { children: React.ReactNode }) {
  const allowed = useRequireFeature('referidos')
  if (!allowed) return null
  return <>{children}</>
}
