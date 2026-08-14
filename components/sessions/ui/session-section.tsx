import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Ritmo vertical y ancho de columna de la landing de Sessions. */
export function SessionSection({
  id,
  children,
  className,
  innerClassName,
  /** `plate` = fondo papel con tinta oscura. `deep` = verde profundo. */
  tone = 'ink',
  narrow = false,
}: {
  id?: string
  children: ReactNode
  className?: string
  innerClassName?: string
  tone?: 'ink' | 'plate' | 'deep'
  narrow?: boolean
}) {
  return (
    <section
      id={id}
      className={cn(
        'relative px-5 py-[clamp(80px,9vw,152px)] sm:px-8',
        tone === 'plate' && 'session-plate',
        tone === 'deep' && 'bg-[var(--session-deep)] text-[var(--session-paper)]',
        className,
      )}
    >
      <div
        className={cn('mx-auto w-full', narrow ? 'max-w-[820px]' : 'max-w-[1180px]', innerClassName)}
      >
        {children}
      </div>
    </section>
  )
}

/** Rótulo de sección: punto mint + versalitas espaciadas. */
export function SessionEyebrow({
  children,
  className,
  tone = 'ink',
}: {
  children: ReactNode
  className?: string
  tone?: 'ink' | 'plate'
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2.5 text-[11.5px] font-semibold uppercase tracking-[0.2em]',
        tone === 'plate' ? 'text-[var(--session-live)]' : 'text-white/55',
        className,
      )}
    >
      <span
        className={cn(
          'size-1.5 shrink-0 rounded-full',
          tone === 'plate' ? 'bg-[var(--session-live)]' : 'bg-[var(--session-mint)]',
        )}
        aria-hidden
      />
      {children}
    </span>
  )
}
