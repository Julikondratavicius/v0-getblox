'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useReducedMotion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

const enter = (y: number, delay: number) => ({
  initial: { opacity: 0, y },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: 'easeOut' as const },
})

export function HomeHero() {
  const reduce = useReducedMotion()

  const e = reduce
    ? (y: number, delay: number) => ({ initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0, delay: 0 } })
    : enter

  return (
    <header className="relative overflow-hidden bg-background px-4 pb-20 pt-28 sm:px-8 sm:pb-28 sm:pt-32 md:pb-36">
      {/* Fondo con glow sutil */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        aria-hidden
        style={{
          width: 900,
          height: 500,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(42,107,74,0.10) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex max-w-[1000px] flex-col items-center text-center">
        {/* Eyebrow */}
        <motion.div {...e(14, 0)}>
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-avatar-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--color-primary)]">
            Ecosistema del fitness funcional en LATAM
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          className="mt-5 w-full max-w-[820px] text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[52px] md:text-[64px] lg:text-[72px]"
          {...e(20, 0.08)}
        >
          El lugar donde entrenan,{' '}
          <span className="text-[var(--color-primary)]">compiten y cobran.</span>
        </motion.h1>

        {/* Subtítulo */}
        <motion.p
          className="mt-5 max-w-[600px] text-base leading-[1.65] text-muted-foreground sm:text-lg"
          {...e(16, 0.16)}
        >
          Blox unifica las herramientas de coaches, atletas y marcas en el primer
          ecosistema de fitness funcional de LATAM. En español. Al precio de LATAM.
        </motion.p>

        {/* CTAs */}
        <motion.div
          className="mt-8 flex flex-col items-center gap-3 sm:flex-row"
          {...e(14, 0.24)}
        >
          <Link
            href="/coaches"
            className="inline-flex items-center gap-2 rounded-2xl bg-[#2a6b4a] px-6 py-3.5 text-[15px] font-semibold text-white transition-all hover:bg-[#235a3e] active:scale-[0.98]"
          >
            Soy Coach
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/atletas"
            className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-primary)]/30 bg-[var(--color-avatar-bg)] px-6 py-3.5 text-[15px] font-semibold text-[var(--color-primary)] transition-all hover:opacity-80 active:scale-[0.98]"
          >
            Soy Atleta
            <ArrowRight className="size-4" />
          </Link>
        </motion.div>

        {/* Trust line */}
        <motion.p
          className="mt-6 text-[12px] text-muted-foreground"
          {...e(10, 0.32)}
        >
          Argentina · México · Colombia · Chile
        </motion.p>
      </div>
    </header>
  )
}
