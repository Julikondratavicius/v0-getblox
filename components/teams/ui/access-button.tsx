import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { DEMO_CALENDLY_URL } from '@/lib/marketing'
import { BloxButton } from './blox-button'

type Size = 'md' | 'lg'

const sizes: Record<Size, string> = {
  md: 'px-6 py-3 text-[14px]',
  lg: 'px-8 py-4 text-[15.5px]',
}

/**
 * CTA primario de marketing. Lleva directo a la agenda, sin captura ni modal
 * intermedio.
 */
export function AccessButton({
  children = 'Agendar una llamada',
  size = 'lg',
  className,
}: {
  children?: ReactNode
  size?: Size
  className?: string
}) {
  return (
    <BloxButton
      href={DEMO_CALENDLY_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'teams-sweep inline-flex items-center justify-center gap-2 rounded-full bg-[var(--blox-mint)] font-semibold text-[var(--blox-deep)]',
        'shadow-[0_10px_30px_-8px_rgba(90,228,147,0.5)] transition-[box-shadow,background-color] duration-200',
        'hover:bg-[var(--blox-soft-mint)] hover:shadow-[0_16px_44px_-8px_rgba(90,228,147,0.7)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blox-soft-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--blox-black)]',
        sizes[size],
        className,
      )}
    >
      <span className="relative z-[1] flex items-center gap-2">{children}</span>
    </BloxButton>
  )
}
