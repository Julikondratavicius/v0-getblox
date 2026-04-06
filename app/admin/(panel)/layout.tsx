import { AdminAuthGuard } from '@/components/admin/admin-auth-guard'
import { AdminSidebar } from '@/components/admin/admin-sidebar'

export default function AdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <AdminAuthGuard>
      <div className="flex min-h-screen bg-slate-50">
        <AdminSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </AdminAuthGuard>
  )
}
