import { Suspense } from 'react'
import { BloxLoginForm } from '@/components/auth/blox-login-form'

export const metadata = {
  title: 'Acceso entrenador — Blox',
}

function LoginFormFallback() {
  return (
    <div className="h-48 animate-pulse rounded-lg bg-slate-100" aria-hidden />
  )
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Suspense fallback={<LoginFormFallback />}>
          <BloxLoginForm
            area="admin"
            title="Panel del entrenador"
            description="Ingresá la contraseña de acceso al panel Blox."
          />
        </Suspense>
      </div>
    </div>
  )
}
