import { BloxAdminShell } from '@/components/blox-admin/blox-admin-shell'
import { Toaster } from '@/components/ui/sonner'
import { SwRegister } from '@/components/client-app/sw-register'
import { CoachPushActivation } from '@/components/blox-admin/coach-push-activation'

export default function BloxAdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <SwRegister />
      <BloxAdminShell>{children}</BloxAdminShell>
      <CoachPushActivation />
      <Toaster position="top-center" richColors />
    </>
  )
}
