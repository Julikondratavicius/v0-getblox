'use client'

import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  CHECK_IN_QUESTIONS,
  calculateCheckInScore,
  getResultLabel,
  getScoreBand,
  hasCompleteCheckIn,
  type CheckInAnswers,
  type CheckInQuestion,
  type CheckInValue,
} from '@/lib/sessions/check-in'
import styles from './check-in.module.css'

type Stage = 'intro' | 'questions' | 'processing' | 'result'

const QUESTION_COUNT = CHECK_IN_QUESTIONS.length
const ADVANCE_DELAY_MS = 190
const PROCESSING_DELAY_MS = 900

export function CheckInExperience() {
  const [stage, setStage] = useState<Stage>('intro')
  const [questionIndex, setQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<Partial<CheckInAnswers>>({})
  const [isAdvancing, setIsAdvancing] = useState(false)
  const [displayScore, setDisplayScore] = useState(0)
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const completedAnswers = hasCompleteCheckIn(answers) ? answers : null
  const score = useMemo(
    () => completedAnswers ? calculateCheckInScore(completedAnswers) : 0,
    [completedAnswers],
  )

  useEffect(() => () => {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
  }, [])

  useEffect(() => {
    if (stage !== 'processing' || !completedAnswers) return
    const timer = window.setTimeout(() => setStage('result'), PROCESSING_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [completedAnswers, stage])

  useEffect(() => {
    if (stage !== 'result') return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayScore(score)
      return
    }

    let frame = 0
    const startedAt = performance.now()
    const duration = 600

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplayScore(Math.round(score * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score, stage])

  function startCheckIn() {
    setQuestionIndex(0)
    setStage('questions')
  }

  function selectAnswer(question: CheckInQuestion, value: CheckInValue) {
    if (isAdvancing) return

    setAnswers((current) => ({ ...current, [question.key]: value }))
    setIsAdvancing(true)

    advanceTimer.current = setTimeout(() => {
      if (questionIndex === QUESTION_COUNT - 1) {
        setStage('processing')
      } else {
        setQuestionIndex((current) => current + 1)
      }
      setIsAdvancing(false)
    }, ADVANCE_DELAY_MS)
  }

  function goBack() {
    if (advanceTimer.current) clearTimeout(advanceTimer.current)
    setIsAdvancing(false)

    if (questionIndex === 0) {
      setStage('intro')
      return
    }

    setQuestionIndex((current) => current - 1)
  }

  return (
    <main className={cn(styles.canvas, 'bg-[#0C0E0C] text-[#0C0E0C]')}>
      <div className="mx-auto min-h-[100svh] w-full max-w-[540px] overflow-hidden border-white/10 bg-[#F4FEF7] lg:border-x">
        {stage === 'intro' && <IntroScreen onStart={startCheckIn} />}

        {stage === 'questions' && (
          <QuestionScreen
            key={questionIndex}
            question={CHECK_IN_QUESTIONS[questionIndex]}
            questionIndex={questionIndex}
            selectedValue={answers[CHECK_IN_QUESTIONS[questionIndex].key]}
            isAdvancing={isAdvancing}
            onSelect={selectAnswer}
            onBack={goBack}
          />
        )}

        {stage === 'processing' && <ProcessingScreen />}

        {stage === 'result' && completedAnswers && (
          <ResultScreen
            answers={completedAnswers}
            score={score}
            displayScore={displayScore}
          />
        )}
      </div>
    </main>
  )
}

function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <section className={cn(styles.safeFrame, styles.screenEnter, 'flex flex-col px-6 sm:px-10')}>
      <div className="flex items-center justify-between">
        <Image src="/logo-blox.svg" alt="Blox" width={76} height={36} priority />
        <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#007633]">
          Check-in
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center py-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#007633]">
          Session Recovery 01
        </p>
        <h1 className="mt-5 max-w-[9ch] text-[clamp(46px,14vw,68px)] font-medium leading-[0.96] tracking-[-0.055em]">
          ¿Cómo llegás hoy?
        </h1>
        <p className="mt-7 max-w-[35ch] text-[17px] leading-[1.55] text-[#525252]">
          Respondé 6 preguntas rápidas y conocé tu estado de bienestar percibido antes de empezar la Session.
        </p>
        <p className="mt-5 text-[14px] font-semibold text-[#004C15]">Menos de 1 minuto.</p>
      </div>

      <div>
        <button
          type="button"
          onClick={onStart}
          className={cn(
            styles.pressable,
            'flex min-h-14 w-full items-center justify-between rounded-2xl bg-[#002500] px-5 text-left text-[16px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007633] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4FEF7]',
          )}
        >
          Empezar check-in
          <span className="text-[20px] font-normal text-[#90F8B4]" aria-hidden>→</span>
        </button>
        <p className="mt-4 text-center text-[12px] font-medium tracking-[0.02em] text-[#737373]">
          Anónimo · Sin registro
        </p>
      </div>
    </section>
  )
}

function QuestionScreen({
  question,
  questionIndex,
  selectedValue,
  isAdvancing,
  onSelect,
  onBack,
}: {
  question: CheckInQuestion
  questionIndex: number
  selectedValue?: CheckInValue
  isAdvancing: boolean
  onSelect: (question: CheckInQuestion, value: CheckInValue) => void
  onBack: () => void
}) {
  const progress = (questionIndex + 1) / QUESTION_COUNT
  const questionNumber = String(questionIndex + 1).padStart(2, '0')

  return (
    <section className={cn(styles.safeFrame, styles.screenEnter, 'flex flex-col px-5 sm:px-9')}>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver a la pregunta anterior"
          className={cn(
            styles.pressable,
            '-ml-2 inline-flex size-11 items-center justify-center rounded-full text-[#004C15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004C15]',
          )}
        >
          <ArrowLeft className="size-5" strokeWidth={2} aria-hidden />
        </button>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-[#737373]">
          {questionNumber} / {String(QUESTION_COUNT).padStart(2, '0')}
        </p>
      </div>

      <div
        className="mt-4 h-px w-full overflow-hidden bg-[#D4D4D4]"
        role="progressbar"
        aria-label="Progreso del check-in"
        aria-valuemin={1}
        aria-valuemax={QUESTION_COUNT}
        aria-valuenow={questionIndex + 1}
      >
        <span
          className="block h-full w-full origin-left bg-[#007633] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <div className="pb-7 pt-10 sm:pt-12">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#007633]">
          {question.label}
        </p>
        <h1 id={`question-${question.key}`} className="mt-4 max-w-[13ch] text-[clamp(31px,9.5vw,42px)] font-medium leading-[1.04] tracking-[-0.045em]">
          {question.question}
        </h1>
      </div>

      <div
        className="mt-auto grid gap-2.5"
        role="radiogroup"
        aria-labelledby={`question-${question.key}`}
      >
        {question.options.map((option) => {
          const selected = selectedValue === option.value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={isAdvancing}
              onClick={() => onSelect(question, option.value)}
              className={cn(
                styles.pressable,
                'flex min-h-[56px] w-full items-center gap-4 rounded-2xl border px-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004C15] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F4FEF7] disabled:cursor-default',
                selected
                  ? 'border-[#002500] bg-[#002500] text-white'
                  : 'border-[#D4D4D4] bg-white text-[#0C0E0C]',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-[12px] font-semibold',
                  selected ? 'border-[#5AE493] bg-[#5AE493] text-[#002500]' : 'border-[#D4D4D4] text-[#737373]',
                )}
              >
                {selected ? <Check className="size-4" strokeWidth={2.5} aria-hidden /> : option.value}
              </span>
              <span className="text-[15.5px] font-medium leading-tight">{option.label}</span>
            </button>
          )
        })}
      </div>

      <p className="mt-5 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-[#737373]">
        {question.shortLabel}
      </p>
    </section>
  )
}

function ProcessingScreen() {
  return (
    <section
      className={cn(styles.safeFrame, styles.screenEnter, 'flex flex-col bg-[#002500] px-6 text-white sm:px-10')}
      role="status"
      aria-live="polite"
    >
      <Image
        src="/logo-blox.svg"
        alt="Blox"
        width={76}
        height={36}
        className="brightness-0 invert"
      />

      <div className="flex flex-1 flex-col justify-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#90F8B4]">
          Respuestas completas
        </p>
        <h1 className="mt-5 max-w-[10ch] text-[clamp(40px,12vw,58px)] font-medium leading-[0.98] tracking-[-0.05em]">
          Gracias por responder.
        </h1>
        <p className="mt-7 text-[16px] text-white/65">Procesando tus señales…</p>

        <div className="mt-8 grid w-28 gap-2" aria-hidden>
          <span className={cn(styles.signalLine, 'h-0.5 w-full bg-[#5AE493]')} />
          <span className={cn(styles.signalLine, 'h-0.5 w-3/4 bg-[#5AE493]')} />
          <span className={cn(styles.signalLine, 'h-0.5 w-1/2 bg-[#5AE493]')} />
        </div>
      </div>
    </section>
  )
}

function ResultScreen({
  answers,
  score,
  displayScore,
}: {
  answers: CheckInAnswers
  score: number
  displayScore: number
}) {
  return (
    <section className={cn(styles.screenEnter, 'min-h-[100svh] bg-[#F4FEF7]')}>
      <div className="bg-[#002500] px-6 pb-9 pt-[max(24px,env(safe-area-inset-top))] text-white sm:px-10">
        <div className="flex items-center justify-between">
          <Image
            src="/logo-blox.svg"
            alt="Blox"
            width={76}
            height={36}
            className="brightness-0 invert"
          />
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#90F8B4]">
            Resultado
          </span>
        </div>

        <div className="mt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#90F8B4]">
            Tu check-in de hoy
          </p>
          <div className="mt-2 flex items-end gap-2" aria-label={`Resultado: ${score} sobre 100`}>
            <span className="text-[clamp(92px,29vw,132px)] font-medium leading-[0.88] tracking-[-0.075em] text-[#F4FEF7]" aria-hidden>
              {displayScore}
            </span>
            <span className="pb-2 text-[17px] font-medium text-white/45" aria-hidden>/ 100</span>
          </div>
          <p className="mt-5 text-[14px] text-white/60">Índice de bienestar percibido</p>
          <p className="mt-5 inline-flex rounded-full bg-[#5AE493] px-3 py-1.5 text-[12px] font-semibold text-[#002500]">
            {getScoreBand(score)}
          </p>
        </div>
      </div>

      <div className="px-6 pb-[max(32px,env(safe-area-inset-bottom))] pt-8 sm:px-10">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#007633]">
          Tus seis señales
        </h2>

        <dl className="mt-5 border-t border-[#D4D4D4]">
          {CHECK_IN_QUESTIONS.map((question) => (
            <div key={question.key} className="flex min-h-[54px] items-center justify-between gap-5 border-b border-[#D4D4D4] py-3">
              <dt className="text-[14px] text-[#525252]">{question.shortLabel}</dt>
              <dd className="text-right text-[14px] font-semibold text-[#0C0E0C]">
                {getResultLabel(question, answers[question.key])}
              </dd>
            </div>
          ))}
        </dl>

        <details className="group mt-7 border-y border-[#D4D4D4]">
          <summary className={cn(styles.pressable, 'flex min-h-[54px] cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-[#004C15] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004C15] [&::-webkit-details-marker]:hidden')}>
            ¿Cómo se calcula?
            <ChevronDown className="size-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-180" aria-hidden />
          </summary>
          <div className="pb-6 text-[14px] leading-[1.6] text-[#525252]">
            <h3 className="font-semibold text-[#0C0E0C]">Sobre este resultado</h3>
            <p className="mt-2">
              Este score resume tu percepción actual de sueño, fatiga, estado muscular, estrés, energía y preparación.
            </p>
            <p className="mt-3">
              Las variables utilizadas están inspiradas en dimensiones habitualmente empleadas en el monitoreo subjetivo del bienestar y la recuperación deportiva.
            </p>
            <p className="mt-4 font-semibold text-[#0C0E0C]">
              Este resultado es orientativo e informacional. No constituye una evaluación médica, diagnóstico ni recomendación clínica.
            </p>
          </div>
        </details>

        <p className="mt-6 rounded-2xl border border-[#CFFCDE] bg-white px-4 py-4 text-[12.5px] leading-[1.55] text-[#525252]">
          Este check-in se calculó en tu dispositivo. Tus respuestas no se guardaron ni se enviaron.
        </p>

        <div className="mt-10 border-t border-[#D4D4D4] pt-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#007633]">
            Session Recovery 01
          </p>
          <p className="mt-3 text-[19px] font-semibold tracking-[-0.02em] text-[#0C0E0C]">
            05.09 · Los Caranchos
          </p>
          <p className="mt-1 text-[14px] text-[#525252]">KSC Recovery × Blox</p>
          <p className="mt-6 text-[12px] font-medium italic text-[#737373]">
            Recovery is part of performance.
          </p>
        </div>
      </div>
    </section>
  )
}
