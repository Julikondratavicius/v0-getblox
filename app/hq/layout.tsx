import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { HqSidebar } from '@/components/hq/sidebar'
import { LoginGate } from '@/components/hq/login-gate'
import { hasHqSession, hqEnabled } from '@/lib/hq/auth'
import './hq.css'

export const metadata: Metadata = {
  // `absolute` corta el template "%s | Blox" del layout raíz: esto no es Blox.
  title: { absolute: 'HQ' },
  robots: { index: false, follow: false, nocache: true },
}

export const dynamic = 'force-dynamic'

export default async function HqLayout({ children }: { children: React.ReactNode }) {
  // Sin contraseña configurada el dashboard directamente no existe.
  if (!hqEnabled()) notFound()

  if (!(await hasHqSession())) {
    return (
      <div className="hq">
        <LoginGate />
      </div>
    )
  }

  return (
    <div className="hq">
      <div className="hq-shell">
        <Suspense fallback={<aside className="hq-side" />}>
          <HqSidebar />
        </Suspense>
        <main className="hq-main">{children}</main>
      </div>
    </div>
  )
}
