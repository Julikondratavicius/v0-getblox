import { BloxAdminShell } from '@/components/blox-admin/blox-admin-shell'
import { Toaster } from '@/components/ui/sonner'

export default function BloxAdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <BloxAdminShell>{children}</BloxAdminShell>
      <Toaster position="top-center" richColors />
    </>
  )
}
