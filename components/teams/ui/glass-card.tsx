import type { ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * Superficie glassmorphism del sistema Teams.
 * bg deep translúcido + borde soft-mint + blur. `interactive` agrega el
 * hover premium (sube 4px, borde→mint) vía la clase .teams-card de globals.
 */
export function GlassCard({
  as: Tag = 'div',
  interactive = false,
  className,
  children,
}: {
  as?: ElementType
  interactive?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <Tag
      className={cn(
        'rounded-[var(--teams-radius-lg)] border border-[var(--blox-border)] bg-[var(--blox-surface)] backdrop-blur-[16px]',
        interactive && 'teams-card',
        className,
      )}
    >
      {children}
    </Tag>
  )
}
