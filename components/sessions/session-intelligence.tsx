'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'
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
    <SessionSection>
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
          <ul className="space-y-1">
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

          <TeamsLogo widthPx={74} className="mt-7" />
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
      className="grid grid-cols-[minmax(84px,auto)_minmax(0,1fr)_auto] items-center gap-4 py-4 sm:gap-6"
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
