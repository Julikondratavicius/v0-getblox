import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { buildEventDeepLink } from '@/lib/sessions/registration'
import type { BloxSession } from '@/lib/sessions/types'

type Variant = 'mint' | 'outline' | 'ink'
type Size = 'md' | 'lg'

/* Flat: la jerarquía la dan tamaño, color y peso. Nunca sombra. */
const VARIANTS: Record<Variant, string> = {
  mint: 'bg-[var(--session-mint)] text-[var(--session-ink)] hover:bg-[var(--session-soft)]',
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
 * Si la Session ya tiene evento cargado en Blox, va derecho al deep link de
 * la convocatoria. Si todavía no, baja a la sección de inscripción. Un solo
 * lugar decide, así ningún CTA de la página queda desincronizado.
 */
export function SessionCta({
  session,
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
  const href = buildEventDeepLink(session) ?? '#inscripcion'

  return (
    <a
      href={href}
      className={cn(
        'session-cta inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em]',
        'min-h-[48px] transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--session-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--session-ink)]',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
    >
      {children}
      {withArrow && (
        <ArrowRight className="session-cta-arrow size-4 shrink-0" strokeWidth={2.2} aria-hidden />
      )}
    </a>
  )
}
