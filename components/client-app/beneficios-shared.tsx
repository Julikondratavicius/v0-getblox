'use client'

/**
 * Piezas compartidas entre el listado y el detalle de Beneficios.
 *
 * Vive separado del admin (`partners-shared.tsx`) a propósito: son dos sistemas
 * de diseño distintos — el admin es light fijo con HEX, la app del atleta usa
 * los tokens `--app-*` y tiene modo noche. Compartir el componente obligaría a
 * uno de los dos a ceder.
 */

import * as React from 'react'
import { initialsFrom } from '@/lib/partners'
import { PARTNER_CATEGORIES } from '@/lib/schemas/partner-application'

export const FONT: React.CSSProperties = {
  fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
}

export function categoryLabel(value: string | null | undefined): string {
  if (!value) return 'Beneficio'
  return PARTNER_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

/**
 * Logo de la marca con fallback a iniciales.
 *
 * El logo puede fallar (URL vieja, borrado del bucket, sin señal). Si falla,
 * cae a las iniciales — nunca un <img> roto en la pantalla del atleta.
 */
export function BrandMark({
  name,
  initials,
  color,
  logoUrl,
  size = 44,
}: {
  name?: string
  initials?: string | null
  color?: string | null
  logoUrl?: string | null
  size?: number
}) {
  const [broken, setBroken] = React.useState(false)
  React.useEffect(() => { setBroken(false) }, [logoUrl])

  const box: React.CSSProperties = { width: size, height: size }
  const text = initials || (name ? initialsFrom(name) : '?')

  if (logoUrl && !broken) {
    return (
      <span
        className="flex shrink-0 overflow-hidden rounded-xl border border-(color:--app-border) bg-white"
        style={box}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={name ? `Logo de ${name}` : 'Logo de la marca'}
          className="h-full w-full object-contain"
          onError={() => setBroken(true)}
        />
      </span>
    )
  }

  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-xl font-black text-white"
      style={{ ...box, backgroundColor: color || '#123528', fontSize: size * 0.3 }}
      aria-hidden
    >
      {text}
    </span>
  )
}

/** "Hasta el 30 de septiembre" / "Sin fecha de fin". */
export function vigencia(startsAt: string | null, endsAt: string | null): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
  if (endsAt) return `Hasta el ${fmt(endsAt)}`
  if (startsAt) return `Desde el ${fmt(startsAt)}`
  return 'Sin fecha de fin'
}
