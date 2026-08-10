'use client'

/**
 * IconTooltip — envoltorio mínimo para darle un mini-tooltip descriptivo a un
 * botón que solo muestra un ícono. Buena práctica de feedback/UX: el usuario
 * sabe qué hace el botón sin depender de adivinar el ícono.
 *
 * Uso:
 *   <IconTooltip label="Notificaciones">
 *     <button aria-label="Notificaciones">…</button>
 *   </IconTooltip>
 *
 * El hijo debe ser un único elemento capaz de recibir ref (button/a). Mantené
 * también el aria-label en el hijo para accesibilidad (el tooltip es visual).
 */

import * as React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export function IconTooltip({
  label,
  side = 'bottom',
  sideOffset = 6,
  children,
}: {
  label: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  children: React.ReactElement
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        sideOffset={sideOffset}
        className="rounded-lg bg-[#0A0A0A] px-2.5 py-1.5 text-[12px] font-medium text-white"
        style={{ fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }}
      >
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
