'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { SessionMedia as SessionMediaType } from '@/lib/sessions/types'

/**
 * Lockup de una marca partner.
 *
 * Con logo, muestra el logo. Sin logo —o si el archivo todavía no está y
 * devuelve 404— muestra el nombre en versalitas dentro de un contenedor de la
 * misma altura: la fila nunca se descuadra ni aparece un ícono roto. Cargar el
 * archivo con el nombre esperado alcanza para que el logo aparezca.
 */
export function PartnerWordmark({
  name,
  logo,
  size = 'md',
  className,
}: {
  name: string
  logo?: SessionMediaType | { src?: string | null; alt?: string }
  size?: 'md' | 'lg'
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const src = logo?.src ?? null
  const height = size === 'lg' ? 'h-11' : 'h-9'

  if (src && !failed) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- images.unoptimized:true */
      <img
        src={src}
        alt={logo?.alt ?? name}
        className={cn(height, 'w-auto object-contain', className)}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-white/15 px-5',
        height,
        size === 'lg' ? 'text-[14px]' : 'text-[12.5px]',
        'font-semibold uppercase tracking-[0.2em] text-white/70',
        className,
      )}
    >
      {name}
    </span>
  )
}
