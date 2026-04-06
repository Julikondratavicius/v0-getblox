'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'

export function BloxAdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useFirebaseAuth()
  const router = useRouter()
  const pathname = usePathname()

  React.useEffect(() => {
    if (!ready) return
    if (user) return
    router.replace(`/blox/admin/login?next=${encodeURIComponent(pathname)}`)
  }, [user, ready, router, pathname])

  if (!ready) {
    return (
      <div className="blox-admin flex min-h-screen items-center justify-center bg-[var(--bg)] text-[var(--text-muted)]">
        Cargando sesión…
      </div>
    )
  }

  if (!user) {
    return null
  }

  return <>{children}</>
}
