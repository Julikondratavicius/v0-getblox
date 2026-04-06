import { BloxAdminAuthGuard } from '@/components/blox-admin/blox-admin-auth-guard'
import { BloxAdminShell } from '@/components/blox-admin/blox-admin-shell'
import { Toaster } from '@/components/ui/sonner'

export default function BloxAdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <BloxAdminAuthGuard>
      <>
        <BloxAdminShell>{children}</BloxAdminShell>
        <Toaster position="top-center" richColors />
      </>
    </BloxAdminAuthGuard>
  )
}
