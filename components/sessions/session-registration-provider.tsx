'use client'

import {
  createContext,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ArrowRight, Check, Loader2, X } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import {
  createApiAdapter,
  validateRegistration,
  REGISTRATION_FIELD_ORDER,
  type FieldErrors,
  type RegistrationField as FieldName,
} from '@/lib/sessions/registration'
import type { BloxSession } from '@/lib/sessions/types'

type RegistrationContextValue = { openRegistration: () => void }
type Phase = 'form' | 'loading' | 'confirmed'

const RegistrationContext = createContext<RegistrationContextValue | null>(null)

export function useSessionRegistration(): RegistrationContextValue {
  const context = useContext(RegistrationContext)
  if (!context) throw new Error('useSessionRegistration requiere SessionRegistrationProvider.')
  return context
}

/** Un solo modal y un solo estado para todos los CTA de la landing. */
export function SessionRegistrationProvider({
  session,
  children,
}: {
  session: BloxSession
  children: ReactNode
}) {
  const adapter = useMemo(() => createApiAdapter(), [])
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>('form')
  /** Errores atados a su campo: se pintan debajo del input que los provocó. */
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  /** Sólo para lo que no pertenece a ningún campo (red caída, servidor). */
  const [formError, setFormError] = useState<string | null>(null)
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '' })
  const [honeypot, setHoneypot] = useState('')
  const fieldId = useId()
  const inputs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({})

  /** Al corregir un campo su error se va solo: no espera al próximo submit. */
  function updateField(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function focusFirstInvalid(errors: FieldErrors) {
    const first = REGISTRATION_FIELD_ORDER.find((field) => errors[field])
    if (first) inputs.current[first]?.focus()
  }

  async function handleRegistration(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)

    // Todos los errores de una vez, no de a uno por intento.
    const errors = validateRegistration(values)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      focusFirstInvalid(errors)
      return
    }

    setFieldErrors({})
    setPhase('loading')

    const result = await adapter.reserve(session.eventId, { ...values, website: honeypot })
    if (!result.ok) {
      if (result.field) {
        const serverErrors: FieldErrors = { [result.field]: result.message }
        setFieldErrors(serverErrors)
        focusFirstInvalid(serverErrors)
      } else {
        setFormError(result.message)
      }
      setPhase('form')
      return
    }

    setPhase('confirmed')
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (!nextOpen) {
      setPhase('form')
      setFieldErrors({})
      setFormError(null)
    }
  }

  function openRegistration() {
    // Temporalmente ignoramos la confirmación guardada en el dispositivo para
    // poder repetir la inscripción y verificar todos los emails del flujo.
    setPhase('form')
    setFieldErrors({})
    setFormError(null)
    setOpen(true)
  }

  return (
    <RegistrationContext.Provider value={{ openRegistration }}>
      {children}

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-black/75 backdrop-blur-[3px]"
          className="session-registration-modal max-h-[calc(100svh-2rem)] overflow-y-auto rounded-[28px] border-white/10 bg-[var(--session-ink)] p-0 text-[var(--session-paper)] shadow-none sm:max-w-[480px]"
        >
          <DialogClose
            aria-label="Cerrar"
            className="session-modal-close absolute right-4 top-4 z-10 inline-flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/65 transition-[transform,color,background-color] duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
          >
            <X className="size-5" strokeWidth={1.9} aria-hidden />
          </DialogClose>

          {phase === 'confirmed' ? (
            <ConfirmedContent session={session} />
          ) : (
            <div className="px-6 pb-7 pt-8 sm:px-9 sm:pb-9 sm:pt-10">
              <p className="pr-12 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--session-mint)]">
                {session.edition}
              </p>
              <DialogTitle className="mt-5 pr-10 text-[clamp(28px,7vw,38px)] font-medium leading-[1.02] tracking-[-0.035em] text-[var(--session-paper)]">
                Confirmá tu asistencia.
              </DialogTitle>
              <DialogDescription className="mt-4 max-w-[38ch] text-[15px] leading-[1.6] text-white/60">
                Nombre, apellido y email. Nada más.
              </DialogDescription>

              <form onSubmit={handleRegistration} className="mt-8" noValidate>
                <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <RegistrationField
                    id={`${fieldId}-first`}
                    label="Nombre"
                    autoFocus
                    autoComplete="given-name"
                    value={values.firstName}
                    error={fieldErrors.firstName}
                    inputRef={(el) => { inputs.current.firstName = el }}
                    onChange={(value) => updateField('firstName', value)}
                  />
                  <RegistrationField
                    id={`${fieldId}-last`}
                    label="Apellido"
                    autoComplete="family-name"
                    value={values.lastName}
                    error={fieldErrors.lastName}
                    inputRef={(el) => { inputs.current.lastName = el }}
                    onChange={(value) => updateField('lastName', value)}
                  />
                </div>

                <div className="mt-4">
                  <RegistrationField
                    id={`${fieldId}-email`}
                    label="Email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={values.email}
                    error={fieldErrors.email}
                    inputRef={(el) => { inputs.current.email = el }}
                    onChange={(value) => updateField('email', value)}
                  />
                </div>

                {formError && (
                  <p role="alert" className="mt-4 text-[14px] font-medium leading-[1.45] text-[#F7C6C0]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={phase === 'loading'}
                  className="session-cta mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[var(--session-mint)] px-8 text-[15.5px] font-semibold text-[var(--session-ink)] hover:bg-[var(--session-soft)] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-ink)]"
                >
                  {phase === 'loading' ? (
                    <>
                      <Loader2 className="size-4 animate-spin preserve-loading-spin" aria-hidden />
                      Anotándote…
                    </>
                  ) : (
                    <>
                      Anotarme
                      <ArrowRight className="session-cta-arrow size-4" strokeWidth={2.2} aria-hidden />
                    </>
                  )}
                </button>

                <p className="mt-4 text-center text-[12.5px] leading-[1.5] text-white/55">
                  Usamos tu email solamente para gestionar esta Session.
                </p>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </RegistrationContext.Provider>
  )
}

function RegistrationField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  inputMode,
  autoFocus = false,
  error,
  inputRef,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'email'
  autoComplete: string
  inputMode?: 'text' | 'email'
  autoFocus?: boolean
  error?: string
  inputRef?: (el: HTMLInputElement | null) => void
}) {
  const errorId = `${id}-error`

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white/55"
      >
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type={type}
        value={value}
        autoComplete={autoComplete}
        inputMode={inputMode}
        autoFocus={autoFocus}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={
          'mt-2 block min-h-[50px] w-full rounded-xl border bg-white/[0.06] px-4 py-3 text-[16px] text-[var(--session-paper)] outline-none transition-[border-color,box-shadow,background-color] duration-150 hover:bg-white/[0.075] ' +
          (error
            ? 'border-[#F7A8A0] focus:border-[#F7A8A0] focus:ring-2 focus:ring-[rgba(247,168,160,0.3)]'
            : 'border-white/15 focus:border-[var(--session-mint)] focus:ring-2 focus:ring-[rgba(90,228,147,0.28)]')
        }
      />
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-[13px] font-medium leading-[1.4] text-[#F7C6C0]"
        >
          {error}
        </p>
      )}
    </div>
  )
}

function ConfirmedContent({ session }: { session: BloxSession }) {
  return (
    <div className="px-6 pb-8 pt-12 text-center sm:px-10 sm:pb-10 sm:pt-14" role="status" aria-live="polite">
      <span className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-[var(--session-mint)] text-[var(--session-ink)]">
        <Check className="size-6" strokeWidth={2.6} aria-hidden />
      </span>
      <DialogTitle className="mt-6 text-[30px] font-medium leading-[1.05] tracking-[-0.035em] text-[var(--session-paper)]">
        Ya estás anotado.
      </DialogTitle>
      <DialogDescription className="mx-auto mt-4 max-w-[34ch] text-[15px] leading-[1.6] text-white/60">
        Te vamos a enviar la información de {session.name} antes del evento.
      </DialogDescription>
      <DialogClose className="session-cta mt-7 inline-flex min-h-[48px] items-center justify-center rounded-full bg-[var(--session-mint)] px-8 text-[15px] font-semibold text-[var(--session-ink)] hover:bg-[var(--session-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-soft)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-ink)]">
        Listo
      </DialogClose>
    </div>
  )
}
