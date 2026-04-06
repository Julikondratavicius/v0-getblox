'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { isFirebaseClientConfigured } from '@/lib/firebase'

export function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useFirebaseAuth()
  const router = useRouter()
  const pathname = usePathname()

  React.useEffect(() => {
    if (!isFirebaseClientConfigured()) return
    if (!ready) return
    if (user) return
    const url = `/admin/login?next=${encodeURIComponent(pathname)}`
    router.replace(url)
  }, [user, ready, router, pathname])

  if (!isFirebaseClientConfigured()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-center text-sm text-slate-600">
        Configurá Firebase (<code className="rounded bg-white px-1">NEXT_PUBLIC_FIREBASE_*</code>) para usar el
        panel.
      </div>
    )
  }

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
