'use client'

import { BloxAdminAppTopbar } from '@/components/blox-admin/blox-admin-app-topbar'
import { BloxAdminNavProvider } from '@/components/blox-admin/blox-admin-nav-context'
import { BloxAdminSidebar } from '@/components/blox-admin/blox-admin-sidebar'

/** Fondo #fafaf8; padre con padding y gap 12px; sidebar y contenido = tarjetas blancas 16px separadas. */
export function BloxAdminShell({ children }: { children: React.ReactNode }) {
  return (
    <BloxAdminNavProvider>
      <div className="blox-admin box-border flex min-h-screen gap-3 bg-[#fafaf8] p-3">
        <BloxAdminSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white">
          <BloxAdminAppTopbar />
          <div className="min-h-0 flex-1 overflow-auto bg-white">{children}</div>
        </div>
      </div>
    </BloxAdminNavProvider>
  )
}
