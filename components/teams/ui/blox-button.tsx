import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary'
type Size = 'md' | 'lg'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blox-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--blox-deep)] disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<Variant, string> = {
  primary:
    'bg-[var(--blox-mint)] text-[var(--blox-deep)] shadow-[0_8px_24px_-8px_rgba(147,193,156,0.5)] hover:bg-[var(--blox-soft-mint)] hover:shadow-[0_12px_32px_-6px_rgba(147,193,156,0.55)]',
  secondary:
    'border border-[var(--blox-border-strong)] bg-transparent text-[var(--blox-white)] hover:bg-[var(--blox-hover)] hover:border-[var(--blox-soft-mint)]',
}

const sizes: Record<Size, string> = {
  md: 'px-5 py-2.5 text-[14px]',
  lg: 'px-7 py-3.5 text-[15px]',
}

export function BloxButton({
  variant = 'primary',
  size = 'md',
  href,
  onClick,
  type = 'button',
  target,
  rel,
  className,
  children,
  'aria-label': ariaLabel,
}: {
  variant?: Variant
  size?: Size
  href?: string
  onClick?: () => void
  type?: 'button' | 'submit'
  target?: string
  rel?: string
  className?: string
  children: ReactNode
  'aria-label'?: string
}) {
  const cls = cn(base, variants[variant], sizes[size], className)

  if (href) {
    return (
      <Link href={href} className={cls} target={target} rel={rel} aria-label={ariaLabel}>
        {children}
      </Link>
    )
  }

  return (
    <button type={type} onClick={onClick} className={cls} aria-label={ariaLabel}>
      {children}
    </button>
  )
}
