'use client'

/**
 * BloxAIBadge — marca sutil de contenido pregenerado por la IA de Blox.
 * Se usa en programas prearmados, plantillas globales y esqueletos: todo lo
 * que Blox propone y el coach ajusta. Flat, sin animación.
 */

import { IconSparkles } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

export function BloxAIBadge({
  label = 'Blox AI',
  className,
}: {
  label?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f0f9f4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2a6b4a]',
        className,
      )}
    >
      <IconSparkles className="size-3" strokeWidth={2} />
      {label}
    </span>
  )
}
