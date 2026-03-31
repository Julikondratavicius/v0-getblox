"use client"

import { useState } from 'react'
import { addToWaitlist } from '@/lib/firebase'

interface WaitlistModalProps {
  isOpen: boolean
  onClose: () => void
  spotsLeft: number
}

type ModalState = 'form' | 'loading' | 'success'

export function WaitlistModal({ isOpen, onClose, spotsLeft }: WaitlistModalProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [nameError, setNameError] = useState(false)
  const [emailError, setEmailError] = useState(false)
  const [modalState, setModalState] = useState<ModalState>('form')

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleSubmit = async () => {
    setNameError(false)
    setEmailError(false)

    if (!name.trim()) {
      setNameError(true)
      return
    }

    if (!validateEmail(email)) {
      setEmailError(true)
      return
    }

    setModalState('loading')

    try {
      const result = await addToWaitlist({ name: name.trim(), email: email.trim() })
      
      if (result.success) {
        setModalState('success')
      } else {
        setModalState('form')
        alert('Hubo un error. Por favor, intentá de nuevo.')
      }
    } catch {
      setModalState('form')
      alert('Hubo un error. Por favor, intentá de nuevo.')
    }
  }

  const handleClose = () => {
    onClose()
    // Reset state after closing animation
    setTimeout(() => {
      setName('')
      setEmail('')
      setNameError(false)
      setEmailError(false)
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

        {modalState === 'success' ? (
          <SuccessContent name={name} onClose={handleClose} />
        ) : (
          <FormContent
            name={name}
            email={email}
            setName={setName}
            setEmail={setEmail}
            nameError={nameError}
            emailError={emailError}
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
  name,
  email,
  setName,
  setEmail,
  nameError,
  emailError,
  spotsLeft,
  onSubmit,
  isLoading,
}: {
  name: string
  email: string
  setName: (v: string) => void
  setEmail: (v: string) => void
  nameError: boolean
  emailError: boolean
  spotsLeft: number
  onSubmit: () => void
  isLoading: boolean
}) {
  return (
    <>
      <div className="w-[50px] h-[50px] rounded-[14px] bg-primary/10 border border-primary/20 flex items-center justify-center text-2xl mb-4">
        🚀
      </div>
      <h3 className="font-sans font-bold text-2xl text-foreground mb-1.5 tracking-tight">
        Quiero mi lugar
      </h3>
      <p className="font-sans text-sm text-muted mb-4 leading-relaxed">
        Plan Fundador · 14 días gratis, sin tarjeta.
      </p>

      <div className="inline-flex items-center gap-1.5 font-mono text-[0.64rem] font-semibold text-destructive bg-destructive/10 border border-destructive/20 px-2.5 py-1 rounded-full mb-4">
        <span className="w-1.5 h-1.5 rounded-full bg-destructive animate-pulse-dot" />
        Quedan {spotsLeft} lugares fundadores
      </div>

      <div className="mb-3">
        <label className="font-sans text-[0.7rem] font-semibold text-muted mb-1 block">
          Tu nombre
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Rodrigo Pérez"
          className={`w-full px-3.5 py-2.5 border-[1.5px] rounded-xl bg-background text-foreground font-sans text-sm outline-none transition-all ${
            nameError 
              ? 'border-destructive animate-shake' 
              : 'border-border-dark focus:border-primary focus:shadow-[0_0_0_3px_rgba(42,107,74,0.1)]'
          }`}
        />
      </div>

      <div className="mb-4">
        <label className="font-sans text-[0.7rem] font-semibold text-muted mb-1 block">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="rodrigo@gmail.com"
          className={`w-full px-3.5 py-2.5 border-[1.5px] rounded-xl bg-background text-foreground font-sans text-sm outline-none transition-all ${
            emailError 
              ? 'border-destructive animate-shake' 
              : 'border-border-dark focus:border-primary focus:shadow-[0_0_0_3px_rgba(42,107,74,0.1)]'
          }`}
        />
      </div>

      <button
        onClick={onSubmit}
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
    </>
  )
}

function SuccessContent({ name, onClose }: { name: string; onClose: () => void }) {
  const firstName = name.split(' ')[0]
  
  return (
    <div className="flex flex-col items-center text-center gap-3">
      <div className="w-[62px] h-[62px] rounded-full bg-primary/10 border-2 border-primary/25 flex items-center justify-center text-3xl">
        🎉
      </div>
      <h3 className="font-sans font-bold text-xl text-foreground">
        ¡Bienvenido{firstName ? `, ${firstName}` : ''}!
      </h3>
      <p className="font-sans text-sm text-muted leading-relaxed max-w-[300px]">
        Tu lugar fundador está reservado. Te enviamos un email con los próximos pasos.
      </p>

      <ul className="flex flex-col gap-2 w-full text-left">
        <li className="flex items-start gap-2.5 font-sans text-[0.78rem] text-muted leading-relaxed">
          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary font-mono text-[0.6rem] font-bold flex items-center justify-center shrink-0 border border-primary/20">
            1
          </span>
          Revisá tu email (puede tardar 2 min)
        </li>
        <li className="flex items-start gap-2.5 font-sans text-[0.78rem] text-muted leading-relaxed">
          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary font-mono text-[0.6rem] font-bold flex items-center justify-center shrink-0 border border-primary/20">
            2
          </span>
          Activá tu cuenta con el link
        </li>
        <li className="flex items-start gap-2.5 font-sans text-[0.78rem] text-muted leading-relaxed">
          <span className="w-5 h-5 rounded-full bg-primary/10 text-primary font-mono text-[0.6rem] font-bold flex items-center justify-center shrink-0 border border-primary/20">
            3
          </span>
          Configurá tu perfil y empezá
        </li>
      </ul>

      <button
        onClick={onClose}
        className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-sans text-lg font-normal mt-2"
      >
        Entendido →
      </button>
    </div>
  )
}
