'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { BloxLogoLink } from '@/components/blox-logo-link'

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false)
  const reduce = useReducedMotion() ?? false

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.nav
      className="fixed top-6 left-1/2 z-50 flex w-[540px] max-w-[calc(100%-2rem)] -translate-x-1/2 items-center justify-between rounded-[40px] border border-black/[0.06] px-6 py-3 shadow-[0_1px_0_rgba(255,255,255,0.55)_inset]"
      initial={false}
      animate={{
        /* Mismo cristal de siempre: --color-bg (#fafaf8) con alpha + blur (no pasar a blanco sólido al scroll) */
        backgroundColor: scrolled
          ? 'rgba(250, 250, 248, 0.78)'
          : 'rgba(250, 250, 248, 0.6)',
        backdropFilter: scrolled ? 'blur(12px) saturate(1.1)' : 'blur(8px) saturate(1.05)',
        WebkitBackdropFilter: scrolled ? 'blur(12px) saturate(1.1)' : 'blur(8px) saturate(1.05)',
        boxShadow: scrolled
          ? '0 4px 24px rgba(0,0,0,0.07), 0 1px 0 rgba(255,255,255,0.5) inset'
          : '0 1px 0 rgba(255,255,255,0.55) inset',
      }}
      transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
      aria-label="Principal"
    >
      <BloxLogoLink priority />
      <div className="flex items-center gap-3 sm:gap-5">
        <a
          href="#why"
          className="hidden px-2 py-1 text-sm font-medium text-[#0f3e17] sm:block"
        >
          ¿Por qué Blox?
        </a>
        <a
          href="#features"
          className="hidden px-2 py-1 text-sm font-medium text-[#0f3e17] sm:block"
        >
          Features
        </a>
        <a
          href="#precios"
          className="px-2 py-1 text-sm font-medium text-[#0f3e17]"
        >
          Precios
        </a>
        <a
          href="#waitlist"
          className="rounded-xl bg-[#2a6b4a] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#235a3e]"
        >
          Sumarme
        </a>
      </div>
    </motion.nav>
  )
}
