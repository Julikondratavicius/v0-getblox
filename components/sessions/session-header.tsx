'use client'

import { useEffect, useState } from 'react'
import { TeamsLogo } from '@/components/teams/ui/teams-logo'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

const LINKS = [
  { label: 'Experiencia', href: '#experiencia' },
  { label: 'Partners', href: '#partners' },
  { label: 'Información', href: '#informacion' },
] as const

/**
 * Header de la Session: logo, tres anclas y el CTA siempre presente.
 * Sin menú hamburguesa — en mobile las anclas se caen y queda logo + CTA,
 * que es lo único que el jugador necesita desde el teléfono.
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
      className="fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300"
      style={{
        borderColor: scrolled ? 'rgba(244,254,247,0.1)' : 'transparent',
        backgroundColor: scrolled ? 'rgba(12,14,11,0.82)' : 'transparent',
        backdropFilter: scrolled ? 'blur(14px) saturate(1.1)' : 'none',
      }}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-5 sm:h-[72px] sm:px-8">
        <TeamsLogo widthPx={74} />

        <nav aria-label="Secciones de la Session" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="rounded-full px-3.5 py-2 text-[13.5px] font-medium text-white/65 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)]"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <SessionCta session={session} size="md" className="shrink-0">
          <span className="hidden sm:inline">{session.hero.primaryCta}</span>
          <span className="sm:hidden">Confirmar</span>
        </SessionCta>
      </div>
    </header>
  )
}
