import { Suspense } from 'react'
import { BloxLoginForm } from '@/components/auth/blox-login-form'

export const metadata = {
  title: 'Tu rutina — Acceso',
}

function LoginFormFallback() {
  return (
    <div className="h-48 animate-pulse rounded-lg bg-amber-100/40" aria-hidden />
  )
}

export default function EntrenarLoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-amber-100/90 bg-white/95 p-8 shadow-sm backdrop-blur-sm">
        <Suspense fallback={<LoginFormFallback />}>
          <BloxLoginForm
            area="entrenar"
            title="Tu entrenamiento"
            description="Ingresá la contraseña que te compartió tu entrenador para ver tu rutina."
          />
        </Suspense>
      </div>
    </div>
  )
}
