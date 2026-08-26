'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { SessionMedia as SessionMediaType } from '@/lib/sessions/types'

/**
 * Lockup de una marca partner.
 *
 * La caja tiene tamaño propio y el logo se encaja adentro con `object-contain`.
 * Antes el `<img>` iba con `h-9 w-auto`: mientras la imagen no cargaba no había
 * relación de aspecto y el ancho colapsaba a 0 —el logo simplemente no se veía—.
 * Además los archivos de marca suelen traer aire propio, así que la caja es más
 * alta que el texto para que el trazo quede a un tamaño legible.
 *
 * Sin logo, o si el archivo devuelve 404, cae al nombre en versalitas con la
 * misma altura: la fila nunca se descuadra ni muestra un ícono roto.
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
  const box = size === 'lg' ? 'h-16' : 'h-14'

  if (src && !failed) {
    return (
      <span className={cn('flex w-full max-w-[190px] items-center', box, className)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- images.unoptimized:true */}
        <img
          src={src}
          alt={logo?.alt ?? name}
          className="max-h-full max-w-full object-contain object-left"
          /* Son cuatro logos chicos: cargarlos ya evita el colapso del lazy. */
          loading="eager"
          decoding="async"
          onError={() => setFailed(true)}
        />
      </span>
    )
  }

  return (
    <span className={cn('inline-flex items-center', box, className)}>
      <span
        className={cn(
          'inline-flex h-9 items-center rounded-full border border-white/15 px-5',
          size === 'lg' ? 'text-[14px]' : 'text-[12.5px]',
          'font-semibold uppercase tracking-[0.2em] text-white/70',
        )}
      >
        {name}
      </span>
    </span>
  )
}
