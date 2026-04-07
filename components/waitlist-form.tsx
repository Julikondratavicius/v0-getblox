'use client'

import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  saveWaitlist,
  tryConsumeWaitlistRateSlot,
} from '@/lib/waitlist'

type WaitlistFormProps = {
  variant?: 'hero' | 'cta'
}

export function WaitlistForm({ variant = 'hero' }: WaitlistFormProps) {
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  )
  const [errorMsg, setErrorMsg] = useState('')
  const reduce = useReducedMotion() ?? false

  const isValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!isValid(email.trim())) {
      setStatus('error')
      setErrorMsg('Ingresá un email válido para continuar.')
      return
    }

    if (isLandingHoneypotFilled(honeypot)) {
      setStatus('loading')
      await new Promise((r) => setTimeout(r, 400))
      setStatus('success')
      setEmail('')
      setHoneypot('')
      return
    }

    if (!tryConsumeWaitlistRateSlot()) {
      setStatus('error')
      setErrorMsg('Demasiados intentos, esperá un momento')
      return
    }

    setStatus('loading')
    const trimmed = email.trim()
    try {
      await saveWaitlist(trimmed)
      setStatus('success')
      setEmail('')
      setHoneypot('')
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrarse')
    }
  }

  const hoverPrimary =
    variant === 'cta'
      ? { scale: 1.04, boxShadow: '0 10px 32px rgba(42,107,74,0.3)' }
      : { scale: 1.03, boxShadow: '0 8px 24px rgba(42,107,74,0.25)' }

  const successBlock = (
    <motion.div
      key="success"
      role="status"
      initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.95 }}
      transition={
        reduce
          ? { duration: 0 }
          : { duration: 0.3, delay: 0.1, ease: 'easeOut' }
      }
      className="flex items-center gap-3 h-12 rounded-xl border border-border bg-[var(--color-avatar-bg)] px-6 w-full max-w-[560px]"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path
          d="M3 8L6.5 11.5L13 5"
          stroke="var(--color-primary)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="text-base text-[var(--color-primary)]">
        ¡Listo! Te avisamos cuando abramos.
      </p>
    </motion.div>
  )

  const formBlock = (
    <motion.form
      key="form"
      onSubmit={(e) => void handleSubmit(e)}
      className="relative flex w-full flex-col items-center gap-1.5"
      initial={reduce ? false : { opacity: 1, scale: 1 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.95 }}
      transition={reduce ? { duration: 0 } : { duration: 0.25, ease: 'easeOut' }}
    >
      <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />
      <div className="flex w-full flex-col items-start justify-center gap-4 sm:flex-row">
        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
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
              'waitlist-email-input h-12 w-full sm:w-[375px] rounded-xl px-4 py-2',
              'text-base text-foreground placeholder:text-muted-foreground',
              'bg-background',
              status === 'error'
                ? 'border border-red-400'
                : 'border border-border',
            ].join(' ')}
          />
          {status === 'error' && (
            <p className="text-sm text-red-500">
              {errorMsg}
            </p>
          )}
        </div>
        <motion.button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3 font-medium text-lg text-white whitespace-nowrap transition-colors hover:bg-[#235a3e] disabled:opacity-70 w-full sm:w-auto justify-center"
          whileHover={reduce || status === 'loading' ? undefined : hoverPrimary}
          whileTap={reduce || status === 'loading' ? undefined : { scale: variant === 'cta' ? 0.97 : 0.96 }}
          transition={{ duration: 0.15, ease: 'easeInOut' }}
        >
          {status === 'loading' ? (
            <>
              <span
                className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin preserve-loading-spin"
                aria-hidden
              />
              Enviando...
            </>
          ) : (
            <>
              Unirme a la waitlist
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path
                  d="M3 8H13M13 8L9 4M13 8L9 12"
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          )}
        </motion.button>
      </div>
    </motion.form>
  )

  return (
    <div className="flex flex-col items-center w-full">
      <AnimatePresence mode="wait">
        {status === 'success' ? successBlock : formBlock}
      </AnimatePresence>
    </div>
  )
}
