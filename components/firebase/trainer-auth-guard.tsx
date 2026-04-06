'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'

export function TrainerAuthGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useFirebaseAuth()
  const router = useRouter()

  React.useEffect(() => {
    if (!ready) return
    if (!user) {
      router.replace('/login')
    }
  }, [user, ready, router])

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-slate-600">
        Cargando sesión…
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
