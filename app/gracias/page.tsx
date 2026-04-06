'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { LandingHoneypotInput } from '@/components/landing-honeypot-input'
import { saveWaitlistProfile } from '@/lib/waitlist'
import {
  isLandingHoneypotFilled,
  tryConsumeProfileRateSlot,
} from '@/lib/landing-waitlist-submit'

function GraciasHeader() {
  return (
    <header className="shrink-0 border-b border-border bg-background px-4 py-4 sm:px-6">
      <div className="mx-auto w-full max-w-[560px]">
        <BloxLogoLink priority />
      </div>
    </header>
  )
}

const ROL_OPTIONS = [
  'Entrenador independiente (Personal Trainer)',
  'Dueño de Gimnasio / Box',
  'Atleta / Alumno',
  'Institución Deportiva (Club)',
] as const

const DOLOR_OPTIONS = [
  'Armar y enviar las rutinas',
  'Cobrar y perseguir pagos',
  'Seguir el progreso y métricas de los alumnos',
] as const

const CLIENTES_OPTIONS = ['1 a 10', '10 a 50', '50 a 100', '+100'] as const

type PageState = 'questions' | 'done'

export default function GraciasPage() {
  const [hydrated, setHydrated] = useState(false)
  const [name, setName] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [pageState, setPageState] = useState<PageState>('questions')
  const [rol, setRol] = useState<string>('')
  const [dolor, setDolor] = useState<string>('')
  const [clientes, setClientes] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const reduce = useReducedMotion() ?? false

  useEffect(() => {
    setName(localStorage.getItem('blox_name'))
    setEmail(localStorage.getItem('blox_email'))
    setHydrated(true)
  }, [])

  const displayName = name?.trim()
    ? name.trim().split(/\s+/)[0]
    : email?.split('@')[0] ?? ''

  const canSubmit = Boolean(rol && dolor && clientes && email?.trim())

  const handleFinish = async () => {
    if (!email?.trim() || !rol || !dolor || !clientes) return
    setSubmitError(null)

    if (isLandingHoneypotFilled(honeypot)) {
      setPageState('done')
      return
    }

    if (!tryConsumeProfileRateSlot()) {
      setSubmitError('Demasiados intentos, esperá un momento')
      return
    }

    setSubmitting(true)
    try {
      await saveWaitlistProfile(email.trim(), { rol, dolor, clientes })
      setPageState('done')
    } catch (e) {
      console.error(e)
      setSubmitError('No pudimos guardar tus respuestas. Intentá de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col font-sans bg-background">
        <GraciasHeader />
        <div className="flex flex-1 items-center justify-center">
          <span className="text-muted-foreground text-sm">Cargando…</span>
        </div>
      </div>
    )
  }

  if (!email?.trim()) {
    return (
      <div className="min-h-screen flex flex-col font-sans bg-background">
        <GraciasHeader />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center max-w-md mx-auto w-full">
          <p className="text-foreground mb-4">
            No encontramos tus datos de registro. Volvé al inicio y unite a la lista.
          </p>
          <Link
            href="/"
            className="text-[var(--color-primary)] font-semibold underline underline-offset-2"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col font-sans bg-background">
      <GraciasHeader />
      <div className="flex-1">
        <AnimatePresence mode="wait">
        {pageState === 'done' ? (
          <motion.div
            key="done"
            className="w-full"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -20 }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.4, delay: 0.1, ease: 'easeOut' }
            }
          >
            <div className="mx-auto max-w-[560px] px-6 py-10 md:py-[40px] text-center">
              <div className="flex justify-center mb-6">
                <div className="w-[72px] h-[72px] rounded-full flex items-center justify-center text-4xl bg-[var(--color-avatar-bg)]">
                  ✅
                </div>
              </div>
              <h1 className="text-2xl md:text-[1.75rem] font-bold text-foreground mb-3 tracking-tight">
                ¡Todo listo{displayName ? `, ${displayName}` : ''}!
              </h1>
              <p className="text-muted-foreground text-sm md:text-base font-normal leading-relaxed mb-8 max-w-[440px] mx-auto">
                Te avisamos cuando abramos la Beta. Seguinos en Instagram para ver las novedades.
              </p>
              <motion.a
                href="#"
                className="inline-flex w-full max-w-md mx-auto items-center justify-center h-12 rounded-[12px] font-sans text-sm font-semibold text-primary-foreground bg-[var(--color-primary)]"
                whileHover={
                  reduce
                    ? undefined
                    : {
                        scale: 1.04,
                        boxShadow: '0 10px 32px rgba(42,107,74,0.3)',
                      }
                }
                whileTap={reduce ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
              >
                Seguir en Instagram →
              </motion.a>
              <p className="text-[color:var(--color-text-muted)] text-[0.7rem] mt-6">
                Podés cerrar esta ventana
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="questions"
            className="relative w-full"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -20 }}
            transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
          >
            <LandingHoneypotInput value={honeypot} onChange={setHoneypot} />
            <div className="mx-auto max-w-[560px] px-6 py-10 md:py-[40px]">
              <div className="text-center mb-10">
                <div className="text-5xl mb-4">🎉</div>
                <h1 className="text-2xl md:text-[1.65rem] font-bold text-foreground mb-3 tracking-tight">
                  ¡Estás en la lista{displayName ? `, ${displayName}` : ''}!
                </h1>
                <p className="text-muted-foreground text-sm md:text-base font-normal leading-relaxed max-w-[480px] mx-auto">
                  Respondé 3 preguntas rápidas para que podamos priorizarte en la Beta.
                </p>
              </div>

              <section className="mb-8">
                <p className="font-medium text-foreground text-base mb-3 font-sans">
                  ¿Cuál es tu rol principal?
                </p>
                <div className="flex flex-col gap-2">
                  {ROL_OPTIONS.map((opt) => (
                    <RadioCard
                      key={opt}
                      label={opt}
                      selected={rol === opt}
                      onSelect={() => setRol(opt)}
                    />
                  ))}
                </div>
              </section>

              <section className="mb-8">
                <p className="font-medium text-foreground text-base mb-3 font-sans">
                  ¿Qué es lo que más tiempo te quita hoy?
                </p>
                <div className="flex flex-col gap-2">
                  {DOLOR_OPTIONS.map((opt) => (
                    <RadioCard
                      key={opt}
                      label={opt}
                      selected={dolor === opt}
                      onSelect={() => setDolor(opt)}
                    />
                  ))}
                </div>
              </section>

              <section className="mb-8">
                <p className="font-medium text-foreground text-base mb-3 font-sans">
                  ¿A cuántas personas entrenás actualmente?
                </p>
                <div className="flex flex-col gap-2">
                  {CLIENTES_OPTIONS.map((opt) => (
                    <RadioCard
                      key={opt}
                      label={opt}
                      selected={clientes === opt}
                      onSelect={() => setClientes(opt)}
                    />
                  ))}
                </div>
              </section>

              {submitError && (
                <p className="text-destructive text-sm text-center mb-4" role="alert">
                  {submitError}
                </p>
              )}

              <motion.button
                type="button"
                disabled={!canSubmit || submitting}
                onClick={handleFinish}
                className="w-full h-12 rounded-[12px] font-sans text-sm font-semibold text-primary-foreground flex items-center justify-center gap-2 disabled:cursor-not-allowed bg-[var(--color-primary)] hover:opacity-95"
                animate={{ opacity: submitting || canSubmit ? 1 : 0.4 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                whileHover={
                  reduce || !canSubmit || submitting
                    ? undefined
                    : {
                        scale: 1.03,
                        boxShadow: '0 8px 24px rgba(42,107,74,0.25)',
                      }
                }
                whileTap={reduce || !canSubmit || submitting ? undefined : { scale: 0.96 }}
              >
                {submitting ? (
                  <>
                    <span
                      className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin preserve-loading-spin"
                      aria-hidden
                    />
                    Enviando…
                  </>
                ) : (
                  'Enviar y terminar →'
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function RadioCard({
  label,
  selected,
  onSelect,
}: {
  label: string
  selected: boolean
  onSelect: () => void
}) {
  const reduce = useReducedMotion() ?? false

  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className="w-full text-left px-4 py-3 rounded-[12px] text-sm font-normal font-sans text-foreground border-2 border-solid"
      animate={{
        borderColor: selected ? '#2a6b4a' : '#edece7',
        backgroundColor: selected ? 'rgba(42,107,74,0.04)' : '#ffffff',
      }}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.15, ease: 'easeInOut' }}
    >
      {label}
    </motion.button>
  )
}
