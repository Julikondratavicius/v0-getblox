"use client"

import { useState } from 'react'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  saveWaitlist,
  tryConsumeWaitlistRateSlot,
} from '@/lib/waitlist'

interface WaitlistModalProps {
  isOpen: boolean
  onClose: () => void
  spotsLeft: number
}

type ModalState = 'form' | 'loading' | 'success'

export function WaitlistModal({ isOpen, onClose, spotsLeft }: WaitlistModalProps) {
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [emailError, setEmailError] = useState(false)
  const [rateMsg, setRateMsg] = useState<string | null>(null)
  const [modalState, setModalState] = useState<ModalState>('form')

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setEmailError(false)
    setRateMsg(null)

    if (!validateEmail(email.trim())) {
      setEmailError(true)
      return
    }

    const trimmed = email.trim()

    if (isLandingHoneypotFilled(honeypot)) {
      setModalState('loading')
      await new Promise((r) => setTimeout(r, 400))
      setModalState('success')
      setEmail('')
      setHoneypot('')
      return
    }

    if (!tryConsumeWaitlistRateSlot()) {
      setRateMsg('Demasiados intentos, esperá un momento')
      return
    }

    setModalState('loading')
    try {
      await saveWaitlist(trimmed)
      setModalState('success')
      setEmail('')
      setHoneypot('')
    } catch (err) {
      setModalState('form')
      setRateMsg(err instanceof Error ? err.message : 'Error al registrarse')
    }
  }

  const handleClose = () => {
    onClose()
    setTimeout(() => {
      setEmail('')
      setHoneypot('')
      setEmailError(false)
      setRateMsg(null)
      setModalState('form')
    }, 300)
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/30 p-5 backdrop-blur-md transition-opacity duration-300"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="relative w-full max-w-[430px] animate-fade-up rounded-[20px] bg-card p-10 shadow-[0_32px_80px_rgba(0,0,0,0.12)]">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-3.5 top-3.5 flex h-[30px] w-[30px] items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary"
          aria-label="Cerrar"
        >
          ✕
        </button>

        {modalState === 'success' ? (
          <div className="pt-2 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M6 12L10.5 16.5L18 9"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="text-base font-medium text-foreground">
              ¡Listo! Te avisamos cuando abramos.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 w-full rounded-xl bg-primary py-3.5 font-sans text-lg font-normal text-primary-foreground shadow-[0_4px_16px_rgba(42,107,74,0.2)] transition-all hover:bg-blox-primary-dark"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <FormContent
            email={email}
            setEmail={setEmail}
            honeypot={honeypot}
            setHoneypot={setHoneypot}
            emailError={emailError}
            rateMsg={rateMsg}
            spotsLeft={spotsLeft}
            onSubmit={handleSubmit}
            isLoading={modalState === 'loading'}
          />
        )}
      </div>
    </div>
  )
}

function FormContent({
  email,
  setEmail,
  honeypot,
  setHoneypot,
  emailError,
  rateMsg,
  spotsLeft,
  onSubmit,
  isLoading,
}: {
  email: string
  setEmail: (v: string) => void
  honeypot: string
  setHoneypot: (v: string) => void
  emailError: boolean
  rateMsg: string | null
  spotsLeft: number
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  isLoading: boolean
}) {
  return (
    <form onSubmit={onSubmit} className="contents">
      <div className="mb-4 flex h-[50px] w-[50px] items-center justify-center rounded-[14px] border border-primary/20 bg-primary/10 text-2xl">
        🚀
      </div>
      <h3 className="mb-1.5 text-2xl font-bold tracking-tight text-foreground">
        Quiero mi lugar
      </h3>
      <p className="mb-4 font-sans text-sm leading-relaxed text-muted-foreground">
        Plan Fundador · 14 días gratis, sin tarjeta.
      </p>

      <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-destructive/20 bg-destructive/10 px-2.5 py-1 font-mono text-[0.64rem] font-semibold text-destructive">
        <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-destructive" />
        Quedan {spotsLeft} lugares fundadores
      </div>

      <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />
      <div className="mb-4">
        <label className="mb-1 block font-sans text-[0.7rem] font-semibold text-muted-foreground">
          Email
        </label>
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="rodrigo@gmail.com"
          className={`w-full rounded-xl border-[1.5px] bg-background px-3.5 py-2.5 font-sans text-sm text-foreground outline-none transition-all ${
            emailError
              ? 'animate-shake border-destructive'
              : 'border-border-dark focus:border-primary focus:shadow-[0_0_0_3px_rgba(42,107,74,0.1)]'
          }`}
        />
        {rateMsg ? (
          <p className="mt-1.5 font-sans text-sm text-red-600" role="alert">
            {rateMsg}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-sans text-lg font-normal text-primary-foreground shadow-[0_4px_16px_rgba(42,107,74,0.2)] transition-all hover:bg-blox-primary-dark disabled:cursor-not-allowed disabled:opacity-65"
      >
        {isLoading ? (
          <>
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            Procesando…
          </>
        ) : (
          'Quiero ser Miembro Fundador'
        )}
      </button>

      {isLoading && (
        <div className="mt-3 h-0.5 overflow-hidden rounded-full bg-border">
          <div className="animate-bar-in h-full rounded-full bg-primary" />
        </div>
      )}

      <p className="mt-3 text-center font-sans text-[0.66rem] text-muted-foreground">
        Sin spam. Cancelás cuando quieras.
      </p>
    </form>
  )
}
