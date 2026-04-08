'use client'

import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

/** Dimensiones intrínsecas de `public/logo-blox.svg` (viewBox). */
const LOGO_BLOX_NATURAL = { w: 135, h: 63 } as const

const DEFAULT_WIDTH_PX = 88

function heightForWidth(widthPx: number) {
  return Math.round((widthPx * LOGO_BLOX_NATURAL.h) / LOGO_BLOX_NATURAL.w)
}

type BloxLogoLinkProps = {
  /** Ancho en pantalla (px); el alto sigue el ratio 135:63 del SVG. Por defecto 88. */
  widthPx?: number
  /** Destino del enlace (default: home pública). */
  href?: string
  priority?: boolean
  className?: string
  imgClassName?: string
}

/** Logo oficial Blox (misma imagen que la web). */
export function BloxLogoLink({
  widthPx = DEFAULT_WIDTH_PX,
  href = '/',
  priority = false,
  className,
  imgClassName,
}: BloxLogoLinkProps) {
  const w = widthPx
  const h = heightForWidth(w)

  return (
    <Link
      href={href}
      className={cn(
        'inline-flex shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        className
      )}
    >
      <Image
        src="/logo-blox.svg"
        alt="Blox"
        width={w}
        height={h}
        priority={priority}
        className={cn('h-auto max-w-full object-contain object-left', imgClassName)}
      />
    </Link>
  )
}
