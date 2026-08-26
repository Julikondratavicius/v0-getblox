'use client'

import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSessionRegistration } from '../session-registration-provider'
import type { BloxSession } from '@/lib/sessions/types'

type Variant = 'mint' | 'outline' | 'ink'
type Size = 'md' | 'lg'

/* Flat: la jerarquía la dan tamaño, color y peso. Nunca sombra. */
const VARIANTS: Record<Variant, string> = {
  mint:
    'teams-sweep bg-[var(--session-mint)] text-[var(--session-ink)] shadow-[0_10px_30px_-8px_rgba(90,228,147,0.5)] hover:bg-[var(--session-soft)] hover:shadow-[0_16px_44px_-8px_rgba(90,228,147,0.7)]',
  outline:
    'border border-white/20 text-[var(--session-paper)] hover:border-[var(--session-mint)] hover:bg-white/[0.04]',
  ink: 'bg-[var(--session-ink)] text-[var(--session-paper)] hover:bg-[var(--session-deep)]',
}

const SIZES: Record<Size, string> = {
  md: 'px-5 py-2.5 text-[13.5px]',
  lg: 'px-7 py-4 text-[15px]',
}

/**
 * CTA de la Session.
 *
 * Todos los CTA abren el mismo modal de inscripción. El provider centraliza el
 * estado para que header, hero, sección, cierre y sticky CTA nunca se desincronicen.
 */
export function SessionCta({
  children,
  variant = 'mint',
  size = 'lg',
  withArrow = true,
  className,
}: {
  session: BloxSession
  children: ReactNode
  variant?: Variant
  size?: Size
  withArrow?: boolean
  className?: string
}) {
  const { openRegistration } = useSessionRegistration()

  return (
    <button
      type="button"
      onClick={openRegistration}
      className={cn(
        'session-cta inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em]',
        'min-h-[48px] transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-ink)]',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      <span className="relative z-[1] inline-flex items-center gap-2">
        {children}
        {withArrow && (
          <ArrowRight className="session-cta-arrow size-4 shrink-0" strokeWidth={2.2} aria-hidden />
        )}
      </span>
    </button>
  )
}
