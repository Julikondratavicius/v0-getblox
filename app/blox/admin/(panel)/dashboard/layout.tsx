'use client'

import { useRequireFeature } from '@/hooks/useRequireFeature'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const allowed = useRequireFeature('miNegocio')
  if (!allowed) return null
  return <>{children}</>
}
