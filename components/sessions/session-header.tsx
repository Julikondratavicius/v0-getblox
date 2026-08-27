'use client'

import { useEffect, useState } from 'react'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * Header de la Session: logo y CTA siempre presente.
 * Sin menú hamburguesa: desde el teléfono queda la acción principal a mano.
 */
export function SessionHeader({ session }: { session: BloxSession }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className="fixed inset-x-0 top-0 z-50 transition-colors duration-300"
      style={{
        backgroundColor: scrolled ? 'var(--session-ink)' : 'transparent',
      }}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-5 sm:h-[72px] sm:px-8">
        <TeamsLogo widthPx={74} />

        <SessionCta session={session} size="md" className="shrink-0">
          <span className="hidden sm:inline">{session.hero.primaryCta}</span>
          <span className="sm:hidden">Confirmar</span>
        </SessionCta>
      </div>
    </header>
  )
}
