'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { saveWaitlistProfile } from '@/lib/waitlist'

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
      <div className="min-h-screen flex items-center justify-center font-sans bg-background">
        <span className="text-muted-foreground text-sm">Cargando…</span>
      </div>
    )
  }

  if (!email?.trim()) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center font-sans max-w-md mx-auto bg-background">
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
    )
  }

  if (pageState === 'done') {
    return (
      <div className="min-h-screen font-sans animate-fade-up bg-background">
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
          <a
            href="#"
            className="inline-flex w-full max-w-md mx-auto items-center justify-center h-12 rounded-[12px] font-sans text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-95 bg-[var(--color-primary)]"
          >
            Seguir en Instagram →
          </a>
          <p className="text-[color:var(--color-text-muted)] text-[0.7rem] mt-6">
            Podés cerrar esta ventana
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen font-sans animate-fade-up bg-background">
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

        <button
          type="button"
          disabled={!canSubmit || submitting}
          onClick={handleFinish}
          className="w-full h-12 rounded-[12px] font-sans text-sm font-semibold text-primary-foreground flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity bg-[var(--color-primary)] hover:opacity-95"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Enviando…
            </>
          ) : (
            'Enviar y terminar →'
          )}
        </button>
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
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={[
        'w-full text-left px-4 py-3 rounded-[12px] text-sm font-normal font-sans text-foreground transition-all duration-200',
        selected
          ? 'border-2 border-[var(--color-primary)] bg-[var(--color-avatar-bg)]'
          : 'border border-[var(--color-border)] bg-transparent',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
