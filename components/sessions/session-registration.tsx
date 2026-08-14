'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Copy, Loader2, Smartphone } from 'lucide-react'
import { SessionSection } from './ui/session-section'
import { SessionMedia } from './ui/session-media'
import {
  buildEventDeepLink,
  createLocalAdapter,
  type SessionRegistrationStatus,
} from '@/lib/sessions/registration'
import type { BloxSession } from '@/lib/sessions/types'

type Phase = 'idle' | 'form' | 'loading' | 'confirmed'

/**
 * Inscripción.
 *
 * Dos caminos, un solo CTA visible:
 *  · Con evento cargado en Blox → deep link a la convocatoria real (/e/{id}),
 *    donde el jugador responde disponible / con restricción / no disponible.
 *  · Sin evento todavía → reserva de lugar en tres campos.
 *
 * El estado vive en un adapter (`lib/sessions/registration.ts`), no acá: para
 * enchufar el backend real se cambia el adapter y esta UI no se toca.
 */
export function SessionRegistration({ session }: { session: BloxSession }) {
  const { registration } = session
  const adapter = useMemo(() => createLocalAdapter(), [])
  const deepLink = buildEventDeepLink(session)

  const [status, setStatus] = useState<SessionRegistrationStatus>('logged_out')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [values, setValues] = useState({ firstName: '', lastName: '', contact: '' })

  const firstFieldRef = useRef<HTMLInputElement>(null)
  const fieldId = useId()

  // El adapter local recuerda la reserva entre visitas.
  useEffect(() => {
    const known = adapter.getStatus(session.eventId)
    if (known === 'confirmed') {
      setStatus('confirmed')
      setPhase('confirmed')
    }
  }, [adapter, session.eventId])

  // El CTA se desmonta al abrir el formulario: sin esto el foco se cae al body.
  // Lo mandamos al primer campo — de paso, el teclado del teléfono sube solo.
  useEffect(() => {
    if (phase === 'form' && !error) firstFieldRef.current?.focus()
    // Solo al abrir: si el usuario ya está tipeando, no le robamos el foco.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase === 'form'])

  function openForm() {
    setPhase('form')
    setError(null)
  }

  async function handleRegistration(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setPhase('loading')

    const result = await adapter.reserve(session.eventId, values)

    if (!result.ok) {
      setError(result.message)
      setPhase('form')
      return
    }

    setStatus('confirmed')
    setPhase('confirmed')
  }

  return (
    <SessionSection id="inscripcion" tone="deep">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:gap-20">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[var(--session-mint)]">
            {registration.eyebrow}
          </p>
          <h2 className="mt-6 text-[clamp(32px,5.4vw,58px)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--session-paper)]">
            {registration.headline}
          </h2>
          <p className="mt-6 max-w-[48ch] text-[16px] leading-[1.62] text-white/65 sm:text-[17.5px]">
            {registration.body}
          </p>

          <div className="mt-10">
            {phase === 'confirmed' ? (
              <Confirmed session={session} deepLink={deepLink} status={status} />
            ) : phase === 'form' || phase === 'loading' ? (
              <form onSubmit={handleRegistration} className="max-w-[460px]" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id={`${fieldId}-first`}
                    label="Nombre"
                    autoComplete="given-name"
                    value={values.firstName}
                    onChange={(v) => setValues((s) => ({ ...s, firstName: v }))}
                    inputRef={firstFieldRef}
                  />
                  <Field
                    id={`${fieldId}-last`}
                    label="Apellido"
                    autoComplete="family-name"
                    value={values.lastName}
                    onChange={(v) => setValues((s) => ({ ...s, lastName: v }))}
                  />
                </div>
                <div className="mt-4">
                  <Field
                    id={`${fieldId}-contact`}
                    label="WhatsApp o email"
                    autoComplete="tel"
                    inputMode="text"
                    value={values.contact}
                    onChange={(v) => setValues((s) => ({ ...s, contact: v }))}
                  />
                </div>

                {error && (
                  <p role="alert" className="mt-4 text-[14px] font-medium text-[#F7C6C0]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={phase === 'loading'}
                  className="session-cta mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--session-mint)] px-8 text-[15.5px] font-semibold text-[var(--session-ink)] transition-colors duration-200 hover:bg-[var(--session-soft)] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-deep)] sm:w-auto"
                >
                  {phase === 'loading' ? (
                    <>
                      <Loader2 className="size-4 animate-spin preserve-loading-spin" aria-hidden />
                      Reservando…
                    </>
                  ) : (
                    <>
                      Reservar mi lugar
                      <ArrowRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
                    </>
                  )}
                </button>

                <p className="mt-4 text-[13.5px] text-white/55">{registration.microcopy}</p>
              </form>
            ) : (
              <div className="flex flex-col items-start gap-4">
                {deepLink ? (
                  <a
                    href={deepLink}
                    className="session-cta inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[var(--session-mint)] px-8 text-[15.5px] font-semibold text-[var(--session-ink)] transition-colors duration-200 hover:bg-[var(--session-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-deep)]"
                  >
                    {registration.cta}
                    <ArrowRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={openForm}
                    className="session-cta inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[var(--session-mint)] px-8 text-[15.5px] font-semibold text-[var(--session-ink)] transition-colors duration-200 hover:bg-[var(--session-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-deep)]"
                  >
                    {registration.cta}
                    <ArrowRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
                  </button>
                )}

                <p className="text-[13.5px] text-white/55">{registration.microcopy}</p>

                {deepLink && (
                  <button
                    type="button"
                    onClick={openForm}
                    className="min-h-[44px] text-[14px] font-medium text-white/60 underline underline-offset-4 transition-colors hover:text-[var(--session-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
                  >
                    Todavía no tengo cuenta en Blox
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Escritorio: seguir desde el teléfono. En mobile no tiene sentido. */}
        <DesktopHandoff session={session} />
      </div>
    </SessionSection>
  )
}

/* ── Piezas ──────────────────────────────────────────────────────────────── */

function Field({
  id,
  label,
  value,
  onChange,
  autoComplete,
  inputMode,
  inputRef,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  autoComplete?: string
  inputMode?: 'text' | 'tel' | 'email'
  inputRef?: React.RefObject<HTMLInputElement | null>
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[12px] font-semibold uppercase tracking-[0.14em] text-white/50"
      >
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="text"
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 block min-h-[50px] w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-[16px] text-[var(--session-paper)] transition-colors focus:border-[var(--session-mint)] focus:outline-none focus:ring-2 focus:ring-[rgba(90,228,147,0.35)]"
      />
    </div>
  )
}

function Confirmed({
  session,
  deepLink,
  status,
}: {
  session: BloxSession
  deepLink: string | null
  status: SessionRegistrationStatus
}) {
  return (
    <div
      className="max-w-[460px] rounded-[24px] border border-[rgba(90,228,147,0.28)] bg-[rgba(90,228,147,0.08)] p-7"
      role="status"
      aria-live="polite"
      data-registration-status={status}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-full bg-[var(--session-mint)] text-[var(--session-ink)]">
        <Check className="size-5" strokeWidth={2.6} aria-hidden />
      </span>
      <p className="mt-5 text-[24px] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--session-paper)]">
        Lugar reservado.
      </p>
      <p className="mt-3 text-[15px] leading-[1.6] text-white/65">
        Te vamos a enviar la información de la {session.name} antes del evento.
      </p>
      {deepLink && (
        <a
          href={deepLink}
          className="session-cta mt-6 inline-flex min-h-[48px] items-center gap-1.5 text-[15px] font-semibold text-[var(--session-mint)] transition-colors hover:text-[var(--session-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
        >
          Abrir Blox
          <ArrowUpRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
        </a>
      )}
    </div>
  )
}

/** QR (o el link, mientras no haya QR) para pasar de la compu al teléfono. */
function DesktopHandoff({ session }: { session: BloxSession }) {
  const { publicUrl, qr } = session.registration
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (copyState === 'idle') return
    const t = setTimeout(() => setCopyState('idle'), 2400)
    return () => clearTimeout(t)
  }, [copyState])

  async function copy() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopyState('copied')
    } catch {
      // Sin permiso de portapapeles: el link está a la vista, se copia a mano.
      setCopyState('failed')
    }
  }

  return (
    <aside className="hidden self-start rounded-[24px] border border-white/12 bg-white/[0.04] p-7 lg:block">
      <p className="flex items-center gap-2 text-[14px] font-medium text-white/70">
        <Smartphone className="size-4 shrink-0 text-[var(--session-mint)]" strokeWidth={1.9} aria-hidden />
        ¿Preferís seguir desde el teléfono?
      </p>

      {qr.src ? (
        <div className="mt-5 overflow-hidden rounded-2xl bg-[var(--session-paper)] p-3">
          <SessionMedia media={qr} className="object-contain" />
        </div>
      ) : (
        <p className="mt-5 break-all rounded-2xl border border-white/10 bg-black/25 px-4 py-3.5 text-[13px] leading-[1.5] text-white/55">
          {publicUrl.replace(/^https?:\/\//, '')}
        </p>
      )}

      <button
        type="button"
        onClick={copy}
        className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-[13.5px] font-semibold text-white/80 transition-colors hover:border-[var(--session-mint)] hover:text-[var(--session-mint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
      >
        {copyState === 'copied' ? (
          <>
            <Check className="size-4" strokeWidth={2.4} aria-hidden />
            Link copiado
          </>
        ) : (
          <>
            <Copy className="size-4" strokeWidth={2} aria-hidden />
            Copiar el link
          </>
        )}
      </button>

      <p role="status" aria-live="polite" className="sr-only">
        {copyState === 'copied' ? 'Link copiado al portapapeles.' : ''}
      </p>

      {copyState === 'failed' && (
        <p className="mt-3 text-[12.5px] leading-[1.5] text-white/50">
          No pudimos copiarlo. Seleccioná el link de arriba y copialo a mano.
        </p>
      )}
    </aside>
  )
}
