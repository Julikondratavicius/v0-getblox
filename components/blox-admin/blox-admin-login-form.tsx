'use client'

import * as React from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { BloxAdminGoogleButton } from '@/components/blox-admin/blox-admin-google-button'

export function BloxAdminLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [pending, setPending] = React.useState(false)

  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? ''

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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      const res = await fetch('/api/blox-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          area: 'admin',
          email: email.trim(),
          password,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'No se pudo iniciar sesión')
        return
      }
      await afterAuth()
    } finally {
      setPending(false)
    }
  }

  const onGoogleCredential = React.useCallback(
    async (credential: string) => {
      setError(null)
      setPending(true)
      try {
        const res = await fetch('/api/blox-auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credential }),
        })
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'No se pudo iniciar sesión con Google')
          return
        }
        await afterAuth()
      } finally {
        setPending(false)
      }
    },
    [afterAuth],
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-[var(--text-title)]">Panel Blox</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          Accedé con tu cuenta de Google o con email y contraseña.
        </p>
      </header>

      {clientId ? (
        <div className="space-y-3">
          <BloxAdminGoogleButton onCredential={onGoogleCredential} disabled={pending} />
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center" aria-hidden>
              <span className="w-full border-t border-[var(--border)]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-[var(--surface)] px-2 text-xs font-medium text-[var(--text-off)]">
                o con email
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--primary-light)] px-3 py-2 text-xs text-[var(--text-body)]">
          Para habilitar “Continuar con Google”, definí{' '}
          <code className="rounded bg-[var(--surface)] px-1">NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> en{' '}
          <code className="rounded bg-[var(--surface)] px-1">.env.local</code>.
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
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
