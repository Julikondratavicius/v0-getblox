'use client'

import Link from 'next/link'
import { cn } from '@/lib/utils'

type BloxLogoLinkProps = {
  className?: string
  imgClassName?: string
}

/**
 * Logo Blox: siempre lleva a la home (/). El SVG define el aspecto; el tamaño lo controla imgClassName (p. ej. altura + w-auto).
 */
export function BloxLogoLink({ className, imgClassName }: BloxLogoLinkProps) {
  return (
    <Link
      href="/"
      className={cn(
        'inline-flex shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className
      )}
      aria-label="Blox — ir al inicio"
    >
      <img
        src="/blox-logo.svg"
        alt=""
        width={220}
        height={48}
        decoding="async"
        className={cn('h-10 w-auto max-h-11 object-contain object-left sm:h-11', imgClassName)}
      />
    </Link>
  )
}
