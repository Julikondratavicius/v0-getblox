'use client'

/**
 * WorkspaceSwitchCard — tarjeta de cambio de espacio de trabajo.
 *
 * Un mismo usuario puede tener varios "mundos" en BLOX (su negocio propio de
 * coach, uno o más clubes donde es cuerpo técnico, su propia app de atleta).
 * Esta tarjeta es el patrón único de switch entre ellos: se usa igual en el
 * sidebar del coach (coach.getblox.io) y en el del club (club.getblox.io), así
 * que todo cambio de contexto se ve y se siente idéntico.
 *
 * Siempre navega con <a> (full load): los espacios viven en subdominios
 * distintos y el destino puede ser absoluto.
 */

import * as React from 'react'
import { IconArrowsLeftRight as ArrowLeftRight } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

export function WorkspaceSwitchCard({
  href,
  onClick,
  emblem,
  title,
  subtitle,
  className,
}: {
  href: string
  onClick?: () => void
  /** Letra inicial (string) o ícono (node) que va dentro del cuadrado. */
  emblem: React.ReactNode
  title: string
  subtitle: string
  className?: string
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={cn(
        'group flex min-h-[52px] w-full items-center gap-3 rounded-2xl border border-[#E5E5E5] bg-[#fbfcfb] px-3 py-2.5 text-left transition-all duration-150 hover:border-[#c8ecd8] hover:bg-[#f0f9f4]',
        className,
      )}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f3ec] text-[14px] font-black text-[#2a6b4a]">
        {emblem}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14px] font-bold leading-tight text-[#0A0A0A]">{title}</span>
        <span className="truncate text-[11px] font-medium text-[#8f9a90]">{subtitle}</span>
      </span>
      <ArrowLeftRight
        className="size-4 shrink-0 text-[#737373] transition-colors group-hover:text-[#2a6b4a]"
        strokeWidth={2}
        aria-hidden
      />
    </a>
  )
}
