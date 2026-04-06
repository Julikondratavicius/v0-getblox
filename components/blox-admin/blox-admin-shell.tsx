'use client'

import { BloxAdminSidebar } from '@/components/blox-admin/blox-admin-sidebar'

export function BloxAdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="blox-admin flex min-h-screen">
      <BloxAdminSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg)]">{children}</div>
    </div>
  )
}
