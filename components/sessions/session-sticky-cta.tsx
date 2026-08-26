'use client'

import { useEffect, useState } from 'react'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * CTA fijo de mobile. Entra cuando el hero quedó atrás y se oculta sobre el
 * footer, que ya tiene el cierre y no debe quedar cubierto.
 */
export function SessionStickyCta({ session }: { session: BloxSession }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const footer = document.querySelector('footer')
      const footerReached = footer
        ? footer.getBoundingClientRect().top < window.innerHeight - 72
        : false

      setVisible(!footerReached && window.scrollY > window.innerHeight * 0.85)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    onScroll()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div
      aria-hidden={!visible}
      className="fixed inset-x-0 bottom-0 z-40 bg-[var(--session-ink)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 transition-[transform,opacity] duration-300 md:hidden"
      style={{
        transform: visible ? 'translateY(0)' : 'translateY(110%)',
        opacity: visible ? 1 : 0,
        visibility: visible ? 'visible' : 'hidden',
        transitionTimingFunction: 'var(--session-ease)',
      }}
    >
      <SessionCta session={session} className="w-full" size="lg">
        {session.hero.primaryCta}
      </SessionCta>
    </div>
  )
}
