'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Dumbbell, User } from 'lucide-react'

const enter = (y: number, delay: number) => ({
  initial:    { opacity: 0, y },
  animate:    { opacity: 1, y: 0 },
  transition: { duration: 0.6, delay, ease: 'easeOut' as const },
})

const CTA_ITEMS = [
  {
    href:  '/coaches',
    Icon:  Dumbbell,
    title: 'Para entrenadores',
    sub:   'Rutinas · seguimiento · cobros',
  },
  {
    href:  '/precios',
    Icon:  User,
    title: 'Planes Blox',
    sub:   'Free · Coach · Box · Club',
  },
] as const

export function HomeHero() {
  const reduce = useReducedMotion()
  const e = reduce
    ? (_y: number, _d: number) => ({ initial: { opacity: 1, y: 0 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0, delay: 0 } })
    : enter

  return (
    <header className="relative overflow-hidden bg-background px-4 pb-20 pt-28 sm:px-8 sm:pb-28 sm:pt-32 md:pb-36">
      {/* Glow ambiental */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        aria-hidden
        style={{
          width: 900,
          height: 500,
          background: 'radial-gradient(ellipse at 50% 0%, rgba(42,107,74,0.09) 0%, transparent 70%)',
        }}
      />

      <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">

        {/* Eyebrow */}
        <motion.div {...e(14, 0)}>
          <span
            className="inline-flex items-center rounded-full border px-3.5 py-1.5 text-[12px] font-semibold"
            style={{
              borderColor: 'rgba(42,107,74,0.22)',
              background:  'var(--color-avatar-bg)',
              color:       'var(--color-primary)',
            }}
          >
            Gestión simple para entrenadores y clubes
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          className="mt-5 w-full max-w-[820px] text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[52px] md:text-[64px] lg:text-[72px]"
          {...e(20, 0.08)}
        >
          El sistema operativo{' '}
          <span style={{ color: 'var(--color-primary)' }}>del coach moderno.</span>
        </motion.h1>

        {/* Subtítulo */}
        <motion.p
          className="mt-5 max-w-[540px] text-base leading-[1.65] text-muted-foreground sm:text-lg"
          {...e(16, 0.16)}
        >
          Alumnos, rutinas, seguimiento y cobros, todo conectado. Sin Excel, sin WhatsApp, sin caos.
          Hecho para la realidad de LATAM.
        </motion.p>

        {/* CTAs — igual peso visual */}
        <motion.div
          className="mt-8 grid w-full max-w-[520px] grid-cols-1 gap-3 sm:grid-cols-2"
          {...e(14, 0.24)}
        >
          {CTA_ITEMS.map(({ href, Icon, title, sub }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-h-[64px] items-center gap-4 rounded-2xl border border-border bg-card px-5 py-4 text-left transition-all duration-200 hover:border-[rgba(42,107,74,0.40)] hover:shadow-sm active:scale-[0.98]"
            >
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--color-avatar-bg)', color: 'var(--color-primary)' }}
              >
                <Icon className="size-5" />
              </div>
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">{title}</p>
                <p className="text-[12px] text-muted-foreground">{sub}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          ))}
        </motion.div>
      </div>
    </header>
  )
}
