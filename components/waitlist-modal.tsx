"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  sendWaitlistToMakeWebhook,
  tryConsumeWaitlistRateSlot,
} from '@/lib/landing-waitlist-submit'

interface WaitlistModalProps {
  isOpen: boolean
  onClose: () => void
  spotsLeft: number
}

type ModalState = 'form' | 'loading'

function displayNameFromEmail(email: string) {
  const local = email.split('@')[0]?.trim() || ''
  return local || 'Usuario'
}

export function WaitlistModal({ isOpen, onClose, spotsLeft }: WaitlistModalProps) {
  const router = useRouter()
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
      localStorage.setItem('blox_email', trimmed)
      localStorage.setItem('blox_name', displayNameFromEmail(trimmed))
      onClose()
      router.push('/gracias')
      return
    }

    if (!tryConsumeWaitlistRateSlot()) {
      setRateMsg('Demasiados intentos, esperá un momento')
      return
    }

    setModalState('loading')

    await sendWaitlistToMakeWebhook(trimmed)
    localStorage.setItem('blox_email', trimmed)
    localStorage.setItem('blox_name', displayNameFromEmail(trimmed))
    onClose()
    router.push('/gracias')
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
      className="fixed inset-0 z-[1000] bg-black/30 backdrop-blur-md flex items-center justify-center p-5 transition-opacity duration-300"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="bg-card rounded-[20px] p-10 max-w-[430px] w-full shadow-[0_32px_80px_rgba(0,0,0,0.12)] relative animate-fade-up">
        <button 
          onClick={handleClose}
          className="absolute top-3.5 right-3.5 w-[30px] h-[30px] rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary transition-colors"
          aria-label="Cerrar"
        >
          ✕
        </button>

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
      <div className="w-[50px] h-[50px] rounded-[14px] bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl mb-4">
        🚀
      </div>
      <h3 className="font-bold text-2xl text-foreground mb-1.5 tracking-tight">
        Quiero mi lugar
      </h3>
      <p className="font-sans text-sm text-muted-foreground mb-4 leading-relaxed">
        Plan Fundador · 14 días gratis, sin tarjeta.
      </p>

      <div className="inline-flex items-center gap-1.5 font-mono text-[0.64rem] font-semibold text-destructive bg-destructive/10 border border-destructive/20 px-2.5 py-1 rounded-full mb-4">
        <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse-dot" />
        Quedan {spotsLeft} lugares fundadores
      </div>

      <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />
      <div className="mb-4">
        <label className="font-sans text-[0.7rem] font-semibold text-muted-foreground mb-1 block">
          Email
        </label>
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="rodrigo@gmail.com"
          className={`w-full px-3.5 py-2.5 border-[1.5px] rounded-xl bg-background text-foreground font-sans text-sm outline-none transition-all ${
            emailError 
              ? 'border-destructive animate-shake' 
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
        className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-sans text-lg font-normal flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(42,107,74,0.2)] hover:bg-blox-primary-dark transition-all disabled:opacity-65 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Procesando…
          </>
        ) : (
          'Quiero ser Miembro Fundador'
        )}
      </button>

      {isLoading && (
        <div className="h-0.5 bg-border rounded-full overflow-hidden mt-3">
          <div className="h-full bg-primary rounded-full animate-bar-in" />
        </div>
      )}

      <p className="font-sans text-[0.66rem] text-muted-foreground text-center mt-3">
        Sin spam. Cancelás cuando quieras.
      </p>
    </form>
  )
}
