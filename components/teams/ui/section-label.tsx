import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Eyebrow / chip de sección: soft-mint sobre superficie sutil. */
export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[var(--blox-border)] bg-[var(--blox-hover)] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--blox-soft-mint)]',
        className,
      )}
    >
      {children}
    </span>
  )
}
