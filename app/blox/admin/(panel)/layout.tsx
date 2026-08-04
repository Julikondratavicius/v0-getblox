import { BloxAdminShell } from '@/components/blox-admin/blox-admin-shell'
import { Toaster } from '@/components/ui/sonner'
import { SwRegister } from '@/components/client-app/sw-register'
import { CoachPushActivation } from '@/components/blox-admin/coach-push-activation'
import { BloxSplash } from '@/components/shared/blox-splash'

export default function BloxAdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <>
      <BloxSplash surface="admin" />
      <SwRegister />
      <BloxAdminShell>{children}</BloxAdminShell>
      <CoachPushActivation />
      <Toaster position="top-center" richColors />
    </>
  )
}
