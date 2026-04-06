'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { AuthWellnessAlert } from '@/components/firebase/auth-wellness-alert'
import {
  isFirebaseClientConfigured,
  loginTrainer,
  registerTrainer,
} from '@/lib/firebase'

export function BloxAdminLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready } = useFirebaseAuth()
  const [mode, setMode] = React.useState<'login' | 'register'>('login')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [name, setName] = React.useState('')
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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (mode === 'register' && !name.trim()) {
      setError('Necesitamos tu nombre para crear tu perfil.')
      return
    }
    setPending(true)
    try {
      if (mode === 'register') {
        await registerTrainer(email, password, name)
      } else {
        await loginTrainer(email, password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos continuar. Probá de nuevo.')
    } finally {
      setPending(false)
    }
  }

  if (!isFirebaseClientConfigured()) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--primary-light)] px-3 py-2 text-xs text-[var(--text-body)]">
        Definí las variables <code className="rounded bg-[var(--surface)] px-1">NEXT_PUBLIC_FIREBASE_*</code> en
        Vercel. En Firebase Authentication habilitá el método email/contraseña.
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
          Entrá o registrate con email y contraseña (Firebase Authentication).
        </p>
      </header>

      {error ? <AuthWellnessAlert message={error} /> : null}

      <div className="flex gap-2 text-sm font-semibold">
        <button
          type="button"
          className={`flex-1 rounded-[10px] py-2.5 ${mode === 'login' ? 'bg-[var(--primary)] text-white' : 'blox-btn-ghost !h-auto py-2.5'}`}
          onClick={() => {
            setMode('login')
            setError(null)
          }}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          className={`flex-1 rounded-[10px] py-2.5 ${mode === 'register' ? 'bg-[var(--primary)] text-white' : 'blox-btn-ghost !h-auto py-2.5'}`}
          onClick={() => {
            setMode('register')
            setError(null)
          }}
        >
          Registrarse
        </button>
      </div>

      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
        {mode === 'register' ? (
          <div className="space-y-1.5">
            <label htmlFor="blox-reg-name" className="text-sm font-semibold text-[var(--text-title)]">
              Nombre completo
            </label>
            <input
              id="blox-reg-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required={mode === 'register'}
              className="blox-input"
              placeholder="Tu nombre"
            />
          </div>
        ) : null}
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
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="blox-input"
          />
        </div>
        <button type="submit" className="blox-btn-primary w-full" disabled={pending}>
          {pending ? 'Procesando…' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
