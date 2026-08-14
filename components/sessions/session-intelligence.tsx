'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { SessionSection, SessionEyebrow } from './ui/session-section'
import type { BloxSession, SessionSignal } from '@/lib/sessions/types'

const EASE = [0.22, 1, 0.36, 1] as const

/**
 * Blox Intelligence.
 *
 * No muestra el producto: muestra su idea. Las señales se dibujan una por una
 * mientras el usuario baja y terminan resolviendo en una sola lectura —
 * el contexto del atleta. Los valores son ilustrativos, no de nadie.
 */
export function SessionIntelligence({ session }: { session: BloxSession }) {
  const { intelligence } = session
  const reduce = useReducedMotion() ?? false
  const signals = intelligence.signals

  return (
    <SessionSection className="border-t border-white/[0.08]">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-20">
        {/* Idea */}
        <div>
          <SessionEyebrow>Blox Intelligence</SessionEyebrow>
          <h2 className="mt-6 text-[clamp(30px,5vw,52px)] font-medium leading-[1.06] tracking-[-0.035em] text-[var(--session-paper)]">
            {intelligence.headline}
          </h2>
          <p className="mt-6 max-w-[50ch] text-[16px] leading-[1.62] text-white/60 sm:text-[17.5px]">
            {intelligence.body}
          </p>
          <ul className="mt-9 space-y-1.5">
            {intelligence.closing.map((line, i) => (
              <li
                key={line}
                className={
                  i === intelligence.closing.length - 1
                    ? 'text-[19px] font-medium leading-[1.35] tracking-[-0.02em] text-[var(--session-mint)] sm:text-[21px]'
                    : 'text-[19px] font-medium leading-[1.35] tracking-[-0.02em] text-white/80 sm:text-[21px]'
                }
              >
                {line}
              </li>
            ))}
          </ul>
        </div>

        {/* Señales */}
        <div className="rounded-[28px] border border-white/[0.09] bg-white/[0.018] p-6 sm:p-9">
          <ul>
            {signals.map((signal, i) => (
              <SignalRow
                key={signal.label}
                signal={signal}
                delay={reduce ? 0 : 0.12 * i}
                reduce={reduce}
              />
            ))}
          </ul>

          {/* Resolución: las cinco señales leídas como una sola cosa. */}
          <motion.div
            className="mt-7 flex items-center gap-3 rounded-2xl border border-[rgba(90,228,147,0.22)] bg-[rgba(90,228,147,0.06)] px-4 py-3.5"
            initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={
              reduce
                ? { duration: 0 }
                : { duration: 0.6, delay: 0.12 * signals.length + 0.2, ease: EASE }
            }
          >
            <span className="size-2 shrink-0 rounded-full bg-[var(--session-mint)]" aria-hidden />
            <span className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[var(--session-mint)]">
              {intelligence.resolveLabel}
            </span>
          </motion.div>

          <div className="mt-6 flex items-center gap-2.5 border-t border-white/[0.08] pt-5">
            <BloxMark />
            <span className="text-[11.5px] font-medium uppercase tracking-[0.18em] text-white/55">
              Blox
            </span>
          </div>
        </div>
      </div>
    </SessionSection>
  )
}

function SignalRow({
  signal,
  delay,
  reduce,
}: {
  signal: SessionSignal
  delay: number
  reduce: boolean
}) {
  return (
    <motion.li
      className="grid grid-cols-[minmax(84px,auto)_minmax(0,1fr)_auto] items-center gap-4 border-b border-white/[0.07] py-4 last:border-b-0 sm:gap-6"
      initial={reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={reduce ? { duration: 0 } : { duration: 0.55, delay, ease: EASE }}
    >
      <span className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-white/55">
        {signal.label}
      </span>

      <span className="relative h-px w-full bg-white/12" aria-hidden>
        <motion.span
          className="absolute inset-y-0 left-0 block h-px w-full origin-left bg-[var(--session-mint)]"
          initial={{ scaleX: reduce ? signal.level : 0 }}
          whileInView={{ scaleX: signal.level }}
          viewport={{ once: true, margin: '-60px' }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, delay: delay + 0.12, ease: EASE }}
        />
      </span>

      <span className="text-right text-[15.5px] font-medium tabular-nums tracking-[-0.01em] text-[var(--session-paper)]">
        {signal.value}
      </span>
    </motion.li>
  )
}

/** Isotipo Blox en mint — atribución discreta del bloque. */
function BloxMark() {
  return (
    <svg width="12" height="24" viewBox="0 0 31 63" fill="none" aria-hidden className="shrink-0">
      <path
        d="M30.0916 0H24.4139C23.7868 0 23.2784 0.508217 23.2784 1.13514V16.4066C23.2784 17.4383 22.013 17.9351 21.3107 17.179L13.0286 8.26293C12.5832 7.78345 11.8256 7.77863 11.3742 8.25249L7.26172 12.5691C6.84952 13.0017 6.84339 13.6797 7.24764 14.1198L17.5558 25.3403C18.2245 26.0682 17.708 27.2432 16.7194 27.2432H1.13553C0.508395 27.2432 0 27.7514 0 28.3784V34.6216C0 35.2486 0.508394 35.7568 1.13553 35.7568H16.643C17.6431 35.7568 18.1548 36.9555 17.4629 37.6773L6.99601 48.5954C6.57603 49.0335 6.57495 49.7243 6.99357 50.1637L11.1107 54.4851C11.5544 54.9509 12.2964 54.9554 12.7457 54.4949L21.33 45.6991C22.0412 44.9703 23.2784 45.4737 23.2784 46.4917V61.8649C23.2784 62.492 23.7868 63 24.4139 63H30.0916C30.7187 63 31.2271 62.492 31.2271 61.8649V38.4972C31.2271 38.1962 31.1075 37.9074 30.8945 37.6945L26.9201 33.7216C26.4767 33.2783 26.4767 32.5595 26.9201 32.1163L30.8945 28.1433C31.1075 27.9304 31.2271 27.6417 31.2271 27.3406V1.13514C31.2271 0.508218 30.7187 0 30.0916 0Z"
        fill="var(--session-mint)"
      />
    </svg>
  )
}
