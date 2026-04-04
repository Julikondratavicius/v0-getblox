'use client'

import { useState } from 'react'
import { saveWaitlist } from '@/lib/waitlist'

export function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  )
  const [errorMsg, setErrorMsg] = useState('')

  const isValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!isValid(email.trim())) {
      setStatus('error')
      setErrorMsg('Ingresá un email válido para continuar.')
      return
    }
    setStatus('loading')
    try {
      const trimmed = email.trim()
      const result = await saveWaitlist(trimmed)
      console.log('[waitlist]', result)
      setStatus('success')
      setEmail('')
    } catch (err: unknown) {
      console.error('[waitlist]', err)
      setStatus('error')
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al registrarse. Intentá de nuevo.'
      )
    }
  }

  if (status === 'success') {
    return (
      <div className="flex items-center gap-3 h-12 rounded-xl border border-border bg-[var(--color-avatar-bg)] px-6 w-full max-w-[560px]">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path
            d="M3 8L6.5 11.5L13 5"
            stroke="var(--color-primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <p className="font-[family-name:var(--font-outfit)] text-base text-[var(--color-primary)]">
          ¡Listo! Te avisamos cuando abramos.
        </p>
      </div>
    )
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col items-center gap-1.5 w-full"
    >
      <div className="flex flex-col sm:flex-row items-start gap-4 justify-center w-full">
        <div className="flex flex-col gap-1.5 w-full sm:w-auto">
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setStatus('idle')
              setErrorMsg('')
            }}
            placeholder="Tu email para reservar el lugar"
            className={[
              'h-12 w-full sm:w-[375px] rounded-xl px-4 py-2',
              'font-[family-name:var(--font-outfit)] text-base text-foreground placeholder:text-muted-foreground',
              'bg-background focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all',
              status === 'error'
                ? 'border border-red-400'
                : 'border border-border',
            ].join(' ')}
          />
          {status === 'error' && (
            <p className="font-[family-name:var(--font-outfit)] text-sm text-red-500">
              {errorMsg}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-[family-name:var(--font-general-sans)] font-medium text-lg text-white whitespace-nowrap transition-colors hover:bg-[#235a3e] disabled:opacity-70 w-full sm:w-auto justify-center"
        >
          {status === 'loading' ? 'Enviando...' : 'Unirme a la waitlist'}
          {status !== 'loading' && (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
              <path
                d="M3 8H13M13 8L9 4M13 8L9 12"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </form>
  )
}
