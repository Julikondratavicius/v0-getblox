'use client'

import { useEffect, useState } from 'react'
import { SessionCta } from './ui/session-cta'
import type { BloxSession } from '@/lib/sessions/types'

/**
 * CTA fijo de mobile. Entra cuando el hero quedó atrás y se retira para
 * siempre apenas el jugador llega a la inscripción — de ahí en adelante la
 * acción ya está en pantalla y una barra encima solo taparía el cierre.
 */
export function SessionStickyCta({ session }: { session: BloxSession }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const registration = document.getElementById('inscripcion')
    let reached = false

    // Una sola mecánica, geométrica: sin rAF ni IntersectionObserver, que
    // dependen de que la pestaña esté componiendo frames para disparar.
    const onScroll = () => {
      if (!reached && registration) {
        reached = registration.getBoundingClientRect().top < window.innerHeight * 0.75
      }
      setVisible(!reached && window.scrollY > window.innerHeight * 0.85)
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[rgba(12,14,11,0.92)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-[transform,opacity] duration-300 md:hidden"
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
