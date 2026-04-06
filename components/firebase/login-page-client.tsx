'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useFirebaseAuth } from '@/components/firebase/firebase-auth-provider'
import { isFirebaseClientConfigured } from '@/lib/firebase/config'
import {
  loginWithEmailPassword,
  loginWithGoogle,
  registerWithEmail,
} from '@/lib/firebase/auth-actions'
import { isPermissionDenied, PERMISSION_DENIED_MESSAGE } from '@/lib/firebase/errors'

export function LoginPageClient() {
  const router = useRouter()
  const { user, ready } = useFirebaseAuth()
  const [mode, setMode] = React.useState<'login' | 'register'>('login')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  React.useEffect(() => {
    if (ready && user) {
      router.replace('/trainer')
    }
  }, [ready, user, router])

  async function onGoogle() {
    setError(null)
    setPending(true)
    try {
      await loginWithGoogle()
    } catch (e: unknown) {
      setError(isPermissionDenied(e) ? PERMISSION_DENIED_MESSAGE : friendlyAuthMessage(e))
    } finally {
      setPending(false)
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      if (mode === 'register') {
        await registerWithEmail(email, password, name || undefined)
      } else {
        await loginWithEmailPassword(email, password)
      }
    } catch (e: unknown) {
      setError(isPermissionDenied(e) ? PERMISSION_DENIED_MESSAGE : friendlyAuthMessage(e))
    } finally {
      setPending(false)
    }
  }

  if (!isFirebaseClientConfigured()) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <p className="font-semibold">Firebase no está configurado</p>
        <p className="mt-2 text-amber-800">
          Definí las variables{' '}
          <code className="rounded bg-white px-1">NEXT_PUBLIC_FIREBASE_*</code> en{' '}
          <code className="rounded bg-white px-1">.env.local</code> y reiniciá el servidor.
        </p>
      </div>
    )
  }

  if (!ready || user) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center text-slate-600">
        Cargando…
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Entrar a Blox</h1>
        <p className="mt-2 text-sm text-slate-600">Usá Google o creá una cuenta con email.</p>
      </div>

      <button
        type="button"
        onClick={() => void onGoogle()}
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
      >
        Continuar con Google
      </button>

      <div className="relative py-2 text-center text-xs text-slate-500">
        <span className="bg-[#fafaf8] px-2 relative z-10">o con email</span>
        <div className="absolute inset-x-0 top-1/2 border-t border-slate-200" />
      </div>

      <div className="flex gap-2 text-sm">
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 font-medium ${mode === 'login' ? 'bg-[#2a6b4a] text-white' : 'bg-slate-100 text-slate-700'}`}
          onClick={() => setMode('login')}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          className={`flex-1 rounded-lg py-2 font-medium ${mode === 'register' ? 'bg-[#2a6b4a] text-white' : 'bg-slate-100 text-slate-700'}`}
          onClick={() => setMode('register')}
        >
          Registrarse
        </button>
      </div>

      <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
        {mode === 'register' ? (
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-800" htmlFor="reg-name">
              Nombre
            </label>
            <input
              id="reg-name"
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </div>
        ) : null}
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-800" htmlFor="auth-email">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-800" htmlFor="auth-pass">
            Contraseña
          </label>
          <input
            id="auth-pass"
            type="password"
            required
            minLength={6}
            className="h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-[#2a6b4a] focus:ring-2 focus:ring-[#2a6b4a]/20"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
          />
        </div>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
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

function friendlyAuthMessage(e: unknown): string {
  if (e && typeof e === 'object' && 'code' in e) {
    const code = String((e as { code?: string }).code)
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Email o contraseña incorrectos.'
    }
    if (code === 'auth/email-already-in-use') {
      return 'Ese email ya está registrado. Probá iniciar sesión.'
    }
    if (code === 'auth/weak-password') {
      return 'La contraseña debe tener al menos 6 caracteres.'
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Cerraste la ventana de Google. Probá de nuevo.'
    }
  }
  if (e instanceof Error) return e.message
  return 'No pudimos completar el acceso. Probá de nuevo.'
}
