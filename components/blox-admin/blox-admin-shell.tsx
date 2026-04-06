'use client'

import { BloxAdminAppTopbar } from '@/components/blox-admin/blox-admin-app-topbar'
import { BloxAdminSidebar } from '@/components/blox-admin/blox-admin-sidebar'

export function BloxAdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="blox-admin flex min-h-screen">
      <BloxAdminSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#fafaf8]">
        <BloxAdminAppTopbar />
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
      </div>
    </div>
  )
}
