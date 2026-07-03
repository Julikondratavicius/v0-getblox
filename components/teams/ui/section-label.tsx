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
        'inline-flex items-center gap-2.5 text-[12px] font-medium uppercase tracking-[0.18em] text-white/45',
        className,
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--blox-mint)]" aria-hidden />
      {children}
    </span>
  )
}
