'use client'

import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

type BloxLogoLinkProps = {
  width: number
  height: number
  priority?: boolean
  className?: string
  imgClassName?: string
}

/** Logo oficial Blox → siempre a la home (/). */
export function BloxLogoLink({
  width,
  height,
  priority = false,
  className,
  imgClassName,
}: BloxLogoLinkProps) {
  return (
    <Link
      href="/"
      className={cn(
        'inline-flex shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className
      )}
    >
      <Image
        src="/logo-blox.svg"
        alt="Blox"
        width={width}
        height={height}
        priority={priority}
        className={cn('h-auto w-auto object-contain object-left', imgClassName)}
      />
    </Link>
  )
}
