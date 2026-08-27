import type { ReactNode } from 'react'
import { BloxButton } from './blox-button'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'

/** CTA de agendamiento reutilizable, sin modal ni captura intermedia. */
export function RequestAccessButton({
  children = 'Agendar una llamada',
  variant = 'primary',
  size = 'md',
  className,
}: {
  children?: ReactNode
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'lg'
  className?: string
}) {
  return (
    <BloxButton
      variant={variant}
      size={size}
      className={className}
      href={DEMO_CALENDLY_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </BloxButton>
  )
}
