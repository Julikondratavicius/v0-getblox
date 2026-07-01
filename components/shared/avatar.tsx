import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

/**
 * Iniciales de un nombre para el fallback del avatar.
 * "Francisco Fernández" → "FF"; "Gonzalo" → "GO".
 */
export function avatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * Avatar unificado para jugadores/atletas en todos los admines.
 * Si hay `src` (foto que el usuario cargó desde su app) la muestra recortada;
 * si no, cae al contenido de `children` (iniciales o número) con el estilo que
 * le pase el contenedor vía `className`.
 *
 * El contenedor debe traer tamaño y forma (ej. `size-9 rounded-full`) más el
 * fondo/color del fallback. Con foto, la imagen tapa ese fondo.
 */
export function Avatar({
  src,
  alt,
  className = '',
  style,
  children,
  sizes = '96px',
}: {
  src?: string | null
  alt: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
  sizes?: string
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${className}`}
      style={style}
    >
      {src
        ? <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" unoptimized />
        : children}
    </span>
  )
}
