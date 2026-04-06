'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { isFirebaseClientConfigured, signInWithGoogle } from '@/lib/firebase'

export function AdminFirebaseLogin() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready } = useFirebaseAuth()
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  React.useEffect(() => {
    if (!ready || !user) return
    const next = searchParams.get('next')
    const safeNext =
      next &&
      next.startsWith('/') &&
      !next.startsWith('//') &&
      next.startsWith('/admin') &&
      !next.startsWith('/admin/login')
        ? next
        : null
    router.replace(safeNext ?? '/admin')
    router.refresh()
  }, [ready, user, router, searchParams])

  async function onGoogle() {
    setError(null)
    setPending(true)
    try {
      await signInWithGoogle()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión con Google.')
    } finally {
      setPending(false)
    }
  }

  if (!isFirebaseClientConfigured()) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Firebase no está configurado</p>
        <p className="mt-2 text-amber-800">
          Definí las variables <code className="rounded bg-white px-1">NEXT_PUBLIC_FIREBASE_*</code> en Vercel
          o en <code className="rounded bg-white px-1">.env.local</code>.
        </p>
      </div>
    )
  }

  if (!ready) {
    return <div className="h-48 animate-pulse rounded-lg bg-slate-100" aria-hidden />
  }

  if (user) {
    return (
      <div className="flex h-32 items-center justify-center text-sm text-slate-500">Redirigiendo…</div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-[family-name:var(--font-general-sans)] text-2xl font-semibold text-slate-900">
          Panel del entrenador
        </h1>
        <p className="mt-2 text-sm text-slate-600">Ingresá con tu cuenta de Google para continuar.</p>
      </div>
      <button
        type="button"
        onClick={() => void onGoogle()}
        disabled={pending}
        className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
      >
        {pending ? 'Abriendo…' : 'Continuar con Google'}
      </button>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
