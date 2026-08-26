'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { SessionMedia as SessionMediaType } from '@/lib/sessions/types'

/**
 * Slot de imagen de una Session.
 *
 * Con `media.src` renderiza la foto real. Sin foto —o si el archivo todavía no
 * está en `public/` y devuelve 404— dibuja una composición abstracta de marca:
 * la página nunca muestra un ícono de imagen rota ni un hueco gris. Eso permite
 * dejar la ruta configurada de antemano y que la foto aparezca sola cuando se
 * sube el archivo.
 */
export function SessionMedia({
  media,
  className,
  priority = false,
}: {
  media: SessionMediaType
  className?: string
  /** Cambia el encuadre de la composición abstracta entre slots. */
  seed?: number
  priority?: boolean
}) {
  const [failed, setFailed] = useState(false)

  if (media.src && !failed) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- images.unoptimized:true */
      <img
        src={media.src}
        alt={media.alt}
        className={cn('h-full w-full object-cover', className)}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div
      role="presentation"
      className={cn('relative h-full w-full overflow-hidden bg-[var(--session-ink)]', className)}
    >
      {/* Trama fina: da textura sin caer en "fondo AI". */}
      <div
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(115deg, rgba(244,254,247,0.055) 0px, rgba(244,254,247,0.055) 1px, transparent 1px, transparent 9px)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--session-ink)] via-transparent to-transparent" />
    </div>
  )
}
