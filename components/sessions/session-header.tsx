'use client'

import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * Header de la Session: mantiene la composición flotante y translúcida de la
 * landing principal, pero conserva la única acción propia de la inscripción.
 */
export function SessionHeader({ session }: { session: BloxSession }) {
  const [scrolled, setScrolled] = useState(false)
  const reduce = useReducedMotion() ?? false

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.nav
      className="fixed left-1/2 top-4 z-50 flex w-[calc(100%-1.5rem)] max-w-[880px] -translate-x-1/2 items-center justify-between rounded-full border px-4 py-2.5 sm:px-6"
      style={{
        borderColor: 'var(--blox-border)',
        backgroundColor: scrolled ? 'rgba(12,14,11,0.82)' : 'rgba(12,14,11,0.5)',
      }}
      initial={false}
      animate={{
        backdropFilter: scrolled ? 'blur(16px) saturate(1.1)' : 'blur(10px)',
      }}
      transition={reduce ? { duration: 0 } : { duration: 0.3, ease: 'easeOut' }}
      aria-label="Session Recovery"
    >
      <TeamsLogo widthPx={82} />

      <SessionCta session={session} size="md" className="shrink-0">
        <span className="hidden sm:inline">{session.hero.primaryCta}</span>
        <span className="sm:hidden">Confirmar</span>
      </SessionCta>
    </motion.nav>
  )
}
