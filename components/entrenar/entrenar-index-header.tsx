'use client'

import { SignOutButton } from '@/components/auth/sign-out-button'

export function EntrenarIndexHeader() {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold text-stone-900">
          Rutinas de ejemplo
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Elegí una plantilla para ver la experiencia del alumno en el celular.
        </p>
      </div>
      <SignOutButton redirectTo="/entrenar/login" className="shrink-0 pt-1" />
    </div>
  )
}
