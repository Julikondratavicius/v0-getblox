'use client'

import { BloxAdminAppTopbar } from '@/components/blox-admin/blox-admin-app-topbar'
import { BloxAdminSidebar } from '@/components/blox-admin/blox-admin-sidebar'

/** Layout alineado a Figma: fondo #fafaf8, sidebar y panel principal tarjetas redondeadas 16px. */
export function BloxAdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="blox-admin flex min-h-screen bg-[#fafaf8]">
      <BloxAdminSidebar />
      <div className="m-3 ml-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#edece7] bg-white">
        <BloxAdminAppTopbar />
        <div className="min-h-0 flex-1 overflow-auto bg-white">{children}</div>
      </div>
    </div>
  )
}
