'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { saveWaitlist } from '@/lib/waitlist'

const BG = '#F8F7F4'
const PRIMARY = '#2a6b4a'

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

  const displayName = name?.trim() ? name.trim().split(/\s+/)[0] : ''
  const canSubmit = Boolean(rol && dolor && clientes && name && email)

  const handleFinish = async () => {
    if (!name?.trim() || !email?.trim() || !rol || !dolor || !clientes) return
    setSubmitError(null)
    setSubmitting(true)
    try {
      await saveWaitlist(name.trim(), email.trim(), { rol, dolor, clientes })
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
      <div
        className="min-h-screen flex items-center justify-center font-sans"
        style={{ backgroundColor: BG }}
      >
        <span className="text-muted text-sm">Cargando…</span>
      </div>
    )
  }

  if (!name?.trim() || !email?.trim()) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-6 text-center font-sans max-w-md mx-auto"
        style={{ backgroundColor: BG }}
      >
        <p className="text-foreground mb-4">
          No encontramos tus datos de registro. Volvé al inicio y unite a la lista.
        </p>
        <Link
          href="/"
          className="text-[#2a6b4a] font-semibold underline underline-offset-2"
        >
          Ir al inicio
        </Link>
      </div>
    )
  }

  if (pageState === 'done') {
    return (
      <div
        className="min-h-screen font-sans animate-fade-up"
        style={{ backgroundColor: BG }}
      >
        <div className="mx-auto max-w-[560px] px-6 py-10 md:py-[40px] text-center">
          <div className="flex justify-center mb-6">
            <div
              className="w-[72px] h-[72px] rounded-full flex items-center justify-center text-4xl"
              style={{ backgroundColor: 'rgba(42,107,74,0.12)' }}
            >
              ✅
            </div>
          </div>
          <h1 className="text-2xl md:text-[1.75rem] font-bold text-foreground mb-3 tracking-tight">
            ¡Todo listo{displayName ? `, ${displayName}` : ''}!
          </h1>
          <p className="text-muted text-sm md:text-base leading-relaxed mb-8 max-w-[440px] mx-auto">
            Te avisamos cuando abramos la Beta. Seguinos en Instagram para ver las novedades.
          </p>
          <a
            href="#"
            className="inline-flex w-full max-w-md mx-auto items-center justify-center py-3.5 rounded-xl font-sans text-base text-white transition-opacity hover:opacity-95"
            style={{ backgroundColor: PRIMARY }}
          >
            Seguir en Instagram →
          </a>
          <p className="text-muted-foreground text-[0.7rem] mt-6">
            Podés cerrar esta ventana
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen font-sans animate-fade-up"
      style={{ backgroundColor: BG }}
    >
      <div className="mx-auto max-w-[560px] px-6 py-10 md:py-[40px]">
        <div className="text-center mb-10">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="text-2xl md:text-[1.65rem] font-bold text-foreground mb-3 tracking-tight">
            ¡Estás en la lista{displayName ? `, ${displayName}` : ''}!
          </h1>
          <p className="text-muted text-sm md:text-base leading-relaxed max-w-[480px] mx-auto">
            Respondé 3 preguntas rápidas para que podamos priorizarte en la Beta.
          </p>
        </div>

        <section className="mb-8">
          <p className="font-semibold text-foreground text-sm mb-3">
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
          <p className="font-semibold text-foreground text-sm mb-3">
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
          <p className="font-semibold text-foreground text-sm mb-3">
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
          className="w-full py-3.5 rounded-xl font-sans text-base text-white flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          style={{ backgroundColor: PRIMARY }}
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
      className="w-full text-left px-4 py-3 rounded-[12px] text-sm text-foreground transition-all duration-200 border-[1.5px]"
      style={{
        borderColor: selected ? PRIMARY : 'rgba(0,0,0,0.10)',
        backgroundColor: selected ? 'rgba(42,107,74,0.06)' : 'transparent',
      }}
    >
      {label}
    </button>
  )
}
