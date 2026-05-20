'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  isLandingHoneypotFilled,
  saveWaitlist,
  tryConsumeWaitlistRateSlot,
} from '@/lib/waitlist'
import { analytics } from '@/lib/analytics'

type WaitlistFormProps = {
  variant?: 'hero' | 'cta'
  emailPlaceholder?: string
  submitLabel?: string
}

const DEFAULT_EMAIL_PLACEHOLDER = 'Escribí tu email para aplicar como fundador'
const DEFAULT_SUBMIT_LABEL = 'Reclamar mi lugar como Fundador'

const APP_URL = 'https://www.getblox.io'

function buildShareText(position: number | null): string {
  const pos = position ? ` Soy el #${position} en la lista.` : ''
  return `Me acabo de anotar en la waitlist de Blox — el software de gestión para entrenadores personales de LATAM.${pos} Sumate antes de que abran el registro: ${APP_URL}`
}

export function WaitlistForm({
  variant = 'hero',
  emailPlaceholder = DEFAULT_EMAIL_PLACEHOLDER,
  submitLabel = DEFAULT_SUBMIT_LABEL,
}: WaitlistFormProps) {
  const [email, setEmail] = useState('')
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [position, setPosition] = useState<number | null>(null)
  const [refCode, setRefCode] = useState<string | null>(null)
  // Marca de tiempo en que se montó el formulario — bots suelen enviar en < 1.5s
  const [mountedAt] = useState(() => Date.now())
  const reduce = useReducedMotion() ?? false

  // Capturar ?ref=CODE de la URL al montar (para tracking de referidos)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ref = params.get('ref')
    if (ref) setRefCode(ref.trim().toUpperCase())
  }, [])

  const isValid = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!isValid(email.trim())) {
      setStatus('error')
      setErrorMsg('Ingresá un email válido para continuar.')
      return
    }

    // Timing check: submit en < 1500ms desde montaje → bot
    const elapsed = Date.now() - mountedAt
    if (isLandingHoneypotFilled(honeypot) || elapsed < 1500) {
      setStatus('loading')
      await new Promise((r) => setTimeout(r, 600))
      setStatus('success')
      setPosition(127)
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
      const result = await saveWaitlist(trimmed, refCode)
      setPosition(result.position)
      setStatus('success')
      setEmail('')
      setHoneypot('')
      analytics.formSubmit(variant)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrarse')
    }
  }

  const hoverPrimary =
    variant === 'cta'
      ? { scale: 1.04, boxShadow: '0 10px 32px rgba(42,107,74,0.3)' }
      : { scale: 1.03, boxShadow: '0 8px 24px rgba(42,107,74,0.25)' }

  // ── Vista de éxito viral ──────────────────────────────────────────────────
  const shareText = buildShareText(position)
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`

  const successBlock = (
    <motion.div
      key="success"
      role="status"
      initial={reduce ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
      transition={reduce ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
      className="flex w-full max-w-[560px] flex-col gap-5 rounded-2xl border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] p-6"
    >
      {/* Posición en la fila */}
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
          ¡Ya sos parte de Blox!
        </span>
        {position !== null && (
          <p className="text-[42px] font-bold leading-none text-foreground">
            #{position}
          </p>
        )}
        <p className="text-[15px] text-muted-foreground">
          {position !== null
            ? 'Tu posición en la lista de espera'
            : 'Te avisamos cuando abramos el registro'}
        </p>
      </div>

      {/* Separador */}
      <div className="h-px w-full bg-[var(--color-primary)]/10" />

      {/* Call to share */}
      <div className="flex flex-col gap-3 text-center">
        <p className="text-[14px] font-medium text-foreground">
          Invitá a otros entrenadores y subí en la lista
        </p>
        <p className="text-[13px] text-muted-foreground">
          Cada colega que se suma te hace ganar posiciones antes del lanzamiento
        </p>

        <div className="flex gap-3">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => analytics.whatsappClick('share_waitlist')}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25d366] py-2.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
          >
            {/* WhatsApp icon */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            WhatsApp
          </a>
          <a
            href={twitterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#000] py-2.5 text-[14px] font-semibold text-white transition-opacity hover:opacity-80"
          >
            {/* X / Twitter icon */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            X (Twitter)
          </a>
        </div>
      </div>
    </motion.div>
  )

  // ── Formulario ────────────────────────────────────────────────────────────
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
            placeholder={emailPlaceholder}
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
            <p className="text-sm text-red-500">{errorMsg}</p>
          )}
        </div>
        <motion.button
          type="submit"
          disabled={status === 'loading'}
          className="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 font-medium text-base text-white transition-colors hover:bg-[#235a3e] disabled:opacity-70 w-full sm:w-auto sm:whitespace-nowrap justify-center text-center"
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
              {submitLabel}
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
