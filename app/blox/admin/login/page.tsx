import { Suspense } from 'react'
import { BloxAdminLoginForm } from '@/components/blox-admin/blox-admin-login-form'

export const metadata = {
  title: 'Acceso — Panel Blox',
}

function Fallback() {
  return (
    <div className="blox-admin flex min-h-screen items-center justify-center px-4 py-12">
      <div className="blox-panel h-48 w-full max-w-md animate-pulse bg-[var(--surface)]" />
    </div>
  )
}

export default function BloxAdminLoginPage() {
  return (
    <div className="blox-admin flex min-h-screen items-center justify-center px-4 py-12">
      <div className="blox-panel w-full max-w-md p-8 shadow-sm">
        <Suspense fallback={<Fallback />}>
          <BloxAdminLoginForm />
        </Suspense>
      </div>
    </div>
  )
}
