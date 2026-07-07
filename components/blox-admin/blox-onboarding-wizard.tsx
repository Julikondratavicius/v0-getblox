'use client'

import * as React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { IconUsers as Users, IconFileText as FileText, IconChartBar as BarChart3, IconCircleCheck as CheckCircle2, IconX as X, IconChevronRight as ChevronRight } from '@tabler/icons-react'
import Image from 'next/image'
import Link from 'next/link'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useFeatures } from '@/hooks/useFeatures'
import { useOnboarding } from '@/hooks/useOnboarding'

const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

type TourStep = {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  body: string
}

function getSteps(hasNegocio: boolean): TourStep[] {
  const base: TourStep[] = [
    {
      icon: Users,
      title: 'Tus alumnos, en un solo lugar',
      body: 'Cargá tus clientes con sus datos, historial y rutina asignada. Siempre disponibles, en segundos.',
    },
    {
      icon: FileText,
      title: 'Rutinas que se arman solas',
      body: 'Creá programas semanales con progresión automática. Compartí un link y tu alumno lo ve al toque, sin instalar nada.',
    },
  ]
  if (hasNegocio) {
    base.push({
      icon: BarChart3,
      title: 'Tu negocio de un vistazo',
      body: 'Mirá el estado de cobros, quién faltó y cómo avanza cada alumno. Un dashboard pensado para entrenadores.',
    })
  }
  return base
}

// ── Puntos de progreso ─────────────────────────────────────────────────────────

function ProgressDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="inline-block size-1.5 rounded-full transition-all duration-300"
          style={{ background: i === current ? '#72e0a0' : 'rgba(255,255,255,0.3)' }}
        />
      ))}
    </div>
  )
}

// ── Step dots (dentro de las cards) ───────────────────────────────────────────

function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="inline-block size-1.5 rounded-full transition-all duration-300"
          style={{ background: i === current ? '#2a6b4a' : '#d1d0cb' }}
        />
      ))}
    </div>
  )
}

// ── Componente principal ───────────────────────────────────────────────────────

export function BloxOnboardingWizard() {
  const { trainerId, supabase } = useCoach()
  const features = useFeatures()
  const { shouldShow, isRelaunched, dismiss } = useOnboarding(supabase, trainerId)

  const steps = getSteps(features.miNegocio)
  const totalSteps = steps.length

  // 0 = welcome, 1..totalSteps = tour steps, totalSteps+1 = final
  const [step, setStep] = React.useState(0)

  // Reset step when wizard re-opens
  React.useEffect(() => {
    if (shouldShow) setStep(0)
  }, [shouldShow])

  if (!shouldShow) return null

  const isWelcome = step === 0
  const isFinal = step === totalSteps + 1
  const currentTourStep = !isWelcome && !isFinal ? steps[step - 1] : null

  function advance() {
    setStep((s) => Math.min(s + 1, totalSteps + 1))
  }

  function handleSkip() {
    dismiss('skipped')
  }

  function handleDone() {
    dismiss('done')
  }

  return (
    <AnimatePresence mode="wait">
      {isWelcome ? (
        /* ── Welcome fullscreen ─────────────────────────────────────────── */
        <motion.div
          key="welcome"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center p-6"
          style={{ background: '#0c1e14', ...FONT }}
        >
          {/* Logo oficial */}
          <div className="mb-8 flex justify-center">
            <Image
              src="/logo-blox.svg"
              alt="BLOX"
              width={110}
              height={52}
              priority
              className="brightness-0 invert"
            />
          </div>

          {/* Copy */}
          <div className="mb-10 max-w-xs text-center">
            <h1 className="mb-3 text-[24px] font-black leading-tight text-white">
              {isRelaunched ? '¿Cómo viene?' : 'Bienvenido a BLOX'}
            </h1>
            <p className="text-[14px] leading-relaxed" style={{ color: 'rgba(255,255,255,0.55)' }}>
              {isRelaunched
                ? 'Todavía no sumaste ningún alumno ni rutina. Te mostramos cómo arrancar.'
                : 'La plataforma que reemplaza tu Excel y WhatsApp. En 2 minutos vas a conocer todo lo que necesitás.'}
            </p>
          </div>

          {/* Progress dots */}
          <ProgressDots total={totalSteps + 1} current={0} />

          {/* CTAs */}
          <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
            <button
              type="button"
              onClick={advance}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-bold text-white transition-opacity hover:opacity-90 active:opacity-75"
              style={{ background: '#3db870' }}
            >
              {isRelaunched ? 'Ver qué puedo hacer' : 'Empezar el tour'}
              <ChevronRight className="size-4" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={handleSkip}
              className="py-2 text-[13px] font-semibold transition-opacity hover:opacity-80"
              style={{ color: 'rgba(255,255,255,0.4)' }}
            >
              {isRelaunched ? 'Ya lo tengo claro' : 'No, gracias. Explorar solo.'}
            </button>
          </div>
        </motion.div>
      ) : isFinal ? (
        /* ── Final card ──────────────────────────────────────────────────── */
        <motion.div
          key="final"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
          style={{ background: 'rgba(12,30,20,0.6)', ...FONT }}
          onClick={(e) => { if (e.target === e.currentTarget) handleDone() }}
        >
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="w-full max-w-lg rounded-t-3xl bg-white p-6 pb-10 shadow-2xl sm:rounded-3xl sm:pb-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex size-14 items-center justify-center rounded-lg bg-[#f0faf4]">
              <CheckCircle2 className="size-8 text-[#2a6b4a]" strokeWidth={1.75} />
            </div>
            <h2 className="text-[20px] font-black text-[#0C0E0C]">
              ¡Listo para arrancar!
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#667069]">
              Ya conocés lo principal de BLOX. Ahora sumá tu primer alumno y creá tu primera rutina.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href="/blox/admin/clientes"
                onClick={handleDone}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-bold text-white transition-opacity hover:opacity-90"
                style={{ background: '#3db870' }}
              >
                <Users className="size-4" strokeWidth={2} />
                Agregar mi primer alumno
              </Link>
              <button
                type="button"
                onClick={handleDone}
                className="py-2 text-[13px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]"
              >
                Explorar por mi cuenta
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : (
        /* ── Tour step card ──────────────────────────────────────────────── */
        <motion.div
          key="steps"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
          style={{ background: 'rgba(12,30,20,0.55)', ...FONT }}
          onClick={(e) => { if (e.target === e.currentTarget) handleSkip() }}
        >
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="w-full max-w-lg rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle — solo en mobile */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="h-1 w-10 rounded-full bg-[#e5e4df]" />
            </div>

            {/* Dismiss button */}
            <div className="flex justify-end px-4 pt-1">
              <button
                type="button"
                onClick={handleSkip}
                className="flex size-8 items-center justify-center rounded-xl text-[#8A928C] transition-colors hover:bg-[#F3F5F2] hover:text-[#667069]"
                aria-label="Cerrar tour"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Content — animated per step */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`step-${step}`}
                initial={{ x: 24, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -24, opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="px-6 pb-6 pt-2"
              >
                {currentTourStep && (() => {
                  const Icon = currentTourStep.icon
                  return (
                    <>
                      <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-[#f0faf4]">
                        <Icon className="size-6 text-[#2a6b4a]" strokeWidth={1.75} />
                      </div>
                      <h3 className="text-[18px] font-black text-[#0C0E0C]">
                        {currentTourStep.title}
                      </h3>
                      <p className="mt-2 text-[14px] leading-relaxed text-[#667069]">
                        {currentTourStep.body}
                      </p>
                    </>
                  )
                })()}
              </motion.div>
            </AnimatePresence>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[#E7EAE6] px-6 py-4 pb-8 sm:pb-4">
              <StepDots total={totalSteps} current={step - 1} />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-[13px] font-semibold text-[#8A928C] transition-colors hover:text-[#667069]"
                >
                  Omitir
                </button>
                <button
                  type="button"
                  onClick={advance}
                  className="flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-[14px] font-bold text-white transition-opacity hover:opacity-90"
                  style={{ background: '#3db870' }}
                >
                  {step < totalSteps ? 'Siguiente' : 'Finalizar'}
                  <ChevronRight className="size-4" strokeWidth={2.5} />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
