'use client'

import * as React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { isFirebaseClientConfigured } from '@/lib/firebase'

export function BloxAdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useFirebaseAuth()
  const router = useRouter()
  const pathname = usePathname()

  React.useEffect(() => {
    if (!isFirebaseClientConfigured()) return
    if (!ready) return
    if (user) return
    router.replace(`/blox/admin/login?next=${encodeURIComponent(pathname)}`)
  }, [user, ready, router, pathname])

  if (!isFirebaseClientConfigured()) {
    return (
      <div className="blox-admin flex min-h-screen items-center justify-center bg-[var(--bg)] p-6 text-center text-sm text-[var(--text-muted)]">
        Configurá Firebase:{' '}
        <code className="mx-1 rounded bg-[var(--surface)] px-1 text-[var(--text-title)]">NEXT_PUBLIC_FIREBASE_*</code>
      </div>
    )
  }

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
