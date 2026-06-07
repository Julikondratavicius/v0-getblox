'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useFeatures } from '@/hooks/useFeatures'

export default function WodsLayout({ children }: { children: React.ReactNode }) {
  const features = useFeatures()
  const router = useRouter()

  useEffect(() => {
    if (!features.wods) {
      router.replace('/blox/admin/clientes')
    }
  }, [features.wods, router])

  if (!features.wods) return null

  return <>{children}</>
}
