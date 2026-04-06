'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useFirebaseAuth()
  const router = useRouter()
  const pathname = usePathname()

  React.useEffect(() => {
    if (!ready) return
    if (user) return
    const url = `/admin/login?next=${encodeURIComponent(pathname)}`
    router.replace(url)
  }, [user, ready, router, pathname])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Cargando sesión…
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
