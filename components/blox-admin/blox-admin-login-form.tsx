'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import {
  isFirebaseClientConfigured,
  loginWithEmailPassword,
  signInWithGoogle,
} from '@/lib/firebase'

export function BloxAdminLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready } = useFirebaseAuth()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  const afterAuth = React.useCallback(async () => {
    const next = searchParams.get('next')
    const safeNext =
      next &&
      next.startsWith('/') &&
      !next.startsWith('//') &&
      next.startsWith('/blox/admin') &&
      !next.startsWith('/blox/admin/login')
        ? next
        : null
    router.push(safeNext ?? '/blox/admin')
    router.refresh()
  }, [router, searchParams])

  React.useEffect(() => {
    if (!ready || !user) return
    void afterAuth()
  }, [ready, user, afterAuth])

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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      await loginWithEmailPassword(email, password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Credenciales incorrectas o cuenta inexistente.')
    } finally {
      setPending(false)
    }
  }

  if (!isFirebaseClientConfigured()) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--primary-light)] px-3 py-2 text-xs text-[var(--text-body)]">
        Definí las variables{' '}
        <code className="rounded bg-[var(--surface)] px-1">NEXT_PUBLIC_FIREBASE_*</code> (consola Firebase →
        configuración del proyecto). La autenticación Google usa el mismo proyecto; habilitá el proveedor Google en
        Firebase Authentication.
      </p>
    )
  }

  if (!ready) {
    return <div className="h-40 animate-pulse rounded-lg bg-[var(--bg)]" aria-hidden />
  }

  if (user) {
    return (
      <div className="py-8 text-center text-sm text-[var(--text-muted)]">Redirigiendo al panel…</div>
    )
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-[var(--text-title)]">Panel Blox</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          Entrá con Google o con email y contraseña (cuenta creada en Firebase Authentication).
        </p>
      </header>

      <button
        type="button"
        onClick={() => void onGoogle()}
        disabled={pending}
        className="blox-btn-primary w-full"
      >
        {pending ? 'Abriendo…' : 'Continuar con Google'}
      </button>

      <div className="relative py-2">
        <div className="absolute inset-0 flex items-center" aria-hidden>
          <span className="w-full border-t border-[var(--border)]" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-[var(--surface)] px-2 text-xs font-medium text-[var(--text-off)]">o con email</span>
        </div>
      </div>

      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="blox-admin-email" className="text-sm font-semibold text-[var(--text-title)]">
            Email
          </label>
          <input
            id="blox-admin-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="blox-input"
            placeholder="vos@estudio.com"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="blox-admin-password" className="text-sm font-semibold text-[var(--text-title)]">
            Contraseña
          </label>
          <input
            id="blox-admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="blox-input"
          />
        </div>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="blox-btn-primary w-full" disabled={pending}>
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
