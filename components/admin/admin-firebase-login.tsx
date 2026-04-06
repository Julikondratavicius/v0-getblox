'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { AuthWellnessAlert } from '@/components/firebase/auth-wellness-alert'
import { isFirebaseClientConfigured, loginTrainer, registerTrainer } from '@/lib/firebase'

export function AdminFirebaseLogin() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, ready } = useFirebaseAuth()
  const [mode, setMode] = React.useState<'login' | 'register'>('login')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [name, setName] = React.useState('')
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
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">Firebase no está configurado</p>
        <p className="mt-2 text-amber-800">
          Definí las variables <code className="rounded bg-white px-1">NEXT_PUBLIC_FIREBASE_*</code> en Vercel o en{' '}
          <code className="rounded bg-white px-1">.env.local</code>. Activá email/contraseña en Authentication.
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
        <p className="mt-2 text-sm text-slate-600">Iniciá sesión o create una cuenta con email y contraseña.</p>
      </div>

      {error ? <AuthWellnessAlert message={error} /> : null}

      <div className="flex gap-2 text-sm">
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 font-medium ${mode === 'login' ? 'bg-[#2a6b4a] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
          onClick={() => {
            setMode('login')
            setError(null)
          }}
        >
          Entrar
        </button>
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 font-medium ${mode === 'register' ? 'bg-[#2a6b4a] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}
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
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-800" htmlFor="admin-reg-name">
              Nombre completo
            </label>
            <input
              id="admin-reg-name"
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required={mode === 'register'}
            />
          </div>
        ) : null}
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-800" htmlFor="admin-email">
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            required
            className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-800" htmlFor="admin-pass">
            Contraseña
          </label>
          <input
            id="admin-pass"
            type="password"
            required
            minLength={6}
            className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="flex h-11 w-full items-center justify-center rounded-xl bg-[#2a6b4a] text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
        >
          {pending ? 'Procesando…' : mode === 'register' ? 'Crear cuenta' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
