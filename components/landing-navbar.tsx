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
      className="fixed top-6 left-1/2 z-50 flex w-[540px] max-w-[calc(100%-2rem)] -translate-x-1/2 items-center justify-between rounded-[40px] px-6 py-3"
      initial={false}
      animate={{
        backgroundColor: scrolled ? 'rgba(255,255,255,0.95)' : 'rgba(250,250,248,0.6)',
        backdropFilter: scrolled ? 'blur(12px)' : 'blur(4px)',
        WebkitBackdropFilter: scrolled ? 'blur(12px)' : 'blur(4px)',
        boxShadow: scrolled
          ? '0 4px 24px rgba(0,0,0,0.06)'
          : '0 0 0 rgba(0,0,0,0)',
      }}
      transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
      aria-label="Principal"
    >
      <BloxLogoLink imgClassName="h-9 w-auto max-h-10 sm:h-10 sm:max-h-11" />
      <div className="flex items-center gap-3 sm:gap-5">
        <a
          href="#why"
          className="font-[family-name:var(--font-general-sans)] px-2 py-1 text-sm font-medium text-[#0f3e17]"
        >
          ¿Porqué Blox?
        </a>
        <a
          href="#features"
          className="font-[family-name:var(--font-general-sans)] px-2 py-1 text-sm font-medium text-[#0f3e17]"
        >
          Funcionalidades
        </a>
        <motion.a
          href="#waitlist"
          className="font-[family-name:var(--font-general-sans)] inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white"
          whileHover={reduce ? undefined : { scale: 1.02, y: -1 }}
          whileTap={reduce ? undefined : { scale: 0.98 }}
          transition={{ duration: 0.15, ease: 'easeInOut' }}
        >
          Unirme
        </motion.a>
      </div>
    </motion.nav>
  )
}
