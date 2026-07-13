'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useFeatures } from '@/hooks/useFeatures'

export default function MarcasLayout({ children }: { children: React.ReactNode }) {
  const features = useFeatures()
  const router = useRouter()

  useEffect(() => {
    if (!features.marcas) {
      router.replace('/blox/admin/clientes')
    }
  }, [features.marcas, router])

  if (!features.marcas) return null

  return <>{children}</>
}
