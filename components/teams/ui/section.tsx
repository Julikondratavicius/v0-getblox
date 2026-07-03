import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Shell de sección Teams: padding vertical consistente (--teams-section-py),
 * container centrado (--teams-container) y contexto de apilamiento sobre el
 * glow de fondo (.blox-teams::before).
 */
export function Section({
  id,
  children,
  className,
  innerClassName,
}: {
  id?: string
  children: ReactNode
  className?: string
  innerClassName?: string
}) {
  return (
    <section
      id={id}
      className={cn('relative z-[1] px-5 sm:px-8', className)}
      style={{ paddingTop: 'var(--teams-section-py)', paddingBottom: 'var(--teams-section-py)' }}
    >
      <div
        className={cn('mx-auto w-full', innerClassName)}
        style={{ maxWidth: 'var(--teams-container)' }}
      >
        {children}
      </div>
    </section>
  )
}
