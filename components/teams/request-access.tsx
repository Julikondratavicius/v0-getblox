'use client'

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X, Check, Loader2 } from 'lucide-react'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  saveWaitlist,
  tryConsumeWaitlistRateSlot,
} from '@/lib/waitlist'

/* ── Contexto: un único modal compartido por todos los CTA "Pedir acceso" ── */

type AccessRequestContextValue = { open: () => void }
const AccessRequestContext = createContext<AccessRequestContextValue | null>(null)

export function useRequestAccess() {
  const ctx = useContext(AccessRequestContext)
  if (!ctx) throw new Error('useRequestAccess debe usarse dentro de <AccessRequestProvider>')
  return ctx
}

type ModalState = 'form' | 'loading' | 'success'

export function AccessRequestProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])

  return (
    <AccessRequestContext.Provider value={{ open }}>
      {children}
      <RequestAccessModal isOpen={isOpen} onClose={close} />
    </AccessRequestContext.Provider>
  )
}

/** Botón que abre el modal de acceso. Usa el estilo de BloxButton primary. */
function RequestAccessModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const reduce = useReducedMotion() ?? false
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [emailError, setEmailError] = useState(false)
  const [rateMsg, setRateMsg] = useState<string | null>(null)
  const [state, setState] = useState<ModalState>('form')

  const validate = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

  const reset = () => {
    setTimeout(() => {
      setEmail('')
      setHoneypot('')
      setEmailError(false)
      setRateMsg(null)
      setState('form')
    }, 250)
  }

  const handleClose = () => {
    onClose()
    reset()
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setEmailError(false)
    setRateMsg(null)

    const trimmed = email.trim()
    if (!validate(trimmed)) {
      setEmailError(true)
      return
    }

    // Bot: simular éxito sin registrar.
    if (isLandingHoneypotFilled(honeypot)) {
      setState('loading')
      await new Promise((r) => setTimeout(r, 400))
      setState('success')
      return
    }

    if (!tryConsumeWaitlistRateSlot()) {
      setRateMsg('Demasiados intentos, esperá un momento.')
      return
    }

    setState('loading')
    try {
      await saveWaitlist(trimmed)
      setState('success')
    } catch (err) {
      setState('form')
      setRateMsg(err instanceof Error ? err.message : 'No pudimos registrarte. Probá de nuevo.')
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/55 p-5 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.2 }}
          onClick={(e) => e.target === e.currentTarget && handleClose()}
          role="dialog"
          aria-modal="true"
          aria-label="Pedir acceso a Blox"
        >
          <motion.div
            className="relative w-full max-w-[440px] rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface-solid)] p-8 shadow-[0_40px_100px_rgba(0,0,0,0.5)]"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.24, ease: 'easeOut' }}
          >
            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar"
              className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-[var(--blox-hover)] hover:text-white"
            >
              <X className="size-4" />
            </button>

            {state === 'success' ? (
              <div className="pt-2 text-center">
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[rgba(147,193,156,0.14)] text-[var(--blox-mint)]">
                  <Check className="size-6" strokeWidth={2.4} />
                </div>
                <h3 className="text-[19px] font-semibold text-white">¡Listo! Te vamos a escribir.</h3>
                <p className="mt-2 text-[14px] leading-[1.55] text-white/60">
                  Estamos sumando clubes y equipos de a poco. Te contactamos para coordinar el acceso.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-6 w-full rounded-full bg-[var(--blox-mint)] py-3 text-[15px] font-semibold text-[var(--blox-deep)] transition-colors hover:bg-[var(--blox-soft-mint)]"
                >
                  Cerrar
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <h3 className="text-[22px] font-semibold tracking-[-0.01em] text-white">
                  Pedí acceso a Blox
                </h3>
                <p className="mt-2 text-[14px] leading-[1.55] text-white/60">
                  Dejanos tu email y te contactamos para sumar a tu club o equipo.
                </p>

                <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />

                <label className="mt-6 block text-[12px] font-semibold text-white/55" htmlFor="teams-access-email">
                  Email
                </label>
                <input
                  id="teams-access-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@club.com"
                  className={`mt-1.5 w-full rounded-xl border bg-[rgba(255,255,255,0.03)] px-3.5 py-3 text-[14px] text-white outline-none transition-all placeholder:text-white/30 ${
                    emailError
                      ? 'animate-shake border-[#F28B82]'
                      : 'border-[var(--blox-border)] focus:border-[var(--blox-mint)] focus:shadow-[0_0_0_3px_rgba(147,193,156,0.14)]'
                  }`}
                />
                {rateMsg ? (
                  <p className="mt-1.5 text-[13px] text-[#F6ADA6]" role="alert">
                    {rateMsg}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={state === 'loading'}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] py-3.5 text-[15px] font-semibold text-[var(--blox-deep)] transition-colors hover:bg-[var(--blox-soft-mint)] disabled:cursor-not-allowed disabled:opacity-65"
                >
                  {state === 'loading' ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Enviando…
                    </>
                  ) : (
                    'Pedir acceso'
                  )}
                </button>
                <p className="mt-3 text-center text-[12px] text-white/40">
                  Sin spam. Solo te escribimos por el acceso.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
